import { Inject, Injectable } from '@nestjs/common';
import { hospitalDate, hospitalInstant, startDateOf } from '@eye-emr/shared';
import type {
  AddComplaintInput,
  AddIopInput,
  ClinicalItem,
  GlassRx,
  SavedVersion,
  VisionReading,
} from '@eye-emr/shared';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { MasterService } from '../masters/master.service';
import { ClinicalVisitService } from '../visits/clinical-visit.service';
import { OPTOMETRY_REPOSITORY } from './optometry.repository';
import type { OptometryRepository } from './optometry.repository';

@Injectable()
export class OptometryService {
  constructor(
    @Inject(OPTOMETRY_REPOSITORY) private readonly optometry: OptometryRepository,
    @Inject(ClinicalVisitService) private readonly clinicalVisit: ClinicalVisitService,
    @Inject(MasterService) private readonly masterService: MasterService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async addComplaint(visitId: string, input: AddComplaintInput, userId: string): Promise<void> {
    assertSite(await this.masterService.requireComplaint(input.complaintId), input);
    const startDate = startDateOf(hospitalDate(this.clock.now()), input.duration);
    await this.clinicalVisit.change(visitId, async () => {
      const complaint = { ...input, visitId, startDate };
      const id = await this.optometry.addComplaint(complaint, userId);
      if (!id) {
        throw new AppError('CONFLICT', 'This complaint is already added');
      }
      await this.clinicalVisit.record(
        { entity: 'visit_complaint', entityId: id, action: 'ADD', after: complaint },
        userId,
      );
    });
  }

  async removeComplaint(visitId: string, id: string, userId: string): Promise<void> {
    await this.clinicalVisit.change(visitId, async () => {
      requireRemoved(await this.optometry.removeComplaint(visitId, id, userId));
      await this.clinicalVisit.record(
        { entity: 'visit_complaint', entityId: id, action: 'REMOVE' },
        userId,
      );
    });
  }

  saveVision(visitId: string, reading: VisionReading, userId: string): Promise<SavedVersion> {
    return this.clinicalVisit.change(visitId, async () => {
      const readings = await this.optometry.listVision(visitId);
      const before = readings.find((candidate) => candidate.kind === reading.kind);
      const version = requireCurrent(await this.optometry.saveVision(visitId, reading, userId));
      await this.recordSave('vision_reading', visitId, { before, after: reading }, userId);
      return { version };
    });
  }

  saveGlassRx(visitId: string, rx: GlassRx, userId: string): Promise<SavedVersion> {
    return this.clinicalVisit.change(visitId, async () => {
      const before = await this.optometry.findGlassRx(visitId);
      const version = requireCurrent(await this.optometry.saveGlassRx(visitId, rx, userId));
      await this.recordSave('glass_prescription', visitId, { before, after: rx }, userId);
      return { version };
    });
  }

  async addIop(visitId: string, { time, ...input }: AddIopInput, userId: string): Promise<void> {
    await this.clinicalVisit.change(visitId, async (visit) => {
      const reading = { ...input, visitId, measuredAt: hospitalInstant(visit.visitDate, time) };
      const id = await this.optometry.addIop(reading, userId);
      await this.clinicalVisit.record(
        { entity: 'iop_reading', entityId: id, action: 'ADD', after: reading },
        userId,
      );
    });
  }

  async removeIop(visitId: string, id: string, userId: string): Promise<void> {
    await this.clinicalVisit.change(visitId, async () => {
      requireRemoved(await this.optometry.removeIop(visitId, id, userId));
      await this.clinicalVisit.record(
        { entity: 'iop_reading', entityId: id, action: 'REMOVE' },
        userId,
      );
    });
  }

  async sendToDoctor(visitId: string, userId: string): Promise<void> {
    await this.clinicalVisit.change(visitId, async (visit) => {
      if (visit.stage === 'OPTOM') {
        await this.clinicalVisit.moveTo(visit, 'DOCTOR', userId);
      }
    });
  }

  private recordSave(
    entity: string,
    visitId: string,
    { before, after }: { before: object | undefined; after: object },
    userId: string,
  ): Promise<void> {
    return this.clinicalVisit.record(
      { entity, entityId: visitId, action: 'SAVE', ...(before && { before }), after },
      userId,
    );
  }
}

function assertSite(complaint: ClinicalItem, { site }: AddComplaintInput): void {
  if (complaint.eyeRelated === (site !== undefined)) {
    return;
  }
  throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields', {
    site: complaint.eyeRelated ? 'Choose the eye' : 'This complaint does not take an eye',
  });
}

function requireCurrent(version: number | undefined): number {
  if (version === undefined) {
    throw new AppError('CONFLICT', 'Someone else changed this section. Reload to see it.');
  }
  return version;
}

function requireRemoved(isRemoved: boolean): void {
  if (!isRemoved) {
    throw new AppError('NOT_FOUND', 'This entry was already removed');
  }
}
