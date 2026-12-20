export function readSeedPassword(env: NodeJS.ProcessEnv): string {
  const password = env.SEED_PASSWORD;
  if (!password) {
    throw new Error('SEED_PASSWORD es obligatoria para ejecutar el seed');
  }
  return password;
}
