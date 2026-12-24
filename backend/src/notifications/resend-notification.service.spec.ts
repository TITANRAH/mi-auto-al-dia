import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Resend } from 'resend';
import { ResendNotificationService } from './resend-notification.service.js';

const EMAIL = 'ana@prueba.example';
const CODE = 'codigo-de-prueba';

function createService() {
  const send = vi.fn().mockResolvedValue({ data: { id: '1' }, error: null });
  const resend = { emails: { send } } as unknown as Resend;
  const config = new ConfigService({
    FRONTEND_URL: 'http://localhost:5173',
    MAIL_FROM: 'avisos@prueba.example',
  });
  return { send, service: new ResendNotificationService(resend, config) };
}

describe('ResendNotificationService', () => {
  const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

  beforeEach(() => warn.mockClear());
  afterAll(() => warn.mockRestore());

  it('RF-10: la invitación lleva el enlace con el código después de #', async () => {
    const { send, service } = createService();

    const sent = await service.sendInvitation(EMAIL, 'Ana', CODE);

    expect(sent).toBe(true);
    expect(send).toHaveBeenCalledWith({
      from: 'avisos@prueba.example',
      to: EMAIL,
      subject: 'Activa tu cuenta en MiAuto al Día',
      text: expect.stringContaining(
        `http://localhost:5173/activar-cuenta#${CODE}`,
      ),
    });
  });

  it('RF-05: la recuperación lleva a la página de contraseña nueva', async () => {
    const { send, service } = createService();

    const sent = await service.sendPasswordRecovery(EMAIL, 'Ana', CODE);

    expect(sent).toBe(true);
    expect(send).toHaveBeenCalledWith({
      from: 'avisos@prueba.example',
      to: EMAIL,
      subject: 'Crea una contraseña nueva en MiAuto al Día',
      text: expect.stringContaining(
        `http://localhost:5173/nueva-contrasena#${CODE}`,
      ),
    });
  });

  it('RF-10: devuelve false si Resend rechaza el correo', async () => {
    const { send, service } = createService();
    send.mockResolvedValue({
      data: null,
      error: { name: 'validation_error', message: `No se envía a ${EMAIL}` },
    });

    expect(await service.sendInvitation(EMAIL, 'Ana', CODE)).toBe(false);
  });

  it('RF-10: devuelve false si no hay conexión con Resend', async () => {
    const { send, service } = createService();
    send.mockRejectedValue(new Error(`Falló el envío a ${EMAIL}`));

    expect(await service.sendInvitation(EMAIL, 'Ana', CODE)).toBe(false);
  });

  it('RF-05, RF-10: registra la falla sin el correo ni el código', async () => {
    const { send, service } = createService();
    send.mockResolvedValue({
      data: null,
      error: { name: 'validation_error', message: `No se envía a ${EMAIL}` },
    });

    await service.sendInvitation(EMAIL, 'Ana', CODE);

    expect(warn).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain('validation_error');
    expect(logged).not.toContain(EMAIL);
    expect(logged).not.toContain(CODE);
  });
});
