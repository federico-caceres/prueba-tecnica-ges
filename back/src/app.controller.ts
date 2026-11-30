import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOkResponse({ description: 'La API y la base de datos están saludables.' })
  @ApiServiceUnavailableResponse({
    description: 'La API no puede confirmar la conexión con la base de datos.',
  })
  async getHealth(@Res({ passthrough: true }) response: Response) {
    const health = await this.appService.getHealth();
    if (health.status === 'unhealthy') {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return health;
  }
}
