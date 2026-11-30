import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ProductsWriteService } from '../src/modules/products/application/products-write.service';
import { PrismaProductWriteRepository } from '../src/modules/products/infrastructure/prisma-product-write.repository';

describe('ProductsWriteService', () => {
  let service: ProductsWriteService;
  let repository: jest.Mocked<
    Pick<
      PrismaProductWriteRepository,
      | 'findByUpc'
      | 'findSubcategoryId'
      | 'create'
      | 'findById'
      | 'update'
      | 'isUniqueConstraintError'
    >
  >;

  const validInput = {
    upcCode: '012345678905',
    upcDescription: 'Producto de prueba',
    categoryCode: 'BEV',
    subCategoryCode: 'WATER',
    dateAdded: '2026-01-15T14:30:00Z',
    updatedDate: '2026-01-15T14:30:00Z',
  };

  beforeEach(() => {
    repository = {
      findByUpc: jest.fn(),
      findSubcategoryId: jest.fn().mockResolvedValue({ id: 'subcategory-id' }),
      create: jest.fn().mockResolvedValue({ id: 'product-id' }),
      findById: jest.fn(),
      update: jest.fn().mockResolvedValue({ id: 'product-id' }),
      isUniqueConstraintError: jest.fn().mockReturnValue(false),
    } as jest.Mocked<typeof repository>;
    service = new ProductsWriteService(
      repository as unknown as PrismaProductWriteRepository,
    );
  });

  it('crea un producto cuando el UPC aún no existe', async () => {
    repository.findByUpc.mockResolvedValue(null);

    await expect(service.create(validInput)).resolves.toEqual({
      id: 'product-id',
    });
    expect(repository.create).toHaveBeenCalled();
  });

  it('rechaza un UPC que ya pertenece a otro producto', async () => {
    repository.findByUpc.mockResolvedValue({ id: 'other-product' } as never);

    await expect(service.create(validInput)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rechaza en actualización un UPC que pertenece a otro producto', async () => {
    repository.findById.mockResolvedValue({
      id: 'current-product',
      upc: 111111111111n,
      upcProvisional: false,
    } as never);
    repository.findByUpc.mockResolvedValue({ id: 'other-product' } as never);

    await expect(
      service.update('current-product', validInput),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('permite conservar el UPC del producto que se está actualizando', async () => {
    repository.findById.mockResolvedValue({
      id: 'current-product',
      upc: 12345678905n,
      upcProvisional: false,
    } as never);

    await expect(
      service.update('current-product', validInput),
    ).resolves.toEqual({ id: 'product-id' });
    expect(repository.findByUpc).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalled();
  });

  it('informa cuando se actualiza un producto inexistente', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      service.update('missing-product', validInput),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
