import { Prisma, PrismaClient } from '../../src/generated/prisma/client.js';
import {
  createTestPrisma,
  createWorkOrderFixture,
  inRolledBackTransaction,
  WorkOrderFixture,
} from './db-test-helpers.js';

type Operation = (
  tx: Prisma.TransactionClient,
  fx: WorkOrderFixture,
) => Promise<unknown>;

interface Attempt {
  label: string;
  run: Operation;
}

interface CheckCase {
  constraint: string;
  rule: string;
  invalid: Attempt[];
  valid: Attempt[];
}

const DAY = 86_400_000;
const yesterday = () => new Date(Date.now() - DAY);
const tomorrow = () => new Date(Date.now() + DAY);

const attempt = (label: string, run: Operation): Attempt => ({ label, run });

const setPlate = (plate: string): Attempt =>
  attempt(`patente "${plate}"`, (tx, fx) =>
    tx.vehicle.update({ where: { id: fx.vehicleId }, data: { plate } }),
  );
const setYear = (year: number): Attempt =>
  attempt(`año ${year}`, (tx, fx) =>
    tx.vehicle.update({ where: { id: fx.vehicleId }, data: { year } }),
  );
const setRut = (rut: string): Attempt =>
  attempt(`RUT "${rut}"`, (tx, fx) =>
    tx.workshop.update({ where: { id: fx.workshopId }, data: { rut } }),
  );
const createEmail = (email: string): Attempt =>
  attempt(`correo "${email}"`, (tx) =>
    tx.user.create({ data: { email, name: 'X', role: 'CLIENTE' } }),
  );
const setItem = (label: string, data: Prisma.QuoteItemUpdateInput): Attempt =>
  attempt(label, (tx, fx) =>
    tx.quoteItem.update({ where: { id: fx.quoteItemId }, data }),
  );
const setQuote = (label: string, data: Prisma.QuoteUpdateInput): Attempt =>
  attempt(label, (tx, fx) =>
    tx.quote.update({ where: { id: fx.quoteId }, data }),
  );
const setOrder = (label: string, data: Prisma.WorkOrderUpdateInput): Attempt =>
  attempt(label, (tx, fx) =>
    tx.workOrder.update({ where: { id: fx.workOrderId }, data }),
  );
const createUser = (
  label: string,
  data: Prisma.UserUncheckedCreateInput,
): Attempt => attempt(label, (tx) => tx.user.create({ data }));
const createUserInWorkshop = (
  label: string,
  email: string,
  role: 'TALLER' | 'CLIENTE',
): Attempt =>
  attempt(label, (tx, fx) =>
    tx.user.create({
      data: { email, name: 'X', role, workshopId: fx.workshopId },
    }),
  );
const createSubscription = (
  label: string,
  data: { monthlyValue: number; startDate: Date; endDate?: Date },
): Attempt =>
  attempt(label, (tx, fx) =>
    tx.subscription.create({
      data: { workshopId: fx.workshopId, plan: 'Básico', ...data },
    }),
  );
const createToken = (label: string, usedAt: Date): Attempt =>
  attempt(label, (tx, fx) =>
    tx.accessToken.create({
      data: {
        userId: fx.clientId,
        type: 'INVITACION',
        tokenHash: 'b'.repeat(64),
        expiresAt: new Date(),
        usedAt,
      },
    }),
  );
const createDiagnosticPrice = (price: number): Attempt =>
  attempt(`precio ${price}`, (tx, fx) =>
    tx.diagnosticType.create({
      data: { workshopId: fx.workshopId, name: `Precio ${price}`, price },
    }),
  );
const createQuoteNumber = (number: number): Attempt =>
  attempt(`número ${number}`, (tx, fx) =>
    tx.quote.create({
      data: { workOrderId: fx.workOrderId, number, type: 'ADICIONAL' },
    }),
  );

