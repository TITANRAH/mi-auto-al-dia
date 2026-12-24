import { Inject, Injectable } from '@nestjs/common';
import type { UserRole, UserStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
}

export interface Account extends SessionUser {
  status: UserStatus;
  passwordHash: string | null;
}

export interface AccountAccess {
  id: number;
  role: UserRole;
  status: UserStatus;
  workshopId: number | null;
}

export interface ProfileChanges {
  name: string;
  phone?: string | null;
}

const PROFILE_COLUMNS = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
} as const;

@Injectable()
export class AuthRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<Account | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        passwordHash: true,
      },
    });
  }

  findAccess(id: number): Promise<AccountAccess | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, status: true, workshopId: true },
    });
  }

  findProfile(id: number): Promise<SessionUser> {
    return this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: PROFILE_COLUMNS,
    });
  }

  updateProfile(id: number, changes: ProfileChanges): Promise<SessionUser> {
    return this.prisma.user.update({
      where: { id },
      data: { name: changes.name, phone: changes.phone },
      select: PROFILE_COLUMNS,
    });
  }

  async findPasswordHash(id: number): Promise<string | null> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: { passwordHash: true },
    });
    return user.passwordHash;
  }

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
  }
}
