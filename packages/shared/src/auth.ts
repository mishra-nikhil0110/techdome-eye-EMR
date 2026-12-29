import { z } from 'zod';
import { ROLES } from './enums';

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Enter your username').max(60),
  password: z.string().min(1, 'Enter your password').max(200),
});

export const sessionUserSchema = z.object({
  id: z.uuid(),
  displayName: z.string(),
  role: z.enum(ROLES),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SessionUser = z.infer<typeof sessionUserSchema>;
