import { Inject, Injectable } from '@nestjs/common';
import type {
  Bill,
  CreateBillInput,
  PullResult,
  ServiceItem,
  UpdateBillInput,
} from '@eye-emr/shared';
import { AppError } from '../common/errors/app-error';
import { MasterService } from '../masters/master.service';
import { ClinicalVisitService } from '../visits/clinical-visit.service';
import { mergeLine, newLine } from './bill-lines';
import { BillLock } from './bill-lock.service';
import type { LockedDraft } from './bill-lock.service';
import { BillReader } from './bill-reader.service';
import { BILL_REPOSITORY } from './bill.repository';
import type { BillRepository, LineRecord } from './bill.repository';

type BedCategory = Bill['bedCategory'];

interface Pull {
  readonly lines: readonly LineRecord[];
  readonly bedCategory: BedCategory;
  readonly addedCount: number;
}

@Injectable()
export class BillDraftService {
  constructor(
    @Inject(BILL_REPOSITORY) private readonly bills: BillRepository,
    @Inject(BillLock) private readonly billLock: BillLock,
    @Inject(BillReader) private readonly reader: BillReader,
    @Inject(ClinicalVisitService) private readonly clinicalVisit: ClinicalVisitService,
    @Inject(MasterService) private readonly masterService: MasterService,
  ) {}

  async create(input: CreateBillInput, userId: string): Promise<Bill> {
    const id = await this.clinicalVisit.withLock(input.visitId, async (visit) => {
      const booked = await this.bills.findPackageNot('DRAFTED', visit.id);
      const bedCategory = input.bedCategory ?? booked?.bedCategory ?? 'GENERAL';
      const { id: visitId, patientId, doctorId } = visit;
      const billId = await this.bills.create({ visitId, patientId, doctorId, bedCategory }, userId);
      await this.record(billId, 'CREATE', { visitId, bedCategory }, userId);
      return billId;
    });
    return this.reader.get(id);
  }

  async update(id: string, input: UpdateBillInput, userId: string): Promise<Bill> {
    const { version, payments, lines, ...settings } = input;
    await this.billLock.withDraft(id, version, async ({ bill }) => {
      const before = await this.bills.listLines(id);
      const current =
        bill.bedCategory === settings.bedCategory
          ? before
          : await this.reprice(before, settings.bedCategory);
      const after: LineRecord[] = [];
      for (const line of lines) {
        after.push(await this.toLine(line, current, settings.bedCategory));
      }
      await this.bills.saveDraft({ bill, settings, before, after, payments }, userId);
      await this.record(id, 'UPDATE', input, userId);
    });
    return this.reader.get(id);
  }

  async discard(id: string, userId: string): Promise<void> {
    await this.billLock.withDraft(id, undefined, async () => {
      await this.bills.discard(id, userId);
      await this.record(id, 'DISCARD', undefined, userId);
    });
  }

  pullOrders(id: string, userId: string): Promise<PullResult> {
    return this.pull(id, userId, async ({ bill }, lines) => {
      const orders = await this.bills.listOrdersNot('DRAFTED', bill.visitId);
      const services = await this.masterService.getServices(orders.map((item) => item.serviceId));
      const merged = orders.reduce<readonly LineRecord[]>(
        (current, { orderId, serviceId, eye }) => {
          const choice = { eye, quantity: 1, discountBps: 0 };
          const line = newLine(requireItem(services, serviceId), bill.bedCategory, choice);
          return mergeLine(current, line, { eye, sourceOrderId: orderId });
        },
        lines,
      );
      return { lines: merged, bedCategory: bill.bedCategory, addedCount: orders.length };
    });
  }

  pullPackage(id: string, userId: string): Promise<PullResult> {
    return this.pull(id, userId, async ({ bill }, lines) => {
      const booked = await this.bills.findPackageNot('DRAFTED', bill.visitId);
      if (!booked) {
        return { lines, bedCategory: bill.bedCategory, addedCount: 0 };
      }
      const { bookingId, bedCategory, items } = booked;
      const services = await this.masterService.getServices(items.map((item) => item.serviceId));
      const merged = items.reduce<readonly LineRecord[]>(
        (current, { serviceId, eye, discountBps }) => {
          const choice = { eye, quantity: 1, discountBps };
          const line = newLine(requireItem(services, serviceId), bedCategory, choice);
          return mergeLine(current, line, { eye, discountBps, sourceBookingId: bookingId });
        },
        bedCategory === bill.bedCategory ? lines : await this.reprice(lines, bedCategory),
      );
      return { lines: merged, bedCategory, addedCount: items.length };
    });
  }

  private async pull(
    id: string,
    userId: string,
    collect: (draft: LockedDraft, lines: readonly LineRecord[]) => Promise<Pull>,
  ): Promise<PullResult> {
    const addedCount = await this.billLock.withDraft(id, undefined, async (draft) => {
      if (!draft.visit.signedAt) {
        throw new AppError('CONFLICT', 'The doctor has not signed this visit yet');
      }
      const before = await this.bills.listLines(id);
      const pulled = await collect(draft, before);
      if (pulled.addedCount > 0) {
        const { bill } = draft;
        const settings = {
          bedCategory: pulled.bedCategory,
          autoAdjustAdvance: bill.autoAdjustAdvance,
        };
        await this.bills.saveDraft({ bill, settings, before, after: pulled.lines }, userId);
        await this.record(id, 'PULL', { lines: pulled.lines }, userId);
      }
      return pulled.addedCount;
    });
    return { bill: await this.reader.get(id), addedCount };
  }

  private async toLine(
    { serviceId, eye, quantity, discountBps }: UpdateBillInput['lines'][number],
    current: readonly LineRecord[],
    bedCategory: BedCategory,
  ): Promise<LineRecord> {
    const existing = current.find((line) => line.serviceId === serviceId);
    if (existing) {
      return { ...existing, quantity, discountBps };
    }
    const service = await this.masterService.requireService(
      serviceId,
      ['CONSULTATION', 'INVESTIGATION', 'PROCEDURE'],
      eye,
    );
    return newLine(service, bedCategory, { eye: eye ?? null, quantity, discountBps });
  }

  private async reprice(
    lines: readonly LineRecord[],
    bedCategory: BedCategory,
  ): Promise<readonly LineRecord[]> {
    const services = await this.masterService.getServices(lines.map((line) => line.serviceId));
    return lines.map((line) => ({
      ...line,
      ratePaise: requireItem(services, line.serviceId).ratesPaise[bedCategory],
    }));
  }

  private record(
    entityId: string,
    action: string,
    after: object | undefined,
    userId: string,
  ): Promise<void> {
    return this.clinicalVisit.record(
      { entity: 'bill', entityId, action, ...(after && { after }) },
      userId,
    );
  }
}

function requireItem(services: ReadonlyMap<string, ServiceItem>, id: string): ServiceItem {
  const service = services.get(id);
  if (!service) {
    throw new Error('A billed service is missing from the service master');
  }
  return service;
}
