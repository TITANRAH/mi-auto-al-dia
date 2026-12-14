import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './utils/create-test-app.js';

const ERROR_FIELDS = ['error', 'message', 'path', 'statusCode', 'timestamp'];

describe('Salud y prefijo /api (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('RF-11: GET /api/health responde 200 con { status: "ok" }', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it.each(['/health', '/api', '/'])(
    'RF-09 / RF-11: GET %s responde 404 con el formato único de error',
    async (path) => {
      const response = await request(app.getHttpServer()).get(path);

      expect(response.status).toBe(404);
      expect(Object.keys(response.body as object).sort()).toEqual(ERROR_FIELDS);
      expect(response.body).toMatchObject({
        statusCode: 404,
        message: 'Recurso no encontrado',
        path,
      });
    },
  );
});
