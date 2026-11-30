import { Controller, Get, Headers, Query } from '@nestjs/common';
import {
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { LoginUseCase } from '../application/login.use-case';
import { LoginQueryDto } from './dto/login-query.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly loginUseCase: LoginUseCase) {}

  @Get('login')
  @ApiOperation({ summary: 'Inicia sesión con una cuenta de prueba' })
  @ApiHeader({
    name: 'X-Jwt-Secret',
    required: true,
    description: 'Secreto enviado por el cliente para firmar el JWT.',
  })
  @ApiQuery({ name: 'username', required: true, type: String })
  @ApiQuery({ name: 'password', required: true, type: String })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: { accessToken: { type: 'string' } },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Usuario o contraseña inválidos.' })
  login(
    @Query() query: LoginQueryDto,
    @Headers('x-jwt-secret') jwtSecret: string | undefined,
  ): Promise<{ accessToken: string }> {
    return this.loginUseCase.execute(
      query.username,
      query.password,
      jwtSecret,
    );
  }
}
