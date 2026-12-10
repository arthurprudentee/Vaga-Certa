import { Controller, Get, Query } from '@nestjs/common';
import { Papeis } from '../auth/decorators';
import type {
  RelatorioFinanceiro,
  RelatorioInformativo,
  RelatorioOperacional,
} from '../domain';
import { RelatorioQuery } from './dto/relatorio.dto';
import { RelatoriosService } from './relatorios.service';

/** Relatórios gerenciais — somente administradores. Todos pedem `?de=&ate=` (ISO, máx. 366 dias). */
@Papeis('administrador')
@Controller('relatorios')
export class RelatoriosController {
  constructor(private readonly relatorios: RelatoriosService) {}

  /** GET /api/relatorios/informativo — cadastros, vagas, usuários e clientes frequentes. */
  @Get('informativo')
  informativo(@Query() query: RelatorioQuery): Promise<RelatorioInformativo> {
    return this.relatorios.informativo(query);
  }

  /** GET /api/relatorios/operacional — movimento, permanência e ocupação. */
  @Get('operacional')
  operacional(@Query() query: RelatorioQuery): Promise<RelatorioOperacional> {
    return this.relatorios.operacional(query);
  }

  /** GET /api/relatorios/financeiro — receita, comparação e a receber. */
  @Get('financeiro')
  financeiro(@Query() query: RelatorioQuery): Promise<RelatorioFinanceiro> {
    return this.relatorios.financeiro(query);
  }
}
