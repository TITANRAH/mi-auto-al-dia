import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  type INestApplication,
} from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { IsInt, IsString, Min } from 'class-validator';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';

export const SECRET_ERROR_DETAIL = 'detalle-secreto-123';

class SampleDto {
  @IsString({ message: 'El nombre debe ser texto' })
  name!: string;

  @IsInt({ message: 'El kilometraje debe ser un número entero' })
  @Min(0, { message: 'El kilometraje no puede ser negativo' })
  mileage!: number;
}

@Controller('test-errors')
class TestErrorsController {
  @Get('not-found')
  notFound(): never {
    throw new NotFoundException('Orden no encontrada');
  }

  @Get('crash')
  crash(): never {
    throw new Error(SECRET_ERROR_DETAIL);
  }

  @Post('validate')
  validate(@Body() body: SampleDto): SampleDto {
    return body;
  }
}

export const TEST_FRONTEND_URL =
  process.env.FRONTEND_URL ?? 'http://localhost:5173';

export async function createTestApp(
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (
    builder,
  ) => builder,
): Promise<INestApplication> {
  const moduleRef = await customize(
    Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestErrorsController],
    }),
  ).compile();

  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app, TEST_FRONTEND_URL);
  await app.init();
  return app;
}
