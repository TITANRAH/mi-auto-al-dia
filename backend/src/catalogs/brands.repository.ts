import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface BrandWithModels {
  id: number;
  name: string;
  models: { id: number; name: string }[];
}

@Injectable()
export class BrandsRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findAll(): Promise<BrandWithModels[]> {
    return this.prisma.brand.findMany({
      select: {
        id: true,
        name: true,
        models: { select: { id: true, name: true } },
      },
    });
  }
}
