import { ProductsReadService } from '../src/modules/products/application/products-read.service';
import { PrismaCatalogReadRepository } from '../src/modules/products/infrastructure/prisma-catalog-read.repository';

describe('ProductsReadService', () => {
  const catalog = {
    isUpcAvailable: jest.fn(),
  };
  const service = new ProductsReadService(
    catalog as unknown as PrismaCatalogReadRepository,
  );

  beforeEach(() => jest.clearAllMocks());

  it('consulta disponibilidad por UPC sin recorrer el catálogo', async () => {
    catalog.isUpcAvailable.mockResolvedValue(true);

    await expect(service.isUpcAvailable('012345678905')).resolves.toBe(true);
    expect(catalog.isUpcAvailable).toHaveBeenCalledWith(12345678905n, undefined);
  });

  it('excluye el producto actual al comprobar un UPC durante edición', async () => {
    const productId = 'c34f4f6c-3a3b-4a37-a22b-3c64890cfd87';
    catalog.isUpcAvailable.mockResolvedValue(true);

    await expect(
      service.isUpcAvailable('012345678905', productId),
    ).resolves.toBe(true);
    expect(catalog.isUpcAvailable).toHaveBeenCalledWith(
      12345678905n,
      productId,
    );
  });

  it('informa que el UPC ya está ocupado por otro producto', async () => {
    catalog.isUpcAvailable.mockResolvedValue(false);

    await expect(service.isUpcAvailable('012345678905')).resolves.toBe(false);
  });
});
