import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DiagnosticTypesRepository,
  type DiagnosticType,
  type DiagnosticTypeData,
} from './diagnostic-types.repository.js';

@Injectable()
export class DiagnosticTypesService {
  constructor(
    @Inject(DiagnosticTypesRepository)
    private readonly repository: DiagnosticTypesRepository,
  ) {}

  async list(workshopId: number): Promise<DiagnosticType[]> {
    const types = await this.repository.findAll(workshopId);
    return types.toSorted(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        a.name.localeCompare(b.name, 'es'),
    );
  }

  async getById(workshopId: number, id: number): Promise<DiagnosticType> {
    const type = await this.repository.findById(workshopId, id);
    if (!type) throw new NotFoundException('El diagnóstico no existe');
    return type;
  }

  async findActive(
    workshopId: number,
    id: number,
  ): Promise<DiagnosticType | null> {
    const type = await this.repository.findById(workshopId, id);
    return type?.active ? type : null;
  }

  async create(
    workshopId: number,
    data: DiagnosticTypeData,
  ): Promise<DiagnosticType> {
    await this.checkNameIsFree(workshopId, data.name);
    return this.repository.create(workshopId, data);
  }

  async update(
    workshopId: number,
    id: number,
    data: DiagnosticTypeData,
  ): Promise<DiagnosticType> {
    await this.getById(workshopId, id);
    await this.checkNameIsFree(workshopId, data.name, id);
    return this.repository.update(workshopId, id, data);
  }

  async setActive(
    workshopId: number,
    id: number,
    active: boolean,
  ): Promise<DiagnosticType> {
    await this.getById(workshopId, id);
    return this.repository.update(workshopId, id, { active });
  }

  private async checkNameIsFree(
    workshopId: number,
    name: string,
    ownId?: number,
  ): Promise<void> {
    const types = await this.repository.findAll(workshopId);
    const isTaken = types.some(
      (type) =>
        type.id !== ownId && type.name.toLowerCase() === name.toLowerCase(),
    );
    if (isTaken) {
      throw new ConflictException('Ya tienes un diagnóstico con ese nombre');
    }
  }
}
