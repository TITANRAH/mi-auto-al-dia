import { PrismaClient } from '../../src/generated/prisma/client.js';
import {
  createTestPrisma,
  createWorkOrderFixture,
  inRolledBackTransaction,
} from './db-test-helpers.js';

const expectedColumns: Record<string, string[]> = {
  region: ['id_region smallint', 'nombre varchar(60)'],
  comuna: ['id_comuna integer', 'id_region smallint', 'nombre varchar(60)'],
  taller: [
    'id_taller integer',
    'id_comuna integer',
    'nombre varchar(100)',
    'rut varchar(12)',
    'direccion varchar(150)',
    'telefono varchar(15)',
    'correo varchar(120)',
    'activo boolean',
    'fecha_creacion timestamptz',
  ],
  suscripcion: [
    'id_suscripcion integer',
    'id_taller integer',
    'plan varchar(30)',
    'valor_mensual integer',
    'fecha_inicio date',
    'fecha_termino date?',
    'estado estado_suscripcion',
  ],
  usuario: [
    'id_usuario integer',
    'id_taller integer?',
    'correo varchar(120)',
    'hash_contrasena varchar(100)?',
    'nombre varchar(100)',
    'telefono varchar(15)?',
    'rol rol_usuario',
    'estado estado_usuario',
    'fecha_creacion timestamptz',
  ],
  taller_cliente: [
    'id_taller integer',
    'id_cliente integer',
    'fecha_registro timestamptz',
  ],
  token_acceso: [
    'id_token integer',
    'id_usuario integer',
    'tipo tipo_token',
    'token_hash char(64)',
    'expira_en timestamptz',
    'usado_en timestamptz?',
  ],
  tipo_diagnostico: [
    'id_tipo_diagnostico integer',
    'id_taller integer',
    'nombre varchar(80)',
    'precio integer',
    'activo boolean',
  ],
  marca: ['id_marca integer', 'nombre varchar(40)'],
  modelo: ['id_modelo integer', 'id_marca integer', 'nombre varchar(60)'],
  vehiculo: [
    'id_vehiculo integer',
    'id_cliente integer',
    'id_modelo integer',
    'patente varchar(8)',
    'anio smallint',
    'color varchar(30)?',
  ],
  estado_orden: [
    'id_estado smallint',
    'nombre varchar(30)',
    'posicion smallint',
  ],
  orden_trabajo: [
    'id_orden integer',
    'id_taller integer',
    'id_vehiculo integer',
    'id_tipo_diagnostico integer',
    'id_estado_actual smallint',
    'kilometraje integer',
    'problema_informado text',
    'observaciones_recepcion text?',
    'valor_diagnostico integer',
    'fecha_ingreso timestamptz',
    'fecha_entrega timestamptz?',
  ],
  historial_estado: [
    'id_historial integer',
    'id_orden integer',
    'id_estado smallint',
    'id_usuario integer',
    'fecha_hora timestamptz',
    'comentario varchar(500)?',
  ],
  fotografia: [
    'id_foto integer',
    'id_orden integer',
    'id_historial integer?',
    'url varchar(500)',
    'clave_archivo varchar(100)',
    'descripcion varchar(200)?',
    'fecha_subida timestamptz',
  ],
  presupuesto: [
    'id_presupuesto integer',
    'id_orden integer',
    'numero smallint',
    'tipo tipo_presupuesto',
    'estado estado_presupuesto',
    'fecha_creacion timestamptz',
    'fecha_envio timestamptz?',
    'fecha_ultimo_aviso timestamptz?',
    'fecha_anulacion timestamptz?',
  ],
  item_presupuesto: [
    'id_item integer',
    'id_presupuesto integer',
    'descripcion varchar(200)',
    'tipo_item tipo_item',
    'valor integer',
    'decision decision_item',
    'fecha_decision timestamptz?',
    'motivo_rechazo varchar(300)?',
  ],
};

