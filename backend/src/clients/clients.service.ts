import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { generateAccessCode, hashAccessCode } from '../auth/access-code.js';
import { AccessTokenRepository } from '../auth/access-token.repository.js';
import { TokenType, UserRole, UserStatus } from '../generated/prisma/client.js';
import { NotificationService } from '../notifications/notification.service.js';
import {
  ClientsRepository,
  type Client,
  type EmailChange,
  type Invitation,
  type NewClient,
} from './clients.repository.js';

const INVITATION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 20;

export interface RegisteredClient {
  client: Client;
  linkedExisting: boolean;
  emailSent: boolean | null;
}

export interface UpdatedClient {
  client: Client;
  emailSent: boolean | null;
}

export interface ClientsPage {
  items: Client[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ClientChanges {
  name: string;
  phone?: string | null;
  email?: string;
}

@Injectable()
export class ClientsService {
  constructor(
    @Inject(ClientsRepository) private readonly repository: ClientsRepository,
    @Inject(AccessTokenRepository)
    private readonly accessTokens: AccessTokenRepository,
    @Inject(NotificationService)
    private readonly notifications: NotificationService,
  ) {}

  async register(
    workshopId: number,
    data: NewClient,
  ): Promise<RegisteredClient> {
    const account = await this.repository.findAccountByEmail(data.email);
    if (account) return this.linkExisting(workshopId, account);

    const { code, invitation } = createInvitation();
    const client = await this.repository.createInvited(
      workshopId,
      data,
      invitation,
    );
    return {
      client,
      linkedExisting: false,
      emailSent: await this.sendInvitation(client, code),
    };
  }

  async list(
    workshopId: number,
    search: string,
    page: number,
  ): Promise<ClientsPage> {
    const { items, total } = await this.repository.findPage(
      workshopId,
      search,
      page,
      PAGE_SIZE,
    );
    return { items, total, page, pageSize: PAGE_SIZE };
  }

  async getById(workshopId: number, id: number): Promise<Client> {
    const client = await this.repository.findById(workshopId, id);
    if (!client) throw new NotFoundException('El cliente no existe');
    return client;
  }

  async update(
    workshopId: number,
    id: number,
    { email, ...changes }: ClientChanges,
  ): Promise<UpdatedClient> {
    const current = await this.getById(workshopId, id);

    if (!email || email === current.email) {
      const client = await this.repository.update(
        workshopId,
        id,
        changes,
        null,
      );
      return { client, emailSent: null };
    }

    await this.checkEmailCanChange(current, email);
    const { code, invitation } = createInvitation();
    const emailChange: EmailChange = { email, invitation };
    const client = await this.repository.update(
      workshopId,
      id,
      changes,
      emailChange,
    );
    return { client, emailSent: await this.sendInvitation(client, code) };
  }

  async resendInvitation(
    workshopId: number,
    id: number,
  ): Promise<{ emailSent: boolean }> {
    const client = await this.getById(workshopId, id);
    if (client.status !== UserStatus.INVITADO) {
      throw new ConflictException('Este cliente ya activó su cuenta');
    }

    const { code, invitation } = createInvitation();
    await this.accessTokens.replace({
      ...invitation,
      userId: client.id,
      type: TokenType.INVITACION,
    });
    return { emailSent: await this.sendInvitation(client, code) };
  }

  private async linkExisting(
    workshopId: number,
    account: Client & { role: UserRole },
  ): Promise<RegisteredClient> {
    if (account.role !== UserRole.CLIENTE) {
      throw new ConflictException(
        'No se puede registrar este correo como cliente',
      );
    }
    if (await this.repository.isLinked(workshopId, account.id)) {
      throw new ConflictException(
        'Este cliente ya está registrado en tu taller',
      );
    }

    if (account.status !== UserStatus.INVITADO) {
      const client = await this.repository.link(workshopId, account.id, null);
      return { client, linkedExisting: true, emailSent: null };
    }

    const { code, invitation } = createInvitation();
    const client = await this.repository.link(
      workshopId,
      account.id,
      invitation,
    );
    return {
      client,
      linkedExisting: true,
      emailSent: await this.sendInvitation(client, code),
    };
  }

  private async checkEmailCanChange(
    client: Client,
    email: string,
  ): Promise<void> {
    if (client.status !== UserStatus.INVITADO) {
      throw new ConflictException(
        'No se puede cambiar el correo de un cliente que ya activó su cuenta',
      );
    }
    if (await this.repository.findAccountByEmail(email)) {
      throw new ConflictException('Ese correo ya está en uso');
    }
  }

  private sendInvitation(client: Client, code: string): Promise<boolean> {
    return this.notifications.sendInvitation(client.email, client.name, code);
  }
}

function createInvitation(): { code: string; invitation: Invitation } {
  const code = generateAccessCode();
  return {
    code,
    invitation: {
      tokenHash: hashAccessCode(code),
      expiresAt: new Date(Date.now() + INVITATION_DURATION_MS),
    },
  };
}
