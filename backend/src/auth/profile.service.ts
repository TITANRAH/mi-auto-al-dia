import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import {
  AuthRepository,
  type ProfileChanges,
  type SessionUser,
} from './auth.repository.js';
import { BCRYPT_ROUNDS } from './auth.service.js';

@Injectable()
export class ProfileService {
  constructor(
    @Inject(AuthRepository) private readonly repository: AuthRepository,
  ) {}

  getProfile(userId: number): Promise<SessionUser> {
    return this.repository.findProfile(userId);
  }

  updateProfile(userId: number, changes: ProfileChanges): Promise<SessionUser> {
    return this.repository.updateProfile(userId, changes);
  }

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const currentHash = await this.repository.findPasswordHash(userId);

    if (!currentHash || !(await compare(currentPassword, currentHash))) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }

    await this.repository.updatePassword(
      userId,
      await hash(newPassword, BCRYPT_ROUNDS),
    );
  }
}
