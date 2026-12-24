import { createHash, randomBytes } from 'node:crypto';

export function generateAccessCode(): string {
  return randomBytes(32).toString('hex');
}

export function hashAccessCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}
