import { Environment, validateEnv } from './env.validation.js';

const validConfig = {
  PORT: '3000',
  NODE_ENV: 'development',
  FRONTEND_URL: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://usuario:clave@localhost:5432/miauto',
};

describe('validateEnv', () => {
  it('RF-08: falla si falta NODE_ENV y nombra la variable', () => {
    const { NODE_ENV: _omitida, ...config } = validConfig;
    expect(() => validateEnv(config)).toThrow(/NODE_ENV/);
  });

  it('RF-08: falla si falta FRONTEND_URL y nombra la variable', () => {
    const { FRONTEND_URL: _omitida, ...config } = validConfig;
    expect(() => validateEnv(config)).toThrow(/FRONTEND_URL/);
  });

  it('RF-08: rechaza un entorno que no es development, test ni production', () => {
    expect(() => validateEnv({ ...validConfig, NODE_ENV: 'staging' })).toThrow(
      /NODE_ENV/,
    );
  });

  it('RF-08: rechaza un puerto menor que 1', () => {
    expect(() => validateEnv({ ...validConfig, PORT: '0' })).toThrow(/PORT/);
  });

  it('RF-08: rechaza un puerto mayor que 65535', () => {
    expect(() => validateEnv({ ...validConfig, PORT: '70000' })).toThrow(
      /PORT/,
    );
  });

  it('RF-08: usa el puerto 3000 si no se indica', () => {
    const { PORT: _omitida, ...config } = validConfig;
    expect(validateEnv(config).PORT).toBe(3000);
  });

  it('RF-08: convierte el puerto de texto a número', () => {
    expect(validateEnv({ ...validConfig, PORT: '4000' }).PORT).toBe(4000);
  });

  it('RF-08: con una configuración válida devuelve los valores tipados', () => {
    const env = validateEnv(validConfig);
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe(Environment.Development);
    expect(env.FRONTEND_URL).toBe('http://localhost:5173');
  });

  it('RF-08: el mensaje de error está en español', () => {
    expect(() => validateEnv({})).toThrow(/^Configuración inválida:/);
  });

  describe('DATABASE_URL (spec 002)', () => {
    it('RF-08: falla si falta DATABASE_URL y nombra la variable', () => {
      const { DATABASE_URL: _omitida, ...config } = validConfig;
      expect(() => validateEnv(config)).toThrow(/DATABASE_URL es obligatoria/);
    });

    it('RF-08: rechaza una DATABASE_URL que no es de PostgreSQL', () => {
      expect(() =>
        validateEnv({ ...validConfig, DATABASE_URL: 'http://localhost:5432' }),
      ).toThrow(/DATABASE_URL debe ser una dirección de PostgreSQL/);
    });

    it.each([
      'postgresql://usuario:clave@ep-ejemplo-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require',
      'postgres://usuario:clave@localhost:5432/miauto',
    ])('RF-08: acepta la DATABASE_URL %s', (url) => {
      expect(
        validateEnv({ ...validConfig, DATABASE_URL: url }).DATABASE_URL,
      ).toBe(url);
    });
  });
});
