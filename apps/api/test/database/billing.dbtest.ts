import {
  billSchema,
  namedItemSchema,
  pullResultSchema,
  queueSchema,
  receiptSchema,
  visitBillingSchema,
  visitListSchema,
} from '@eye-emr/shared';
import type { Bill } from '@eye-emr/shared';
import { startCounselling, startVisit } from './journey';
import type { StartedVisit } from './journey';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['signIn']>>;

describe('billing', () => {
  let app: TestApp;
  let billing: Agent;
  let ajay: StartedVisit;
  let consultationId: string;

  beforeAll(async () => {
    app = await createTestApp(() => new Date('2027-01-25T05:00:00Z'));
    ajay = await startCounselling(app, 'Ajay');
    billing = await app.signIn('billing');
    await confirmSurgery();
    const response = await billing.get('/api/masters/services').query({ q: 'consultation' });
    consultationId = namedItemSchema.array().parse(response.body)[0]?.id ?? '';
  });

  afterAll(async () => {
    await app.close();
  });

  const confirmSurgery = async () => {
    const counselor = await app.signIn('counselor');
    const [doctor] = namedItemSchema
      .array()
      .parse(
        ((await counselor.get('/api/doctors')).body as { id: string; displayName: string }[]).map(
          ({ id, displayName }) => ({ id, name: displayName }),
        ),
      );
    await counselor
      .post(`/api/visits/${ajay.visitId}/booking/confirm`)
      .send({
        surgeonId: doctor?.id,
        surgeryDate: '2027-01-27',
        theatre: 'OT-1',
        slotStart: '09:30',
        operationType: 'DAY_CARE',
        anaesthesia: 'TOPICAL',
        eye: 'LE',
        bedCategory: 'PRIVATE',
        payor: 'SELF',
        discountBps: 1_000,
        services: [],
        version: 0,
      })
      .expect(204);
  };
  const newBill = async (visitId: string): Promise<Bill> =>
    billSchema.parse((await billing.post('/api/bills').send({ visitId }).expect(201)).body);
  const update = (bill: Bill, change: object) =>
    billing.put(`/api/bills/${bill.id}`).send({
      bedCategory: bill.bedCategory,
      autoAdjustAdvance: bill.autoAdjustAdvance,
      lines: bill.lines.map(({ serviceId, quantity, discountBps }) => ({
        serviceId,
        quantity,
        discountBps,
      })),
      payments: bill.payments.map(({ payMode, amountPaise }) => ({ payMode, amountPaise })),
      version: bill.version,
      ...change,
    });
  const edit = async (bill: Bill, change: object): Promise<Bill> =>
    billSchema.parse((await update(bill, change).expect(200)).body);
  const pull = async (bill: Bill, source: 'investigations' | 'package') =>
    pullResultSchema.parse(
      (await billing.post(`/api/bills/${bill.id}/${source}`).expect(200)).body,
    );
  const save = (bill: Bill) => billing.post(`/api/bills/${bill.id}/save`);
  const consultationLine = () => ({ serviceId: consultationId, quantity: 1, discountBps: 0 });
  const stageOf = async (visitId: string) => {
    const queue = queueSchema.parse((await billing.get('/api/queue')).body);
    return queue.entries.find((entry) => entry.visitId === visitId)?.stage;
  };

  it('numbers an advance receipt', async () => {
    const response = await billing
      .post('/api/receipts')
      .send({ patientId: ajay.patientId, amountPaise: 1_000_000, payMode: 'CASH' })
      .expect(201);
    expect(receiptSchema.parse(response.body).number).toBe('AR/26-27/0001');
  });

  it('bills the consultation and orders from the advance, then locks the bill', async () => {
    const draft = await edit(await newBill(ajay.visitId), {
      lines: [consultationLine()],
      autoAdjustAdvance: true,
    });
    const pulled = await pull(draft, 'investigations');
    expect(pulled).toMatchObject({
      addedCount: 1,
      bill: { number: null, netPaise: 300_000, adjustedPaise: 300_000, payablePaise: 0 },
    });
    const saved = billSchema.parse((await save(pulled.bill).expect(200)).body);
    expect(saved).toMatchObject({ number: 'OP/26-27/0001', depositedPaise: 700_000 });
    await update(saved, { lines: [] }).expect(409);
    await save(saved).expect(409);
    await billing.delete(`/api/bills/${saved.id}`).expect(409);
    expect(await stageOf(ajay.visitId)).toBe('BILLING');
  });

  it('refuses payments that do not match and finishes the visit when they do', async () => {
    const { bill } = await pull(await newBill(ajay.visitId), 'package');
    expect(bill.netPaise).toBe(4_320_000);
    const cash = { payMode: 'CASH', amountPaise: 2_000_000 };
    const short = await edit(bill, {
      autoAdjustAdvance: true,
      payments: [cash, { payMode: 'UPI', amountPaise: 1_600_000 }],
    });
    expect(short.payablePaise).toBe(3_620_000);
    await save(short).expect(422);
    const card = { payMode: 'CARD', amountPaise: 100 };
    await update(short, { payments: [card, card] }).expect(422);
    const paid = await edit(short, {
      payments: [cash, { payMode: 'UPI', amountPaise: 1_620_000 }],
    });
    const saved = billSchema.parse((await save(paid).expect(200)).body);
    expect(saved).toMatchObject({ number: 'OP/26-27/0002', depositedPaise: 0 });
    expect(await stageOf(ajay.visitId)).toBe('DONE');
  });

  it('has nothing left to pull once everything is billed', async () => {
    const bill = await newBill(ajay.visitId);
    expect((await pull(bill, 'investigations')).addedCount).toBe(0);
    expect((await pull(bill, 'package')).addedCount).toBe(0);
    await save(bill).expect(422);
  });

  it('keeps a discount above the limit as a draft', async () => {
    const line = { ...consultationLine(), discountBps: 1_100 };
    const bill = await edit(await newBill(ajay.visitId), {
      lines: [line],
      payments: [{ payMode: 'CASH', amountPaise: 44_500 }],
    });
    expect(bill.needsApproval).toBe(true);
    await save(bill).expect(422);
  });

  it('puts an order on one bill only and releases it when the draft is discarded', async () => {
    const { visitId } = await startCounselling(app, 'Bina');
    const drafts = await Promise.all([newBill(visitId), newBill(visitId), newBill(visitId)]);
    const pulls = await Promise.all(drafts.map((draft) => pull(draft, 'investigations')));
    const winner = pulls.find((result) => result.addedCount === 1);
    expect(pulls.filter((result) => result.addedCount === 1)).toHaveLength(1);
    await billing.delete(`/api/bills/${winner?.bill.id ?? ''}`).expect(204);
    const other = drafts.find((draft) => draft.id !== winner?.bill.id) ?? drafts[0];
    expect((await pull(other, 'investigations')).addedCount).toBe(1);
  });

  it('never spends the same advance twice', async () => {
    const chitra = await startVisit(app, 'Chitra');
    await billing
      .post('/api/receipts')
      .send({ patientId: chitra.patientId, amountPaise: 50_000, payMode: 'UPI' })
      .expect(201);
    const drafts: Bill[] = [];
    for (let index = 0; index < 2; index += 1) {
      const change = { lines: [consultationLine()], autoAdjustAdvance: true };
      drafts.push(await edit(await newBill(chitra.visitId), change));
    }
    const results = await Promise.all(drafts.map((draft) => save(draft)));
    expect(results.map((result) => result.status).toSorted((a, b) => a - b)).toEqual([200, 422]);
    const response = await billing.get(`/api/visits/${chitra.visitId}/billing`).expect(200);
    expect(visitBillingSchema.parse(response.body).depositedPaise).toBe(0);
  });

  it('gives ten parallel saves ten consecutive numbers', async () => {
    const drafts: Bill[] = [];
    for (let index = 0; index < 10; index += 1) {
      const { visitId } = await startVisit(app, `Patient${String(index)}`);
      drafts.push(
        await edit(await newBill(visitId), {
          lines: [consultationLine()],
          payments: [{ payMode: 'CASH', amountPaise: 50_000 }],
        }),
      );
    }
    const responses = await Promise.all(drafts.map((draft) => save(draft)));
    const numbers = responses
      .map((response) => Number(billSchema.parse(response.body).number?.slice(-4)))
      .toSorted((a, b) => a - b);
    const first = numbers[0] ?? 0;
    expect(first).toBe(4);
    expect(numbers).toEqual(Array.from({ length: 10 }, (_, index) => first + index));
  });

  it('lists the visits of a patient', async () => {
    const response = await billing.get(`/api/patients/${ajay.patientId}/visits`).expect(200);
    expect(visitListSchema.parse(response.body).map((visit) => visit.id)).toEqual([ajay.visitId]);
  });

  it('is closed to other roles and never cached', async () => {
    const optometrist = await app.signIn('optometrist');
    await optometrist.post('/api/bills').send({ visitId: ajay.visitId }).expect(403);
    const response = await billing.get(`/api/visits/${ajay.visitId}/billing`).expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
  });
});
