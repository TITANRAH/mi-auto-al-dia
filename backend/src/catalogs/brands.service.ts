import { Inject, Injectable } from '@nestjs/common';
import { BrandsRepository, type BrandWithModels } from './brands.repository.js';

@Injectable()
export class BrandsService {
  constructor(
    @Inject(BrandsRepository) private readonly repository: BrandsRepository,
  ) {}

  async list(): Promise<BrandWithModels[]> {
    const brands = await this.repository.findAll();
    return sortByName(
      brands.map((brand) => ({ ...brand, models: sortByName(brand.models) })),
    );
  }
}

function sortByName<T extends { name: string }>(items: T[]): T[] {
  return items.toSorted((a, b) => a.name.localeCompare(b.name, 'es'));
}
