import { formatPrice } from './diagnostic-type';
import { diagnosticTypeSchema, vehicleSchema } from './workshop-schemas';

const vehicle = {
  plate: 'kxtr-21',
  brandId: '1',
  modelId: '2',
  year: '2018',
  color: ' Rojo ',
};

function messages(result: { error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('vehicleSchema', () => {
  it('RF-02: corrige la patente y convierte los números', () => {
    expect(vehicleSchema.parse(vehicle)).toEqual({
      plate: 'KXTR21',
      brandId: 1,
      modelId: 2,
      year: 2018,
      color: 'Rojo',
    });
  });

  it('RF-01: el color es opcional', () => {
    expect(vehicleSchema.parse({ ...vehicle, color: ' ' }).color).toBeNull();
  });

  it('RF-01: vacío muestra un mensaje por campo', () => {
    const empty = { plate: '', brandId: '', modelId: '', year: '', color: '' };

    expect(messages(vehicleSchema.safeParse(empty))).toEqual([
      'Ingresa una patente válida, por ejemplo KXTR21 o BB1234',
      'Elige una marca',
      'Elige un modelo de la lista',
      `Ingresa un año entre 1950 y ${new Date().getFullYear() + 1}`,
    ]);
  });

  it.each(['HOLA', 'KXTR211', 'BBB123'])(
    'RF-02: rechaza la patente "%s"',
    (plate) => {
      expect(vehicleSchema.safeParse({ ...vehicle, plate }).success).toBe(
        false,
      );
    },
  );

  it('RF-05: acepta desde 1950 hasta el año siguiente', () => {
    const next = new Date().getFullYear() + 1;
    const accepts = (year: string) =>
      vehicleSchema.safeParse({ ...vehicle, year }).success;

    expect(['1950', String(next)].map(accepts)).toEqual([true, true]);
    expect(['1949', String(next + 1), '20x8', '2018.5'].map(accepts)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it('RF-01: el color tiene como máximo 30 caracteres', () => {
    expect(
      messages(vehicleSchema.safeParse({ ...vehicle, color: 'a'.repeat(31) })),
    ).toEqual(['El color debe tener como máximo 30 caracteres']);
  });
});

describe('diagnosticTypeSchema', () => {
  it.each([
    ['0', 0],
    ['20000', 20000],
    ['9999999', 9999999],
  ])('RF-08: acepta el precio "%s"', (price, expected) => {
    expect(diagnosticTypeSchema.parse({ name: ' Escáner ', price })).toEqual({
      name: 'Escáner',
      price: expected,
    });
  });

  it.each(['', '-1', '1.5', '10000000', '20.000', 'abc'])(
    'RF-08: rechaza el precio "%s"',
    (price) => {
      expect(
        messages(diagnosticTypeSchema.safeParse({ name: 'Escáner', price })),
      ).toEqual(['Ingresa un precio entre $0 y $9.999.999, sin decimales']);
    },
  );

  it.each(['', 'a'.repeat(81)])('RF-08: rechaza el nombre "%s"', (name) => {
    expect(
      messages(diagnosticTypeSchema.safeParse({ name, price: '1' })),
    ).toEqual(['Ingresa un nombre de 1 a 80 caracteres']);
  });
});

describe('formatPrice', () => {
  it.each([
    [0, '$0'],
    [5000, '$5.000'],
    [20000, '$20.000'],
  ])('RF-08: muestra %s como "%s"', (price, text) => {
    expect(formatPrice(price)).toBe(text);
  });
});
