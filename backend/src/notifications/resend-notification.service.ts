import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { NotificationService } from './notification.service.js';

@Injectable()
export class ResendNotificationService extends NotificationService {
  private readonly logger = new Logger(ResendNotificationService.name);

  constructor(
    @Inject(Resend) private readonly resend: Resend,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {
    super();
  }

  sendInvitation(to: string, name: string, code: string): Promise<boolean> {
    const link = this.buildLink('/activar-cuenta', code);

    return this.send(
      to,
      'Activa tu cuenta en MiAuto al Día',
      [
        `Hola ${name}:`,
        'Tu taller te registró en MiAuto al Día. Crea tu contraseña en este enlace:',
        link,
        'El enlace vence en 7 días y sirve una sola vez.',
      ].join('\n\n'),
    );
  }

  sendPasswordRecovery(
    to: string,
    name: string,
    code: string,
  ): Promise<boolean> {
    const link = this.buildLink('/nueva-contrasena', code);

    return this.send(
      to,
      'Crea una contraseña nueva en MiAuto al Día',
      [
        `Hola ${name}:`,
        'Recibimos una solicitud para cambiar tu contraseña. Crea una nueva en este enlace:',
        link,
        'El enlace vence en 1 hora y sirve una sola vez. Si no lo pediste, ignora este correo.',
      ].join('\n\n'),
    );
  }

  private buildLink(path: string, code: string): string {
    const url = new URL(path, this.config.getOrThrow<string>('FRONTEND_URL'));
    url.hash = code;
    return url.toString();
  }

  private async send(
    to: string,
    subject: string,
    text: string,
  ): Promise<boolean> {
    try {
      const { error } = await this.resend.emails.send({
        from: this.config.getOrThrow<string>('MAIL_FROM'),
        to,
        subject,
        text,
      });
      if (!error) return true;

      this.logFailure(error.name);
    } catch (failure) {
      this.logFailure(failure instanceof Error ? failure.name : 'desconocido');
    }
    return false;
  }

  private logFailure(reason: string): void {
    this.logger.warn(`No se pudo enviar un correo: ${reason}`);
  }
}
