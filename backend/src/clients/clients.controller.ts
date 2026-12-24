import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentWorkshopId } from '../common/decorators/current-workshop-id.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { UserRole } from '../generated/prisma/client.js';
import type { Client } from './clients.repository.js';
import {
  ClientsService,
  type ClientsPage,
  type RegisteredClient,
  type UpdatedClient,
} from './clients.service.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { ListClientsDto } from './dto/list-clients.dto.js';
import { UpdateClientDto } from './dto/update-client.dto.js';

@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
export class ClientsController {
  constructor(
    @Inject(ClientsService) private readonly clientsService: ClientsService,
  ) {}

  @Get()
  list(
    @CurrentWorkshopId() workshopId: number,
    @Query() query: ListClientsDto,
  ): Promise<ClientsPage> {
    return this.clientsService.list(
      workshopId,
      query.search,
      Number(query.page),
    );
  }

  @Post()
  register(
    @CurrentWorkshopId() workshopId: number,
    @Body() body: CreateClientDto,
  ): Promise<RegisteredClient> {
    return this.clientsService.register(workshopId, body);
  }

  @Get(':id')
  getById(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<Client> {
    return this.clientsService.getById(workshopId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
    @Body() body: UpdateClientDto,
  ): Promise<UpdatedClient> {
    return this.clientsService.update(workshopId, id, body);
  }

  @Post(':id/invitation')
  @HttpCode(200)
  resendInvitation(
    @CurrentWorkshopId() workshopId: number,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<{ emailSent: boolean }> {
    return this.clientsService.resendInvitation(workshopId, id);
  }
}
