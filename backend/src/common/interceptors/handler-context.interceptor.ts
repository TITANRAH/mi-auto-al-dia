import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import type { RequestWithContext } from '../types/request-context.js';

@Injectable()
export class HandlerContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    request.handlerName = `${context.getClass().name}.${context.getHandler().name}`;

    return next.handle();
  }
}
