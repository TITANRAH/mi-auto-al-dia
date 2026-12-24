import { compare, hashSync } from 'bcryptjs';
import { UserRole } from '../generated/prisma/client.js';
import type { AuthRepository, SessionUser } from './auth.repository.js';
import { ProfileService } from './profile.service.js';

const CURRENT_PASSWORD = 'clave-actual-1';

const profile: SessionUser = {
  id: 7,
  name: 'Ana Díaz',
  email: 'ana@prueba.example',
  phone: '+56912345678',
  role: UserRole.CLIENTE,
};

function createService() {
  const updateProfile = vi.fn().mockResolvedValue(profile);
  const findPasswordHash = vi
    .fn()
    .mockResolvedValue(hashSync(CURRENT_PASSWORD, 4));
  const updatePassword = vi.fn().mockResolvedValue(undefined);
  const repository = {
    updateProfile,
    findPasswordHash,
    updatePassword,
  } as unknown as AuthRepository;

  return {
    updateProfile,
    findPasswordHash,
    updatePassword,
    service: new ProfileService(repository),
  };
}

describe('ProfileService', () => {
  it('RF-08: actualiza la cuenta de la sesión y devuelve los datos nuevos', async () => {
    const { updateProfile, service } = createService();
    const changes = { name: 'Ana Díaz', phone: '+56912345678' };

    await expect(service.updateProfile(7, changes)).resolves.toEqual(profile);

    expect(updateProfile).toHaveBeenCalledWith(7, changes);
  });

  it('RF-09, RF-07: con la contraseña actual correcta guarda la nueva cifrada', async () => {
    const { findPasswordHash, updatePassword, service } = createService();

    await service.changePassword(7, CURRENT_PASSWORD, 'clave-nueva-2');

    expect(findPasswordHash).toHaveBeenCalledWith(7);
    const [userId, passwordHash] = updatePassword.mock.calls[0] as [
      number,
      string,
    ];
    expect(userId).toBe(7);
    await expect(compare('clave-nueva-2', passwordHash)).resolves.toBe(true);
  });

  it('RF-09: con la contraseña actual incorrecta responde 400 y no cambia nada', async () => {
    const { updatePassword, service } = createService();

    await expect(
      service.changePassword(7, 'otra-clave-9', 'clave-nueva-2'),
    ).rejects.toMatchObject({
      status: 400,
      message: 'La contraseña actual no es correcta',
    });
    expect(updatePassword).not.toHaveBeenCalled();
  });
});
