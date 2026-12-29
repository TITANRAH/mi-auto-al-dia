import { orderSchema, updateOrderSchema } from './order-schemas';

const MILEAGE_ERROR = 'Ingresa un kilometraje entre 0 y 999.999, sin decimales';
const PROBLEM_ERROR =
  'Ingresa el problema informado, con un máximo de 1.000 caracteres';
const NOTES_ERROR =
  'El estado de recepción debe tener como máximo 1.000 caracteres';

const order = {
  diagnosticTypeId: '4',
  mileage: ' 85000 ',
  reportedProblem: '  Ruido al frenar\nsolo en frío ',
  receptionNotes: ' Rayón en la puerta ',
};

function messages(result: { error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('orderSchema', () => {
  it('RF-01: convierte los números y conserva los saltos de línea', () => {
    expect(orderSchema.parse(order)).toEqual({
      diagnosticTypeId: 4,
      mileage: 85000,
      reportedProblem: 'Ruido al frenar\nsolo en frío',
      receptionNotes: 'Rayón en la puerta',
    });
  });

  it('RF-01: el estado de recepción es opcional', () => {
    const parsed = orderSchema.parse({ ...order, receptionNotes: '  ' });

    expect(parsed.receptionNotes).toBeNull();
  });

  it('RF-01, RF-02: vacío o con espacios muestra un mensaje por campo', () => {
    const empty = {
      diagnosticTypeId: '',
      mileage: '',
      reportedProblem: '   ',
      receptionNotes: '',
    };

    expect(messages(orderSchema.safeParse(empty)).sort()).toEqual(
      ['Elige un diagnóstico de la lista', MILEAGE_ERROR, PROBLEM_ERROR].sort(),
    );
  });

  it.each(['0', '999999'])('RF-02: acepta el kilometraje %s', (mileage) => {
    expect(orderSchema.parse({ ...order, mileage }).mileage).toBe(
      Number(mileage),
    );
  });

  it.each(['-1', '85.5', '85.000', '1000000', 'mil'])(
    'RF-02: rechaza el kilometraje %s',
    (mileage) => {
      expect(messages(orderSchema.safeParse({ ...order, mileage }))).toEqual([
        MILEAGE_ERROR,
      ]);
    },
  );

  it('RF-02: acepta textos de 1.000 caracteres y rechaza los de 1.001', () => {
    const withTexts = (length: number) => ({
      ...order,
      reportedProblem: 'a'.repeat(length),
      receptionNotes: 'a'.repeat(length),
    });

    expect(orderSchema.safeParse(withTexts(1000)).success).toBe(true);
    expect(messages(orderSchema.safeParse(withTexts(1001)))).toEqual([
      PROBLEM_ERROR,
      NOTES_ERROR,
    ]);
  });
});

describe('updateOrderSchema', () => {
  it('RF-07: no incluye el diagnóstico', () => {
    expect(updateOrderSchema.parse(order)).not.toHaveProperty(
      'diagnosticTypeId',
    );
  });
});
