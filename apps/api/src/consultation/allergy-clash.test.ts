import { withClashes } from './allergy-clash';

const decidedAt = new Date('2026-12-29T10:00:00Z');
const medicine = {
  id: 'm1',
  name: 'Moxifloxacin 0.5% eye drops',
  eye: 'RE' as const,
  dose: '1 drop',
  frequency: 'QID',
  days: 7,
  overrideReason: null,
  decidedAt,
};
const clash = {
  visitMedicineId: 'm1',
  salt: 'Moxifloxacin',
  recordedAt: new Date('2026-12-29T09:00:00Z'),
};

describe('withClashes', () => {
  it('blocks a medicine that contains an allergic salt', () => {
    expect(withClashes(medicine, [clash])).toMatchObject({
      isBlocking: true,
      clashingSalts: ['Moxifloxacin'],
    });
  });

  it('allows a medicine without a clash or with an override', () => {
    expect(withClashes(medicine, []).isBlocking).toBe(false);
    expect(withClashes({ ...medicine, overrideReason: 'Benefit' }, [clash]).isBlocking).toBe(false);
  });

  it('blocks again when an allergy is recorded after the override', () => {
    const later = { ...clash, recordedAt: new Date('2026-12-29T11:00:00Z') };
    expect(withClashes({ ...medicine, overrideReason: 'Benefit' }, [later]).isBlocking).toBe(true);
  });
});
