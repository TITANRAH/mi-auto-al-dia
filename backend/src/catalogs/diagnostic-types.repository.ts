import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface DiagnosticType {
  id: number;
  name: string;
  price: number;
  active: boolean;
}

export interface DiagnosticTypeData {
  name: string;
  price: number;
}

const DIAGNOSTIC_TYPE_COLUMNS = {
  id: true,
  name: true,
  price: true,
  active: true,
} as const;

@Injectable()
export class DiagnosticTypesRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findAll(workshopId: number): Promise<DiagnosticType[]> {
    return this.prisma.diagnosticType.findMany({
      where: { workshopId },
      select: DIAGNOSTIC_TYPE_COLUMNS,
    });
  }

  findById(workshopId: number, id: number): Promise<DiagnosticType | null> {
    return this.prisma.diagnosticType.findUnique({
      where: { id, workshopId },
      select: DIAGNOSTIC_TYPE_COLUMNS,
    });
  }

  create(
    workshopId: number,
    { name, price }: DiagnosticTypeData,
  ): Promise<DiagnosticType> {
    return this.prisma.diagnosticType.create({
      data: { workshopId, name, price },
      select: DIAGNOSTIC_TYPE_COLUMNS,
    });
  }

  update(
    workshopId: number,
    id: number,
    changes: Partial<Omit<DiagnosticType, 'id'>>,
  ): Promise<DiagnosticType> {
    return this.prisma.diagnosticType.update({
      where: { id, workshopId },
      data: changes,
      select: DIAGNOSTIC_TYPE_COLUMNS,
    });
  }
}
