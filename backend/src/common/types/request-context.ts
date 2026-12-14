import type { Request } from 'express';

export interface AuthenticatedUser {
  userId: number;
  workshopId?: number;
}

export interface RequestWithContext extends Request {
  user?: AuthenticatedUser;
  handlerName?: string;
}
