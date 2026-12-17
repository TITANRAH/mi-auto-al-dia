import { Logger, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { SECRET_ERROR_DETAIL, createTestApp } from './utils/create-test-app.js';

const ERROR_FIELDS = ['error', 'message', 'path', 'statusCode', 'timestamp'];

function expectErrorShape(body: unknown, statusCode: number): void {
  expect(Object.keys(body as object).sort()).toEqual(ERROR_FIELDS);
  expect(body).toMatchObject({ statusCode });
}

describe('Manejo de errores (e2e)', () => {
  let app: INestApplication;
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('RF-02: dos campos inválidos responden 400 con la lista de mensajes en español', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/test-errors/validate')
      .send({ mileage: -5 });

    expect(response.status).toBe(400);
    expectErrorShape(response.body, 400);
    expect(response.body.message).toEqual([
      'El nombre debe ser texto',
      'El kilometraje no puede ser negativo',
    ]);
  });

  it('RF-02: un campo no declarado en el DTO responde 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/test-errors/validate')
      .send({ name: 'Auto', mileage: 1000, color: 'rojo' });

    expect(response.status).toBe(400);
    expectErrorShape(response.body, 400);
    expect(response.body.message).toEqual([
      'El campo "color" no está permitido',
    ]);
  });

  it('RF-02: "85000" se acepta convertido al número 85000', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/test-errors/validate')
      .send({ name: 'Auto', mileage: '85000' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ name: 'Auto', mileage: 85000 });
  });

  it('RF-01 / RF-02: un JSON mal formado responde 400 con un mensaje en español', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/test-errors/validate')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(response.status).toBe(400);
    expectErrorShape(response.body, 400);
    expect(response.body.message).toBe(
      'El cuerpo de la petición no es un JSON válido',
    );
    expect(response.text).not.toContain('JSON at position');
  });

  it('RF-03: un error controlado responde 404 con su mensaje', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/test-errors/not-found',
    );

    expect(response.status).toBe(404);
    expectErrorShape(response.body, 404);
    expect(response.body).toMatchObject({
      message: 'Orden no encontrada',
      path: '/api/test-errors/not-found',
    });
  });

  it('RF-03: una ruta inexistente bajo /api responde 404 "Recurso no encontrado"', async () => {
    const response = await request(app.getHttpServer()).get('/api/no-existe');

    expect(response.status).toBe(404);
    expectErrorShape(response.body, 404);
    expect(response.body.message).toBe('Recurso no encontrado');
  });

  it('RF-04: un error inesperado responde 500 genérico sin el detalle ni el stack', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/test-errors/crash',
    );

    expect(response.status).toBe(500);
    expectErrorShape(response.body, 500);
    expect(response.body.message).toBe('Error interno del servidor');
    expect(response.text).not.toContain(SECRET_ERROR_DETAIL);
    expect(response.text).not.toContain('.ts:');
  });

  it('RF-05: un 4xx se registra con warn y el controlador que lo atendió', async () => {
    await request(app.getHttpServer()).get('/api/test-errors/not-found');

    expect(error).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'GET /api/test-errors/not-found 404 [TestErrorsController.notFound]',
      ),
    );
  });

  it('RF-05 / RF-06: un 5xx se registra con error, el detalle real y su stack', async () => {
    await request(app.getHttpServer()).get('/api/test-errors/crash');

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        `[TestErrorsController.crash] usuario=- taller=- ${SECRET_ERROR_DETAIL}`,
      ),
      expect.stringContaining('Error: ' + SECRET_ERROR_DETAIL),
    );
  });
});
