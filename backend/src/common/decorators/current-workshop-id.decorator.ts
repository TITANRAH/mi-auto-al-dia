import {
  createParamDecorator,
  ForbiddenException,
  type ExecutionContext,
} from '@nestjs/common';
import type { RequestWithContext } from '../types/request-context.js';

export const CurrentWorkshopId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): number => {
    const { user } = context.switchToHttp().getRequest<RequestWithContext>();
    if (!user?.workshopId) {
      throw new ForbiddenException(
        'No tienes permiso para realizar esta acción',
      );
    }
    return user.workshopId;
  },
);
