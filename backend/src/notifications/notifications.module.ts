import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { NotificationService } from './notification.service.js';
import { ResendNotificationService } from './resend-notification.service.js';

@Module({
  providers: [
    {
      provide: Resend,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new Resend(config.getOrThrow<string>('RESEND_API_KEY')),
    },
    { provide: NotificationService, useClass: ResendNotificationService },
  ],
  exports: [NotificationService],
})
export class NotificationsModule {}
