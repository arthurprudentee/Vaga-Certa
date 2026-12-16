import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { UsuarioAtual } from '../auth/decorators';
import type { Pagina, TurnoCaixa } from '../domain';
import { CaixasService } from './caixas.service';
import {
  AbrirCaixaDto,
  FecharCaixaDto,
  FiltroCaixasQuery,
} from './dto/caixa.dto';

/**
 * Turnos de caixa. Cada operador abre e fecha o próprio caixa;
 * o administrador vê e pode fechar o caixa de qualquer operador.
 */
@Controller('caixas')
export class CaixasController {
  constructor(private readonly caixas: CaixasService) {}

  /** GET /api/caixas/atual — caixa aberto do usuário logado ({ caixa: null } se não houver). */
  @Get('atual')
  async atual(
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<{ caixa: TurnoCaixa | null }> {
    return { caixa: await this.caixas.atual(usuario.id) };
  }

  /** POST /api/caixas/abrir — { fundoTroco } */
  @Post('abrir')
  abrir(
    @Body() dto: AbrirCaixaDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<TurnoCaixa> {
    return this.caixas.abrir(dto, usuario.id);
  }

  /** GET /api/caixas?situacao=fechado&usuarioId=...&de=...&ate=... */
  @Get()
  listar(
    @Query() query: FiltroCaixasQuery,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<Pagina<TurnoCaixa>> {
    return this.caixas.listar(query, usuario);
  }

  // Rotas com :id ficam depois das rotas fixas (senão "atual" seria lido como id).
  @Get(':id')
  buscar(
    @Param('id', ParseUUIDPipe) id: string,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<TurnoCaixa> {
    return this.caixas.buscar(id, usuario);
  }

  /** POST /api/caixas/:id/fechar — { dinheiroContado, observacoes? } */
  @Post(':id/fechar')
  @HttpCode(200)
  fechar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FecharCaixaDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<TurnoCaixa> {
    return this.caixas.fechar(id, dto, usuario);
  }
}
