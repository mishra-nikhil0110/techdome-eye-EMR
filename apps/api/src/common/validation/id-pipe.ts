import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

export const idPipe = new ZodValidationPipe(z.uuid());
