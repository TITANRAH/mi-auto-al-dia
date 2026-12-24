import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      NODE_ENV: 'test',
      FRONTEND_URL: 'http://localhost:5173',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_SECRET: 'secreto-ficticio-solo-para-pruebas-e2e',
      RESEND_API_KEY: 'clave-ficticia',
      MAIL_FROM: 'avisos@prueba.example',
    },
  },
});