const expectedPrimaryKeys: string[] = [
  ...Object.entries(expectedColumns)
    .filter(([table]) => table !== 'taller_cliente')
    .map(([table, columns]) => `${table}(${columns[0].split(' ')[0]})`),
  'taller_cliente(id_taller,id_cliente)',
];

const expectedUniques = [
  'region(nombre)',
  'comuna(id_region,nombre)',
  'taller(rut)',
  'usuario(correo)',
  'token_acceso(token_hash)',
  'tipo_diagnostico(id_taller,nombre)',
  'marca(nombre)',
  'modelo(id_marca,nombre)',
  'vehiculo(patente)',
  'estado_orden(nombre)',
  'estado_orden(posicion)',
  'fotografia(clave_archivo)',
  'presupuesto(id_orden,numero)',
];

const expectedForeignKeys = [
  'comuna.id_region -> region RESTRICT',
  'taller.id_comuna -> comuna RESTRICT',
  'suscripcion.id_taller -> taller RESTRICT',
  'usuario.id_taller -> taller RESTRICT',
  'taller_cliente.id_taller -> taller RESTRICT',
  'taller_cliente.id_cliente -> usuario RESTRICT',
  'token_acceso.id_usuario -> usuario CASCADE',
  'tipo_diagnostico.id_taller -> taller RESTRICT',
  'modelo.id_marca -> marca RESTRICT',
  'vehiculo.id_cliente -> usuario RESTRICT',
  'vehiculo.id_modelo -> modelo RESTRICT',
  'orden_trabajo.id_taller -> taller RESTRICT',
  'orden_trabajo.id_vehiculo -> vehiculo RESTRICT',
  'orden_trabajo.id_tipo_diagnostico -> tipo_diagnostico RESTRICT',
  'orden_trabajo.id_estado_actual -> estado_orden RESTRICT',
  'historial_estado.id_orden -> orden_trabajo RESTRICT',
  'historial_estado.id_estado -> estado_orden RESTRICT',
  'historial_estado.id_usuario -> usuario RESTRICT',
  'fotografia.id_orden -> orden_trabajo RESTRICT',
  'fotografia.id_historial -> historial_estado SET NULL',
  'presupuesto.id_orden -> orden_trabajo RESTRICT',
  'item_presupuesto.id_presupuesto -> presupuesto CASCADE',
];

const expectedEnums: Record<string, string[]> = {
  rol_usuario: ['TALLER', 'CLIENTE'],
  estado_usuario: ['INVITADO', 'ACTIVO', 'INACTIVO'],
  tipo_token: ['INVITACION', 'RECUPERACION'],
  estado_suscripcion: ['ACTIVA', 'SUSPENDIDA', 'TERMINADA'],
  tipo_presupuesto: ['PRINCIPAL', 'ADICIONAL'],
  estado_presupuesto: ['BORRADOR', 'ENVIADO', 'RESPONDIDO', 'ANULADO'],
  tipo_item: ['REPUESTO', 'MANO_OBRA'],
  decision_item: ['PENDIENTE', 'APROBADO', 'RECHAZADO'],
};

const expectedDefaults: Record<string, string> = {
  'taller.activo': 'true',
  'taller.fecha_creacion': 'CURRENT_TIMESTAMP',
  'suscripcion.estado': "'ACTIVA'",
  'usuario.estado': "'INVITADO'",
  'usuario.fecha_creacion': 'CURRENT_TIMESTAMP',
  'taller_cliente.fecha_registro': 'CURRENT_TIMESTAMP',
  'tipo_diagnostico.activo': 'true',
  'orden_trabajo.fecha_ingreso': 'CURRENT_TIMESTAMP',
  'historial_estado.fecha_hora': 'CURRENT_TIMESTAMP',
  'fotografia.fecha_subida': 'CURRENT_TIMESTAMP',
  'presupuesto.estado': "'BORRADOR'",
  'presupuesto.fecha_creacion': 'CURRENT_TIMESTAMP',
  'item_presupuesto.decision': "'PENDIENTE'",
};

