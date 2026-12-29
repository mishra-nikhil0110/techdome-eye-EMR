import { AppError } from '../common/errors/app-error';
import { violatesConstraint } from '../database/constraint-violation';

interface UniqueField {
  readonly constraint: string;
  readonly field: 'name' | 'code';
}

const UNIQUE_FIELDS: readonly UniqueField[] = [
  { constraint: 'salts_name_unique', field: 'name' },
  { constraint: 'complaints_name_unique', field: 'name' },
  { constraint: 'medicines_name_unique', field: 'name' },
  { constraint: 'services_name_unique', field: 'name' },
  { constraint: 'services_code_unique', field: 'code' },
];

export async function rejectDuplicates<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    const match = UNIQUE_FIELDS.find(({ constraint }) => violatesConstraint(error, constraint));
    if (!match) {
      throw error;
    }
    const message = `This ${match.field} is already in the master list`;
    throw new AppError('CONFLICT', message, { [match.field]: message });
  }
}
