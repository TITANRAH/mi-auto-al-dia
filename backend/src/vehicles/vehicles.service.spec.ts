import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { ClientsService } from '../clients/clients.service.js';
import type { Vehicle, VehiclesRepository } from './vehicles.repository.js';
import { VehiclesService } from './vehicles.service.js';

const WORKSHOP_ID = 10;
const CLIENT_ID = 7;
const data = { plate: 'KXTR21', modelId: 2, year: 2018, color: 'Rojo' };
const vehicle: Vehicle = {
  id: 3,
  plate: 'KXTR21',
  year: 2018,
  color: 'Rojo',
  brand: { id: 1, name: 'Toyota' },
  model: { id: 2, name: 'Yaris' },
  client: { id: CLIENT_ID, name: 'Camila Soto' },
  hasOrders: false,
};

function createService() {
  const getClient = vi.fn().mockResolvedValue(vehicle.client);
  const modelExists = vi.fn().mockResolvedValue(true);
  const isPlateInWorkshop = vi.fn().mockResolvedValue(true);
  const create = vi
    .fn<() => Promise<Vehicle | null>>()
    .mockResolvedValue(vehicle);
  const update = vi
    .fn<() => Promise<Vehicle | null>>()
    .mockResolvedValue(vehicle);
  const findById = vi
    .fn<() => Promise<Vehicle | null>>()
    .mockResolvedValue(vehicle);
  const findByClient = vi.fn().mockResolvedValue([vehicle]);
  const findPage = vi.fn().mockResolvedValue({ items: [vehicle], total: 1 });
  const repository = {
    modelExists,
    isPlateInWorkshop,
    create,
    update,
    findById,
    findByClient,
    findPage,
  } as unknown as VehiclesRepository;
  const clients = { getById: getClient } as unknown as ClientsService;

  return {
    getClient,
    modelExists,
    isPlateInWorkshop,
    create,
    update,
    findById,
    findByClient,
    findPage,
    service: new VehiclesService(repository, clients),
  };
}

describe('VehiclesService: registrar', () => {
  it('RF-01: guarda el vehículo del cliente', async () => {
    const { service, getClient, create } = createService();

    await expect(
      service.register(WORKSHOP_ID, CLIENT_ID, data),
    ).resolves.toEqual(vehicle);

    expect(getClient).toHaveBeenCalledWith(WORKSHOP_ID, CLIENT_ID);
    expect(create).toHaveBeenCalledWith(CLIENT_ID, data);
  });

  it('RF-01 (RN01): no registra vehículos a un cliente de otro taller', async () => {
    const { service, getClient, create } = createService();
    getClient.mockRejectedValue(new NotFoundException('El cliente no existe'));

    await expect(
      service.register(WORKSHOP_ID, CLIENT_ID, data),
    ).rejects.toThrow('El cliente no existe');
    expect(create).not.toHaveBeenCalled();
  });

  it('RF-04: rechaza un modelo que no está en la lista', async () => {
    const { service, modelExists, create } = createService();
    modelExists.mockResolvedValue(false);

    await expect(
      service.register(WORKSHOP_ID, CLIENT_ID, data),
    ).rejects.toThrow(new BadRequestException('Elige un modelo de la lista'));
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    [true, 'Esta patente ya está registrada en tu taller'],
    [false, 'No se puede registrar esta patente'],
  ])(
    'RF-03: patente repetida (del mismo taller: %s)',
    async (inWorkshop, message) => {
      const { service, create, isPlateInWorkshop } = createService();
      create.mockResolvedValue(null);
      isPlateInWorkshop.mockResolvedValue(inWorkshop);

      await expect(
        service.register(WORKSHOP_ID, CLIENT_ID, data),
      ).rejects.toThrow(new ConflictException(message));
      expect(isPlateInWorkshop).toHaveBeenCalledWith(WORKSHOP_ID, 'KXTR21');
    },
  );
});

describe('VehiclesService: consultar', () => {
  it('RF-06: muestra los vehículos de un cliente del taller', async () => {
    const { service, getClient, findByClient } = createService();

    await expect(service.listByClient(WORKSHOP_ID, CLIENT_ID)).resolves.toEqual(
      [vehicle],
    );

    expect(getClient).toHaveBeenCalledWith(WORKSHOP_ID, CLIENT_ID);
    expect(findByClient).toHaveBeenCalledWith(CLIENT_ID);
  });

  it('RF-06 (RN01): no muestra los vehículos de un cliente de otro taller', async () => {
    const { service, getClient, findByClient } = createService();
    getClient.mockRejectedValue(new NotFoundException('El cliente no existe'));

    await expect(service.listByClient(WORKSHOP_ID, CLIENT_ID)).rejects.toThrow(
      NotFoundException,
    );
    expect(findByClient).not.toHaveBeenCalled();
  });

  it('RF-06: lista de 20 en 20', async () => {
    const { service, findPage } = createService();

    await expect(service.list(WORKSHOP_ID, 'camila', 2)).resolves.toEqual({
      items: [vehicle],
      total: 1,
      page: 2,
      pageSize: 20,
    });
    expect(findPage).toHaveBeenCalledWith(WORKSHOP_ID, 'camila', 2, 20);
  });

  it('RF-06, RF-07 (RN01): un vehículo de otro taller no existe', async () => {
    const { service, findById, update } = createService();
    findById.mockResolvedValue(null);
    const notFound = new NotFoundException('El vehículo no existe');

    await expect(service.getById(WORKSHOP_ID, 3)).rejects.toThrow(notFound);
    await expect(service.update(WORKSHOP_ID, 3, data)).rejects.toThrow(
      notFound,
    );
    expect(update).not.toHaveBeenCalled();
  });
});

describe('VehiclesService: editar', () => {
  it('RF-07: corrige la patente si no tiene órdenes', async () => {
    const { service, update } = createService();
    const changes = { ...data, plate: 'BB1234' };

    await service.update(WORKSHOP_ID, 3, changes);

    expect(update).toHaveBeenCalledWith(WORKSHOP_ID, 3, changes, true);
  });

  it('RF-07: con órdenes no permite cambiar la patente', async () => {
    const { service, findById, update } = createService();
    findById.mockResolvedValue({ ...vehicle, hasOrders: true });

    await expect(
      service.update(WORKSHOP_ID, 3, { ...data, plate: 'BB1234' }),
    ).rejects.toThrow(
      new ConflictException(
        'No se puede cambiar la patente de un vehículo con órdenes de trabajo',
      ),
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('RF-07: con órdenes sí permite cambiar los demás datos', async () => {
    const { service, findById, update } = createService();
    findById.mockResolvedValue({ ...vehicle, hasOrders: true });
    const changes = { ...data, color: 'Azul' };

    await service.update(WORKSHOP_ID, 3, changes);

    expect(update).toHaveBeenCalledWith(WORKSHOP_ID, 3, changes, false);
  });

  it('RF-04: rechaza un modelo que no está en la lista', async () => {
    const { service, modelExists, update } = createService();
    modelExists.mockResolvedValue(false);

    await expect(service.update(WORKSHOP_ID, 3, data)).rejects.toThrow(
      BadRequestException,
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('RF-03: al corregir la patente por una repetida, explica el motivo', async () => {
    const { service, update, isPlateInWorkshop } = createService();
    update.mockResolvedValue(null);
    isPlateInWorkshop.mockResolvedValue(false);

    await expect(
      service.update(WORKSHOP_ID, 3, { ...data, plate: 'BB1234' }),
    ).rejects.toThrow('No se puede registrar esta patente');
  });
});