interface ColumnRow {
  table_name: string;
  column_name: string;
  is_nullable: string;
  data_type: string;
  udt_name: string;
  character_maximum_length: number | null;
  column_default: string | null;
}

interface IndexRow {
  table_name: string;
  is_unique: boolean;
  is_primary: boolean;
  columns: string[];
}

function formatType(row: ColumnRow): string {
  if (row.data_type === 'character varying')
    return `varchar(${row.character_maximum_length})`;
  if (row.data_type === 'character')
    return `char(${row.character_maximum_length})`;
  if (row.data_type === 'timestamp with time zone') return 'timestamptz';
  if (row.data_type === 'USER-DEFINED') return row.udt_name;
  return row.data_type;
}

describe('Estructura de la base de datos (spec 002)', () => {
  let prisma: PrismaClient;
  let columns: ColumnRow[];
  let indexes: IndexRow[];

  beforeAll(async () => {
    prisma = createTestPrisma();
    columns = await prisma.$queryRaw<ColumnRow[]>`
      SELECT table_name::text, column_name::text, is_nullable::text, data_type::text,
             udt_name::text, character_maximum_length::int, column_default::text
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'`;
    indexes = await prisma.$queryRaw<IndexRow[]>`
      SELECT t.relname::text AS table_name, ix.indisunique AS is_unique,
             ix.indisprimary AS is_primary,
             array_agg(a.attname::text ORDER BY k.ord) AS columns
      FROM pg_index ix
      JOIN pg_class t ON t.oid = ix.indrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      CROSS JOIN LATERAL unnest(ix.indkey) WITH ORDINALITY AS k(attnum, ord)
      JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
      WHERE n.nspname = 'public' AND t.relname <> '_prisma_migrations'
      GROUP BY t.relname, ix.indexrelid, ix.indisunique, ix.indisprimary`;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('RF-01: existen exactamente las 17 tablas del diccionario', async () => {
    const tables = await prisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name::text FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        AND table_name <> '_prisma_migrations'`;
    expect(tables.map((t) => t.table_name).sort()).toEqual(
      Object.keys(expectedColumns).sort(),
    );
  });

  it.each(Object.keys(expectedColumns))(
    'RF-01: la tabla %s tiene las columnas, tipos y obligatoriedad del diccionario',
    (table) => {
      const actual = columns
        .filter((c) => c.table_name === table)
        .map(
          (c) =>
            `${c.column_name} ${formatType(c)}${c.is_nullable === 'YES' ? '?' : ''}`,
        );
      expect(actual.sort()).toEqual([...expectedColumns[table]].sort());
    },
  );

  it('RF-01: cada tabla tiene la clave primaria del diccionario', () => {
    const actual = indexes
      .filter((i) => i.is_primary)
      .map((i) => `${i.table_name}(${i.columns.join(',')})`);
    expect(actual.sort()).toEqual([...expectedPrimaryKeys].sort());
  });

  it('RF-01: existen las claves únicas del diccionario y ninguna otra', () => {
    const actual = indexes
      .filter((i) => i.is_unique && !i.is_primary)
      .map((i) => `${i.table_name}(${i.columns.join(',')})`);
    expect(actual.sort()).toEqual([...expectedUniques].sort());
  });

  it('RF-01: cada clave foránea apunta a su tabla y tiene su regla al borrar', async () => {
    const rows = await prisma.$queryRaw<{ fk: string }[]>`
      SELECT tc.table_name || '.' || kcu.column_name || ' -> ' || ccu.table_name
             || ' ' || rc.delete_rule AS fk
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
      JOIN information_schema.referential_constraints rc
        ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.table_schema
      JOIN information_schema.constraint_column_usage ccu
        ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'`;
    expect(rows.map((r) => r.fk).sort()).toEqual(
      [...expectedForeignKeys].sort(),
    );
  });

  it('RF-01: toda clave foránea encabeza algún índice', () => {
    const leading = new Set(
      indexes.map((i) => `${i.table_name}.${i.columns[0]}`),
    );
    const fkColumns = expectedForeignKeys.map((fk) => fk.split(' ')[0]);
    expect(fkColumns.filter((column) => !leading.has(column))).toEqual([]);
  });

  it('RF-01: existen los índices compuestos del diccionario', () => {
    const actual = indexes.map(
      (i) => `${i.table_name}(${i.columns.join(',')})`,
    );
    expect(actual).toEqual(
      expect.arrayContaining([
        'orden_trabajo(id_taller,id_estado_actual)',
        'historial_estado(id_orden,fecha_hora)',
      ]),
    );
  });

  it('RF-01: los dominios cerrados tienen exactamente sus valores', async () => {
    const rows = await prisma.$queryRaw<{ name: string; labels: string[] }[]>`
      SELECT t.typname::text AS name, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
      FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid
      GROUP BY t.typname`;
    expect(Object.fromEntries(rows.map((r) => [r.name, r.labels]))).toEqual(
      expectedEnums,
    );
  });

  it.each(Object.entries(expectedDefaults))(
    'RF-01: %s tiene su valor por defecto',
    (key, expected) => {
      const [table, column] = key.split('.');
      const row = columns.find(
        (c) => c.table_name === table && c.column_name === column,
      );
      expect(row?.column_default ?? '').toContain(expected);
    },
  );

  it('RF-01: un dominio cerrado rechaza un valor que no es suyo', async () => {
    await expect(prisma.$queryRaw`SELECT 'ADMIN'::rol_usuario`).rejects.toThrow(
      /invalid input value for enum/,
    );
  });

  it('RF-01: rechaza un segundo usuario con el mismo correo', async () => {
    await inRolledBackTransaction(prisma, async (tx) => {
      await createWorkOrderFixture(tx);
      await expect(
        tx.user.create({
          data: {
            email: 'cliente@prueba.example',
            name: 'Otro cliente',
            role: 'CLIENTE',
          },
        }),
      ).rejects.toThrow();
    });
  });

  it('RF-01: rechaza borrar una región que tiene comunas (RESTRICT)', async () => {
    await inRolledBackTransaction(prisma, async (tx) => {
      const { regionId } = await createWorkOrderFixture(tx);
      await expect(
        tx.region.delete({ where: { id: regionId } }),
      ).rejects.toThrow();
    });
  });

  it('RF-01: al borrar un presupuesto se borran sus ítems (CASCADE)', async () => {
    await inRolledBackTransaction(prisma, async (tx) => {
      const { quoteId } = await createWorkOrderFixture(tx);
      await tx.quote.delete({ where: { id: quoteId } });
      expect(await tx.quoteItem.count({ where: { quoteId } })).toBe(0);
    });
  });

  it('RF-01: al borrar un usuario se borran sus enlaces de acceso (CASCADE)', async () => {
    await inRolledBackTransaction(prisma, async (tx) => {
      const user = await tx.user.create({
        data: {
          email: 'solo@prueba.example',
          name: 'Usuario sin datos',
          role: 'CLIENTE',
        },
      });
      await tx.accessToken.create({
        data: {
          userId: user.id,
          type: 'INVITACION',
          tokenHash: 'a'.repeat(64),
          expiresAt: new Date(Date.now() + 86_400_000),
        },
      });
      await tx.user.delete({ where: { id: user.id } });
      expect(await tx.accessToken.count({ where: { userId: user.id } })).toBe(
        0,
      );
    });
  });

  it('RF-01: al borrar un cambio de estado la foto queda sin cambio asociado (SET NULL)', async () => {
    await inRolledBackTransaction(prisma, async (tx) => {
      const { statusHistoryId, photoId } = await createWorkOrderFixture(tx);
      await tx.statusHistory.delete({ where: { id: statusHistoryId } });
      const photo = await tx.photo.findUniqueOrThrow({
        where: { id: photoId },
      });
      expect(photo.statusHistoryId).toBeNull();
    });
  });
});
