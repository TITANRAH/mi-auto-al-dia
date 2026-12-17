import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TEST_FRONTEND_URL, createTestApp } from './utils/create-test-app.js';

const ALLOW_ORIGIN = 'access-control-allow-origin';

describe('CORS (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('RF-10: una petición desde el frontend autorizado recibe permiso para ese origen', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', TEST_FRONTEND_URL);

    expect(response.status).toBe(200);
    expect(response.headers[ALLOW_ORIGIN]).toBe(TEST_FRONTEND_URL);
  });

  it('RF-10: una petición desde otro origen no recibe permiso', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'http://otro.com');

    expect(response.headers[ALLOW_ORIGIN]).toBeUndefined();
  });
});
