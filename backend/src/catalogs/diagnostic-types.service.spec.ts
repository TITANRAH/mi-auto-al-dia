import { ConflictException, NotFoundException } from '@nestjs/common';
import type {
  DiagnosticType,
  DiagnosticTypesRepository,
} from './diagnostic-types.repository.js';
import { DiagnosticTypesService } from './diagnostic-types.service.js';

const WORKSHOP_ID = 10;
const general: DiagnosticType = {
  id: 1,
  name: 'Diagnóstico general',
  price: 15000,
  active: true,
};
const electric: DiagnosticType = {
  id: 2,
  name: 'Eléctrico',
  price: 20000,
  active: false,
};

function createService() {
  const findAll = vi
    .fn<() => Promise<DiagnosticType[]>>()
    .mockResolvedValue([general, electric]);
  const findById = vi
    .fn<() => Promise<DiagnosticType | null>>()
    .mockResolvedValue(general);
  const create = vi.fn().mockResolvedValue(general);
  const update = vi.fn().mockResolvedValue(general);
  const repository = {
    findAll,
    findById,
    create,
    update,
  } as unknown as DiagnosticTypesRepository;

  return {
    findAll,
    findById,
    create,
    update,
    service: new DiagnosticTypesService(repository),
  };
}

describe('DiagnosticTypesService', () => {
  it('RF-09: lista primero los activos y después los inactivos, por nombre', async () => {
    const { service, findAll } = createService();
    const optics = { ...general, id: 3, name: 'Óptica' };
    const scanner = { ...general, id: 4, name: 'Escáner' };
    const brakes = { ...electric, id: 5, name: 'Frenos' };
    findAll.mockResolvedValue([brakes, optics, electric, scanner]);

    const list = await service.list(WORKSHOP_ID);

    expect(list.map((type) => type.name)).toEqual([
      'Escáner',
      'Óptica',
      'Eléctrico',
      'Frenos',
    ]);
    expect(findAll).toHaveBeenCalledWith(WORKSHOP_ID);
  });

  it('RF-08: crea el diagnóstico en el taller de la sesión', async () => {
    const { service, create } = createService();
    const data = { name: 'Escáner', price: 0 };

    await expect(service.create(WORKSHOP_ID, data)).resolves.toEqual(general);

    expect(create).toHaveBeenCalledWith(WORKSHOP_ID, data);
  });

  it.each(['Diagnóstico general', 'DIAGNÓSTICO GENERAL', 'eléctrico'])(
    'RF-08: rechaza el nombre repetido "%s", activo o inactivo',
    async (name) => {
      const { service, create } = createService();

      await expect(
        service.create(WORKSHOP_ID, { name, price: 1000 }),
      ).rejects.toThrow(
        new ConflictException('Ya tienes un diagnóstico con ese nombre'),
      );
      expect(create).not.toHaveBeenCalled();
    },
  );

  it('RF-10: edita el precio conservando su propio nombre', async () => {
    const { service, update } = createService();
    const changes = { name: general.name, price: 18000 };

    await service.update(WORKSHOP_ID, general.id, changes);

    expect(update).toHaveBeenCalledWith(WORKSHOP_ID, general.id, changes);
  });

  it('RF-10: no permite usar el nombre de otro diagnóstico del taller', async () => {
    const { service, update } = createService();

    await expect(
      service.update(WORKSHOP_ID, general.id, {
        name: 'ELÉCTRICO',
        price: 15000,
      }),
    ).rejects.toThrow(ConflictException);
    expect(update).not.toHaveBeenCalled();
  });

  it.each([true, false])('RF-11: cambia el estado a %s', async (active) => {
    const { service, update } = createService();

    await service.setActive(WORKSHOP_ID, general.id, active);

    expect(update).toHaveBeenCalledWith(WORKSHOP_ID, general.id, { active });
  });

  it('RF-10, RF-11: un diagnóstico de otro taller no existe', async () => {
    const { service, findById, update } = createService();
    findById.mockResolvedValue(null);
    const notFound = new NotFoundException('El diagnóstico no existe');

    await expect(service.getById(WORKSHOP_ID, 9)).rejects.toThrow(notFound);
    await expect(
      service.update(WORKSHOP_ID, 9, { name: 'Otro', price: 1 }),
    ).rejects.toThrow(notFound);
    await expect(service.setActive(WORKSHOP_ID, 9, false)).rejects.toThrow(
      notFound,
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('RF-03 (006): entrega para la orden solo un diagnóstico activo del taller', async () => {
    const { service, findById } = createService();

    await expect(service.findActive(WORKSHOP_ID, general.id)).resolves.toEqual(
      general,
    );
    expect(findById).toHaveBeenCalledWith(WORKSHOP_ID, general.id);

    findById.mockResolvedValue(electric);
    await expect(
      service.findActive(WORKSHOP_ID, electric.id),
    ).resolves.toBeNull();

    findById.mockResolvedValue(null);
    await expect(service.findActive(WORKSHOP_ID, 9)).resolves.toBeNull();
  });
});
