import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import {
  ApiOperation,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiParam,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../../auth/presentation/roles.decorator';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { RolesGuard } from '../../auth/presentation/roles.guard';
import { CategoriesReadService } from '../application/categories-read.service';

@ApiTags('categories')
@ApiSecurity('jwt-secret')
@ApiSecurity('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesReadService) {}

  @Get()
  @Roles(UserRole.admin, UserRole.manager)
  @ApiOperation({ summary: 'Lista categorías para admin y manager.' })
  @ApiOkResponse({ description: 'Listado de categorías.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar categorías.' })
  list() {
    return this.categories.list();
  }

  @Get(':categoryCode/subcategories')
  @Roles(UserRole.admin, UserRole.manager)
  @ApiOperation({ summary: 'Lista subcategorías para admin y manager.' })
  @ApiParam({ name: 'categoryCode', description: 'Código de categoría.' })
  @ApiOkResponse({ description: 'Subcategorías de la categoría indicada.' })
  @ApiUnauthorizedResponse({ description: 'Falta o no es válido el token.' })
  @ApiForbiddenResponse({ description: 'El rol no permite consultar categorías.' })
  listSubcategories(@Param('categoryCode') categoryCode: string) {
    return this.categories.listSubcategories(categoryCode);
  }
}
