import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ProductWriteDto } from '../src/modules/products/presentation/dto/product-write.dto';

const validProduct = {
  token: 'valid-token',
  upcCode: '012345678905',
  upcDescription: 'Producto de prueba',
  categoryCode: 'BEV',
  subCategoryCode: 'WATER',
  dateAdded: '2026-01-15T14:30:00Z',
  updatedDate: '2026-01-15T14:30:00Z',
};

describe('ProductWriteDto', () => {
  it.each(['upcCode', 'categoryCode', 'subCategoryCode'] as const)(
    'rechaza cuando falta %s',
    async (field) => {
      const input = { ...validProduct };
      delete input[field];

      const errors = await validate(plainToInstance(ProductWriteDto, input));

      expect(errors.map(({ property }) => property)).toContain(field);
    },
  );

  it('acepta los campos obligatorios válidos', async () => {
    const errors = await validate(
      plainToInstance(ProductWriteDto, validProduct),
    );

    expect(errors).toHaveLength(0);
  });

  it('acepta descripciones de hasta 500 caracteres', async () => {
    const errors = await validate(
      plainToInstance(ProductWriteDto, {
        ...validProduct,
        upcDescription: 'x'.repeat(500),
      }),
    );

    expect(errors).toHaveLength(0);
  });

  it('rechaza descripciones que superan 500 caracteres', async () => {
    const errors = await validate(
      plainToInstance(ProductWriteDto, {
        ...validProduct,
        upcDescription: 'x'.repeat(501),
      }),
    );

    expect(errors.map(({ property }) => property)).toContain('upcDescription');
  });
});
