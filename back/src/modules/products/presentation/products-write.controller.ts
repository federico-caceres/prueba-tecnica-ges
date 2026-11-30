import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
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
import { ProductsWriteService } from '../application/products-write.service';
import { ProductWriteDto } from './dto/product-write.dto';

@ApiTags('products')
@ApiSecurity('jwt-secret')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('products')
export class ProductsWriteController {
  constructor(private readonly products: ProductsWriteService) {}

  @Post()
  @Roles(UserRole.admin)
  @ApiBody({ type: ProductWriteDto })
  @ApiCreatedResponse({ description: 'Producto creado.' })
  @ApiConflictResponse({ description: 'El UPC ya existe.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'Solo admin puede crear productos.' })
  create(@Body() input: ProductWriteDto) {
    return this.products.create(input);
  }

  @Put(':id')
  @Roles(UserRole.admin)
  @ApiBody({ type: ProductWriteDto })
  @ApiOkResponse({ description: 'Producto actualizado.' })
  @ApiConflictResponse({ description: 'El UPC ya existe.' })
  @ApiNotFoundResponse({ description: 'No existe el producto solicitado.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'Solo admin puede editar productos.' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() input: ProductWriteDto,
  ) {
    return this.products.update(id, input);
  }

  @Patch(':id')
  @Roles(UserRole.admin)
  @ApiBody({ type: ProductWriteDto })
  @ApiOkResponse({ description: 'Producto actualizado.' })
  @ApiConflictResponse({ description: 'El UPC ya existe.' })
  @ApiNotFoundResponse({ description: 'No existe el producto solicitado.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'Solo admin puede editar productos.' })
  updatePartial(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() input: ProductWriteDto,
  ) {
    return this.products.update(id, input);
  }

  @Get(':id/delete')
  @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token'],
      properties: { token: { type: 'string', description: 'Token de sesión.' } },
    },
  })
  @ApiOkResponse({ description: 'Producto eliminado.' })
  @ApiNotFoundResponse({ description: 'No existe el producto solicitado.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'Solo admin puede eliminar productos.' })
  removeLegacy(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.products.delete(id);
  }

  @Delete(':id')
  @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token'],
      properties: { token: { type: 'string', description: 'Token de sesión.' } },
    },
  })
  @ApiOkResponse({ description: 'Producto eliminado.' })
  @ApiNotFoundResponse({ description: 'No existe el producto solicitado.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'Solo admin puede eliminar productos.' })
  remove(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.products.delete(id);
  }
}
