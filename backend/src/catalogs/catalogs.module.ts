import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BrandsController } from './brands.controller.js';
import { BrandsRepository } from './brands.repository.js';
import { BrandsService } from './brands.service.js';
import { DiagnosticTypesController } from './diagnostic-types.controller.js';
import { DiagnosticTypesRepository } from './diagnostic-types.repository.js';
import { DiagnosticTypesService } from './diagnostic-types.service.js';

@Module({
  imports: [AuthModule],
  controllers: [BrandsController, DiagnosticTypesController],
  providers: [
    BrandsService,
    BrandsRepository,
    DiagnosticTypesService,
    DiagnosticTypesRepository,
  ],
  exports: [DiagnosticTypesService],
})
export class CatalogsModule {}