const cases: CheckCase[] = [
  {
    constraint: 'ck_usuario_rol_taller',
    rule: 'rol TALLER exige taller y rol CLIENTE exige taller nulo',
    invalid: [
      createUser('TALLER sin taller', {
        email: 'sin-taller@prueba.example',
        name: 'X',
        role: 'TALLER',
      }),
      createUserInWorkshop(
        'CLIENTE con taller',
        'con-taller@prueba.example',
        'CLIENTE',
      ),
    ],
    valid: [
      createUserInWorkshop(
        'TALLER con taller',
        'otro-mecanico@prueba.example',
        'TALLER',
      ),
      createUser('CLIENTE sin taller', {
        email: 'otro-cliente@prueba.example',
        name: 'X',
        role: 'CLIENTE',
      }),
    ],
  },
  {
    constraint: 'ck_usuario_contrasena',
    rule: 'un usuario que no está INVITADO debe tener contraseña',
    invalid: [
      createUser('ACTIVO sin contraseña', {
        email: 'activo@prueba.example',
        name: 'X',
        role: 'CLIENTE',
        status: 'ACTIVO',
      }),
    ],
    valid: [
      createUser('INVITADO sin contraseña', {
        email: 'invitado@prueba.example',
        name: 'X',
        role: 'CLIENTE',
        status: 'INVITADO',
      }),
      createUser('ACTIVO con contraseña', {
        email: 'activo-con-hash@prueba.example',
        name: 'X',
        role: 'CLIENTE',
        status: 'ACTIVO',
        passwordHash: 'hash',
      }),
    ],
  },
  {
    constraint: 'ck_usuario_correo',
    rule: 'correo en minúsculas y con formato básico',
    invalid: [
      createEmail('Mayuscula@prueba.example'),
      createEmail('sin-arroba.example'),
      createEmail('sin-dominio@'),
    ],
    valid: [createEmail('minuscula@prueba.example')],
  },
  {
    constraint: 'ck_taller_rut',
    rule: 'RUT de 7 u 8 dígitos, guion y dígito verificador 0-9 o K',
    invalid: [
      setRut('12.345.678-9'),
      setRut('12345678-X'),
      setRut('123456-7'),
      setRut('123456789'),
    ],
    valid: [setRut('12345678-5'), setRut('9876543-K')],
  },
  {
    constraint: 'ck_vehiculo_patente',
    rule: 'patente chilena AAAA11 o AA1111, en mayúsculas y sin guion',
    invalid: [
      setPlate('HOLA'),
      setPlate('ab1234'),
      setPlate('AB-1234'),
      setPlate('ABC123'),
    ],
    valid: [setPlate('BCDF12'), setPlate('CD1234')],
  },
  {
    constraint: 'ck_vehiculo_anio',
    rule: 'año entre 1950 y 2100',
    invalid: [setYear(1949), setYear(2101)],
    valid: [setYear(1950), setYear(2100)],
  },
  {
    constraint: 'ck_orden_km',
    rule: 'kilometraje mayor o igual a 0',
    invalid: [setOrder('kilometraje -1', { mileage: -1 })],
    valid: [setOrder('kilometraje 0', { mileage: 0 })],
  },
  {
    constraint: 'ck_orden_valor_diag',
    rule: 'valor del diagnóstico mayor o igual a 0',
    invalid: [setOrder('valor del diagnóstico -1', { diagnosticValue: -1 })],
    valid: [setOrder('valor del diagnóstico 0', { diagnosticValue: 0 })],
  },
  {
    constraint: 'ck_orden_fechas',
    rule: 'la fecha de entrega no puede ser anterior a la de ingreso',
    invalid: [
      setOrder('entrega antes del ingreso', { deliveredAt: yesterday() }),
    ],
    valid: [
      setOrder('entrega después del ingreso', { deliveredAt: tomorrow() }),
    ],
  },
  {
    constraint: 'ck_item_valor',
    rule: 'valor del ítem mayor que 0',
    invalid: [
      setItem('valor 0', { value: 0 }),
      setItem('valor -5000', { value: -5000 }),
    ],
    valid: [setItem('valor 1', { value: 1 })],
  },
  {
    constraint: 'ck_item_decision',
    rule: 'PENDIENTE sin fecha de decisión; APROBADO o RECHAZADO con fecha',
    invalid: [
      setItem('APROBADO sin fecha', { decision: 'APROBADO' }),
      setItem('PENDIENTE con fecha', {
        decision: 'PENDIENTE',
        decidedAt: new Date(),
      }),
    ],
    valid: [
      setItem('APROBADO con fecha', {
        decision: 'APROBADO',
        decidedAt: new Date(),
      }),
    ],
  },
  {
    constraint: 'ck_item_motivo',
    rule: 'solo un ítem RECHAZADO puede tener motivo de rechazo',
    invalid: [
      setItem('APROBADO con motivo', {
        decision: 'APROBADO',
        decidedAt: new Date(),
        rejectionReason: 'Muy caro',
      }),
      setItem('PENDIENTE con motivo', { rejectionReason: 'Muy caro' }),
    ],
    valid: [
      setItem('RECHAZADO con motivo', {
        decision: 'RECHAZADO',
        decidedAt: new Date(),
        rejectionReason: 'Muy caro',
      }),
      setItem('RECHAZADO sin motivo', {
        decision: 'RECHAZADO',
        decidedAt: new Date(),
      }),
    ],
  },
  {
    constraint: 'ck_presupuesto_envio',
    rule: 'un presupuesto que no está en BORRADOR tiene fecha de envío',
    invalid: [setQuote('ENVIADO sin fecha de envío', { status: 'ENVIADO' })],
    valid: [
      setQuote('ENVIADO con fecha de envío', {
        status: 'ENVIADO',
        sentAt: new Date(),
      }),
    ],
  },
  {
    constraint: 'ck_presupuesto_anul',
    rule: 'estado ANULADO si y solo si hay fecha de anulación',
    invalid: [
      setQuote('ANULADO sin fecha de anulación', {
        status: 'ANULADO',
        sentAt: new Date(),
      }),
      setQuote('BORRADOR con fecha de anulación', { cancelledAt: new Date() }),
    ],
    valid: [
      setQuote('ANULADO con fecha de anulación', {
        status: 'ANULADO',
        sentAt: new Date(),
        cancelledAt: new Date(),
      }),
    ],
  },
  {
    constraint: 'ck_suscripcion_fechas',
    rule: 'la fecha de término no puede ser anterior a la de inicio',
    invalid: [
      createSubscription('término antes del inicio', {
        monthlyValue: 0,
        startDate: new Date('2027-02-01'),
        endDate: new Date('2027-01-01'),
      }),
    ],
    valid: [
      createSubscription('término después del inicio', {
        monthlyValue: 0,
        startDate: new Date('2027-01-01'),
        endDate: new Date('2027-02-01'),
      }),
    ],
  },
  {
    constraint: 'ck_suscripcion_valor',
    rule: 'valor mensual mayor o igual a 0',
    invalid: [
      createSubscription('valor mensual -1', {
        monthlyValue: -1,
        startDate: new Date('2027-01-01'),
      }),
    ],
    valid: [
      createSubscription('valor mensual 0', {
        monthlyValue: 0,
        startDate: new Date('2027-01-01'),
      }),
    ],
  },
  {
    constraint: 'ck_tipo_diagnostico_precio',
    rule: 'precio del diagnóstico mayor o igual a 0',
    invalid: [createDiagnosticPrice(-1)],
    valid: [createDiagnosticPrice(0)],
  },
  {
    constraint: 'ck_token_uso',
    rule: 'un enlace no se puede usar después de vencido',
    invalid: [createToken('usado después de vencer', tomorrow())],
    valid: [createToken('usado antes de vencer', yesterday())],
  },
  {
    constraint: 'ck_estado_posicion',
    rule: 'posición del estado entre 1 y 7',
    invalid: [
      attempt('posición 0', (tx) =>
        tx.orderStatus.create({
          data: { id: 90, name: 'Posición cero', position: 0 },
        }),
      ),
      attempt('posición 8', (tx) =>
        tx.orderStatus.create({
          data: { id: 91, name: 'Posición ocho', position: 8 },
        }),
      ),
    ],
    valid: [
      attempt('posición 1', (tx) =>
        tx.orderStatus.update({ where: { id: 1 }, data: { position: 1 } }),
      ),
    ],
  },
  {
    constraint: 'ck_presupuesto_numero',
    rule: 'número de presupuesto mayor o igual a 1',
    invalid: [createQuoteNumber(0)],
    valid: [createQuoteNumber(2)],
  },
];

describe('Reglas de validez en la base (spec 002, RF-02)', () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    prisma = createTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('RF-02: hay una prueba para cada una de las 20 reglas', () => {
    expect(new Set(cases.map((c) => c.constraint)).size).toBe(20);
  });

  describe.each(cases)('$constraint', ({ constraint, invalid, valid }) => {
    it.each(invalid)('RF-02: rechaza $label', async ({ run }) => {
      await inRolledBackTransaction(prisma, async (tx) => {
        const fx = await createWorkOrderFixture(tx);
        await expect(run(tx, fx)).rejects.toThrow(constraint);
      });
    });

    it.each(valid)('RF-02: acepta $label', async ({ run }) => {
      await inRolledBackTransaction(prisma, async (tx) => {
        const fx = await createWorkOrderFixture(tx);
        await expect(run(tx, fx)).resolves.toBeDefined();
      });
    });
  });
});
