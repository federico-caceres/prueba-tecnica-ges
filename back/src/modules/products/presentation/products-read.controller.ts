import {
  Controller,
  BadRequestException,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiQuery,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../auth/presentation/roles.decorator';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { RolesGuard } from '../../auth/presentation/roles.guard';
import { ProductsReadService } from '../application/products-read.service';

@ApiTags('products')
@ApiSecurity('jwt-secret')
@ApiSecurity('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('products')
export class ProductsReadController {
  constructor(private readonly products: ProductsReadService) {}

  @Get()
  @Roles(UserRole.admin, UserRole.manager)
  @ApiOperation({ summary: 'Lista productos para admin y manager.' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 5, maximum: 100 })
  @ApiOkResponse({ description: 'Página de productos y metadatos de paginación.' })
  @ApiBadRequestResponse({ description: 'Parámetros de paginación inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar productos.' })
  list(@Query('page') pageParam?: string, @Query('pageSize') pageSizeParam?: string) {
    const page = this.parsePositiveInteger(pageParam, 1, 'page');
    const pageSize = this.parsePositiveInteger(pageSizeParam, 5, 'pageSize');
    if (pageSize > 100) throw new BadRequestException('pageSize no puede ser mayor que 100.');
    return this.products.list(page, pageSize);
  }

  private parsePositiveInteger(value: string | undefined, fallback: number, field: string): number {
    if (value === undefined) return fallback;
    if (!/^\d+$/.test(value)) throw new BadRequestException(`${field} debe ser un entero positivo.`);
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) throw new BadRequestException(`${field} debe ser un entero positivo.`);
    return parsed;
  }

  @Get(':id')
  @Roles(UserRole.admin, UserRole.manager)
  @ApiOperation({ summary: 'Consulta el detalle para admin y manager.' })
  @ApiOkResponse({ description: 'Detalle del producto.' })
  @ApiNotFoundResponse({ description: 'No existe el producto solicitado.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar productos.' })
  getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.products.getById(id);
  }

  @Get('upc/availability')
  @Roles(UserRole.admin, UserRole.manager)
  @ApiOperation({ summary: 'Comprueba si un UPC está disponible.' })
  @ApiQuery({ name: 'upcCode', required: true, type: String, example: '012345678905' })
  @ApiQuery({ name: 'excludeProductId', required: false, type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Indica si el UPC está disponible.' })
  @ApiBadRequestResponse({ description: 'El UPC o el identificador de exclusión no son válidos.' })
  checkUpcAvailability(
    @Query('upcCode') upcCode?: string,
    @Query('excludeProductId') excludeProductId?: string,
  ) {
    if (!upcCode || !/^\d{12}$/.test(upcCode)) {
      throw new BadRequestException('upcCode debe contener exactamente 12 dígitos.');
    }
    if (excludeProductId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(excludeProductId)) {
      throw new BadRequestException('excludeProductId debe ser un UUID válido.');
    }
    return this.products.isUpcAvailable(upcCode, excludeProductId).then((available) => ({ available }));
  }
}
