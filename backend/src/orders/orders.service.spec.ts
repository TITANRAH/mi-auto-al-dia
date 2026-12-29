import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { DiagnosticTypesService } from '../catalogs/diagnostic-types.service.js';
import type { VehiclesService } from '../vehicles/vehicles.service.js';
import type { Order, OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';

const WORKSHOP_ID = 10;
const USER_ID = 1;
const VEHICLE_ID = 3;
const corrections = {
  mileage: 85000,
  reportedProblem: 'Ruido al frenar',
  receptionNotes: 'Rayón en la puerta',
};
const data = { ...corrections, diagnosticTypeId: 4 };
const order: Order = {
  id: 25,
  receivedAt: new Date('2026-12-28T15:30:00Z'),
  status: { id: 1, name: 'Recibido' },
  ...corrections,
  diagnostic: { name: 'Diagnóstico general', value: 15000 },
  vehicle: {
    id: VEHICLE_ID,
    plate: 'KXTR21',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2018,
    color: 'Rojo',
  },
  client: { id: 7, name: 'Camila Soto', phone: null },
  workshop: {
    name: 'TCcars',
    rut: '76123456-7',
    address: 'Av. La Florida 1234',
    phone: '+56911111111',
  },
};
const summary = {
  id: order.id,
  receivedAt: order.receivedAt,
  status: order.status,
  vehicle: { id: VEHICLE_ID, plate: 'KXTR21' },
  client: { id: 7, name: 'Camila Soto' },
};
const vehicleNotFound = new NotFoundException('El vehículo no existe');

function createService() {
  const getVehicle = vi.fn().mockResolvedValue({ id: VEHICLE_ID });
  const findActive = vi
    .fn()
    .mockResolvedValue({ id: 4, name: 'Diagnóstico general', price: 15000 });
  const create = vi.fn<() => Promise<Order | null>>().mockResolvedValue(order);
  const update = vi.fn<() => Promise<Order | null>>().mockResolvedValue(order);
  const findById = vi
    .fn<() => Promise<Order | null>>()
    .mockResolvedValue(order);
  const findByVehicle = vi.fn().mockResolvedValue([summary]);
  const findOpenPage = vi
    .fn()
    .mockResolvedValue({ items: [summary], total: 21 });
  const repository = {
    create,
    update,
    findById,
    findByVehicle,
    findOpenPage,
  } as unknown as OrdersRepository;
  const vehicles = { getById: getVehicle } as unknown as VehiclesService;
  const diagnosticTypes = { findActive } as unknown as DiagnosticTypesService;

  return {
    getVehicle,
    findActive,
    create,
    update,
    findById,
    findByVehicle,
    findOpenPage,
    service: new OrdersService(repository, vehicles, diagnosticTypes),
  };
}

describe('OrdersService: registrar', () => {
  it('RF-01, RF-03 (RN08): guarda la orden con el precio vigente del diagnóstico', async () => {
    const { service, getVehicle, findActive, create } = createService();

    await expect(
      service.register(WORKSHOP_ID, USER_ID, VEHICLE_ID, data),
    ).resolves.toEqual(order);

    expect(getVehicle).toHaveBeenCalledWith(WORKSHOP_ID, VEHICLE_ID);
    expect(findActive).toHaveBeenCalledWith(WORKSHOP_ID, 4);
    expect(create).toHaveBeenCalledWith(WORKSHOP_ID, USER_ID, VEHICLE_ID, {
      ...data,
      diagnosticValue: 15000,
    });
  });

  it('RF-01 (RN01): no registra órdenes para un vehículo de otro taller', async () => {
    const { service, getVehicle, create } = createService();
    getVehicle.mockRejectedValue(vehicleNotFound);

    await expect(
      service.register(WORKSHOP_ID, USER_ID, VEHICLE_ID, data),
    ).rejects.toThrow(vehicleNotFound);
    expect(create).not.toHaveBeenCalled();
  });

  it('RF-03: rechaza un diagnóstico inactivo o de otro taller', async () => {
    const { service, findActive, create } = createService();
    findActive.mockResolvedValue(null);

    await expect(
      service.register(WORKSHOP_ID, USER_ID, VEHICLE_ID, data),
    ).rejects.toThrow(
      new BadRequestException('Elige un diagnóstico de la lista'),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('RF-05: rechaza una segunda orden abierta', async () => {
    const { service, create } = createService();
    create.mockResolvedValue(null);

    await expect(
      service.register(WORKSHOP_ID, USER_ID, VEHICLE_ID, data),
    ).rejects.toThrow(
      new ConflictException('Este vehículo ya tiene una orden abierta'),
    );
  });
});

describe('OrdersService: consultar', () => {
  it('RF-06 (RN01): muestra una orden del taller y oculta las de otro', async () => {
    const { service, findById } = createService();

    await expect(service.getById(WORKSHOP_ID, order.id)).resolves.toEqual(
      order,
    );
    expect(findById).toHaveBeenCalledWith(WORKSHOP_ID, order.id);

    findById.mockResolvedValue(null);
    await expect(service.getById(WORKSHOP_ID, order.id)).rejects.toThrow(
      new NotFoundException('La orden no existe'),
    );
  });

  it('RF-08: muestra las órdenes de un vehículo del taller', async () => {
    const { service, findByVehicle } = createService();

    await expect(
      service.listByVehicle(WORKSHOP_ID, VEHICLE_ID),
    ).resolves.toEqual([summary]);
    expect(findByVehicle).toHaveBeenCalledWith(WORKSHOP_ID, VEHICLE_ID);
  });

  it('RF-08 (RN01): no muestra las órdenes de un vehículo de otro taller', async () => {
    const { service, getVehicle, findByVehicle } = createService();
    getVehicle.mockRejectedValue(vehicleNotFound);

    await expect(
      service.listByVehicle(WORKSHOP_ID, VEHICLE_ID),
    ).rejects.toThrow(vehicleNotFound);
    expect(findByVehicle).not.toHaveBeenCalled();
  });

  it('RF-08: lista las órdenes abiertas de 20 en 20', async () => {
    const { service, findOpenPage } = createService();

    await expect(service.listOpen(WORKSHOP_ID, 2)).resolves.toEqual({
      items: [summary],
      total: 21,
      page: 2,
      pageSize: 20,
    });
    expect(findOpenPage).toHaveBeenCalledWith(WORKSHOP_ID, 2, 20);
  });
});

describe('OrdersService: corregir', () => {
  const onlyReceived = new ConflictException(
    'Solo se puede corregir una orden en estado Recibido',
  );

  it('RF-07: corrige una orden en Recibido', async () => {
    const { service, update } = createService();

    await expect(
      service.update(WORKSHOP_ID, order.id, corrections),
    ).resolves.toEqual(order);
    expect(update).toHaveBeenCalledWith(WORKSHOP_ID, order.id, corrections);
  });

  it.each([2, 3, 4, 5, 6, 7])(
    'RF-07 (RN03): no corrige una orden en el estado %i',
    async (statusId) => {
      const { service, findById, update } = createService();
      findById.mockResolvedValue({
        ...order,
        status: { id: statusId, name: 'Otro' },
      });

      await expect(
        service.update(WORKSHOP_ID, order.id, corrections),
      ).rejects.toThrow(onlyReceived);
      expect(update).not.toHaveBeenCalled();
    },
  );

  it('RF-07: si la orden avanza mientras se corrige, no la cambia', async () => {
    const { service, update } = createService();
    update.mockResolvedValue(null);

    await expect(
      service.update(WORKSHOP_ID, order.id, corrections),
    ).rejects.toThrow(onlyReceived);
  });

  it('RF-07 (RN01): no corrige una orden de otro taller', async () => {
    const { service, findById, update } = createService();
    findById.mockResolvedValue(null);

    await expect(
      service.update(WORKSHOP_ID, order.id, corrections),
    ).rejects.toThrow(new NotFoundException('La orden no existe'));
    expect(update).not.toHaveBeenCalled();
  });
});
