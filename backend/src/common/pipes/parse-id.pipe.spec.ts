import { ParseIdPipe } from './parse-id.pipe.js';

describe('ParseIdPipe', () => {
  const pipe = new ParseIdPipe();

  it('RF-11: convierte el texto de la ruta en número', () => {
    expect(pipe.transform('7')).toBe(7);
  });

  it.each(['abc', '0', '-1', '1.5', '7a', '', '99999999999'])(
    'RF-11: responde 400 con el id "%s"',
    (value) => {
      expect(() => pipe.transform(value)).toThrow(
        'El identificador no es válido',
      );
    },
  );
});
