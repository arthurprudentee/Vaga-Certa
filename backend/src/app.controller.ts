import { Controller, Get } from '@nestjs/common';
import { AppService, StatusSaude } from './app.service';
import { Publica } from './auth/decorators';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /** GET /api/health — verifica se a API e o banco estão no ar. */
  @Publica()
  @Get('health')
  saude(): Promise<StatusSaude> {
    return this.appService.saude();
  }
}
