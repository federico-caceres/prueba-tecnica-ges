import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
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
  @ApiOkResponse({ description: 'Listado completo de productos.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar productos.' })
  list() {
    return this.products.list();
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
}
