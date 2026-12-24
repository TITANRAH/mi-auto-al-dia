import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthRepository } from '../../auth/auth.repository.js';
import { UserStatus } from '../../generated/prisma/client.js';
import type { RequestWithContext } from '../types/request-context.js';

const INVALID_SESSION = 'Tu sesión no es válida. Inicia sesión nuevamente.';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(AuthRepository) private readonly repository: AuthRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const userId = await this.readUserId(request.headers.authorization);
    const account = await this.repository.findAccess(userId);

    if (account?.status !== UserStatus.ACTIVO) {
      throw new UnauthorizedException(INVALID_SESSION);
    }

    request.user = {
      userId: account.id,
      role: account.role,
      workshopId: account.workshopId ?? undefined,
    };
    return true;
  }

  private async readUserId(authorization = ''): Promise<number> {
    const [type, token] = authorization.split(' ');
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException(INVALID_SESSION);
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub: number }>(token);
      return payload.sub;
    } catch {
      throw new UnauthorizedException(INVALID_SESSION);
    }
  }
}
