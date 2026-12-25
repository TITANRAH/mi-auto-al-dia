import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { UserRole } from '../generated/prisma/client.js';
import type { BrandWithModels } from './brands.repository.js';
import { BrandsService } from './brands.service.js';

@Controller('brands')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TALLER)
export class BrandsController {
  constructor(
    @Inject(BrandsService) private readonly brandsService: BrandsService,
  ) {}

  @Get()
  list(): Promise<BrandWithModels[]> {
    return this.brandsService.list();
  }
}
