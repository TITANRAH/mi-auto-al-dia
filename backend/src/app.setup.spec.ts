import { startupMessage } from './app.setup.js';

describe('startupMessage', () => {
  it('RF-08: indica el puerto y el entorno en que arrancó el servidor', () => {
    expect(startupMessage(3000, 'development')).toBe(
      'Servidor listo en el puerto 3000 (entorno development)',
    );
  });

  it('RF-08: refleja otro puerto y otro entorno', () => {
    expect(startupMessage(8080, 'production')).toBe(
      'Servidor listo en el puerto 8080 (entorno production)',
    );
  });
});
