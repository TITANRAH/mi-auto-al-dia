import type { BrandsRepository } from './brands.repository.js';
import { BrandsService } from './brands.service.js';

describe('BrandsService', () => {
  it('RF-04: ordena las marcas y los modelos por nombre', async () => {
    const repository = {
      findAll: () =>
        Promise.resolve([
          { id: 1, name: 'Toyota', models: [] },
          {
            id: 2,
            name: 'BMW',
            models: [
              { id: 5, name: 'X5' },
              { id: 4, name: 'Serie 3' },
              { id: 3, name: 'Serie 1' },
            ],
          },
        ]),
    } as unknown as BrandsRepository;

    const brands = await new BrandsService(repository).list();

    expect(brands.map((brand) => brand.name)).toEqual(['BMW', 'Toyota']);
    expect(brands[0].models.map((model) => model.name)).toEqual([
      'Serie 1',
      'Serie 3',
      'X5',
    ]);
  });
});
