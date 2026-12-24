export abstract class NotificationService {
  abstract sendInvitation(
    to: string,
    name: string,
    code: string,
  ): Promise<boolean>;

  abstract sendPasswordRecovery(
    to: string,
    name: string,
    code: string,
  ): Promise<boolean>;
}
