import type { Request } from 'express';
import type { UserRole } from '../../generated/prisma/client.js';

export interface AuthenticatedUser {
  userId: number;
  role: UserRole;
  workshopId?: number;
}

export interface RequestWithContext extends Request {
  user?: AuthenticatedUser;
  handlerName?: string;
}
