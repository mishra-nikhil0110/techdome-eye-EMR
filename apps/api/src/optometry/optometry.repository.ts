import type {
  AddComplaintInput,
  AddIopInput,
  GlassRx,
  VisionReading,
  Workup,
} from '@eye-emr/shared';

export const OPTOMETRY_REPOSITORY = Symbol('OPTOMETRY_REPOSITORY');

export interface NewComplaint extends AddComplaintInput {
  readonly visitId: string;
  readonly startDate: string;
}

export interface NewIop extends Omit<AddIopInput, 'time'> {
  readonly visitId: string;
  readonly measuredAt: Date;
}

export type IopRecord = Omit<Workup['iop'][number], 'correctedRe' | 'correctedLe'>;

export interface OptometryRepository {
  listComplaints(visitId: string): Promise<Workup['complaints']>;
  addComplaint(complaint: NewComplaint, authorId: string): Promise<string | undefined>;
  removeComplaint(visitId: string, id: string, authorId: string): Promise<boolean>;
  listVision(visitId: string): Promise<VisionReading[]>;
  saveVision(
    visitId: string,
    reading: VisionReading,
    authorId: string,
  ): Promise<number | undefined>;
  findGlassRx(visitId: string): Promise<GlassRx | undefined>;
  saveGlassRx(visitId: string, rx: GlassRx, authorId: string): Promise<number | undefined>;
  listIop(visitId: string): Promise<IopRecord[]>;
  addIop(reading: NewIop, authorId: string): Promise<string>;
  removeIop(visitId: string, id: string, authorId: string): Promise<boolean>;
}
