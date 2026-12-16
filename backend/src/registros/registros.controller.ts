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
import { Papeis, UsuarioAtual } from '../auth/decorators';
import type {
  Pagina,
  PreviaSaida,
  RegistroDetalhado,
  ResumoCaixa,
} from '../domain';
import {
  CaixaQuery,
  EntradaDto,
  FiltroRegistrosQuery,
  SaidaDto,
} from './dto/registro.dto';
import { RegistrosService } from './registros.service';

/** Entrada e saída: admin e porteiro. Cancelamento: somente admin. */
@Controller('registros')
export class RegistrosController {
  constructor(private readonly registros: RegistrosService) {}

  /** POST /api/registros/entrada — { placa, vagaId } */
  @Post('entrada')
  entrada(
    @Body() dto: EntradaDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<RegistroDetalhado> {
    return this.registros.entrada(dto, usuario.id);
  }

  /** GET /api/registros?status=em_aberto&placa=ABC&de=...&ate=... */
  @Get()
  listar(
    @Query() query: FiltroRegistrosQuery,
  ): Promise<Pagina<RegistroDetalhado>> {
    return this.registros.listar(query);
  }

  /** GET /api/registros/caixa?de=...&ate=... — recebido nas saídas do período. */
  @Get('caixa')
  caixa(@Query() query: CaixaQuery): Promise<ResumoCaixa> {
    return this.registros.caixa(query);
  }

  // Rotas com :id ficam depois das rotas fixas (senão "caixa" seria lido como id).
  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string): Promise<RegistroDetalhado> {
    return this.registros.buscar(id);
  }

  /** GET /api/registros/:id/valor — prévia do valor se sair agora. */
  @Get(':id/valor')
  previa(@Param('id', ParseUUIDPipe) id: string): Promise<PreviaSaida> {
    return this.registros.previa(id);
  }

  /**
   * POST /api/registros/:id/saida — { formaPagamento?, valorConfirmado? }
   * Calcula, finaliza e libera a vaga. Se houver cobrança, exige a forma de
   * pagamento e o caixa do operador aberto.
   */
  @Post(':id/saida')
  @HttpCode(200)
  saida(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaidaDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<RegistroDetalhado> {
    return this.registros.saida(id, dto, usuario.id);
  }

  /** POST /api/registros/:id/cancelar — entrada lançada por engano. */
  @Papeis('administrador')
  @Post(':id/cancelar')
  @HttpCode(200)
  cancelar(
    @Param('id', ParseUUIDPipe) id: string,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<RegistroDetalhado> {
    return this.registros.cancelar(id, usuario.id);
  }
}
