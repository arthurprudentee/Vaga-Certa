import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { Papeis, UsuarioAtual } from '../auth/decorators';
import type {
  ContratoComMensalidades,
  ContratoMensalista,
  MensalistaDoVeiculo,
  Pagina,
} from '../domain';
import {
  AtualizarContratoDto,
  CriarContratoDto,
  FiltroMensalistasQuery,
  PagarMensalidadeDto,
} from './dto/mensalista.dto';
import { MensalistasService } from './mensalistas.service';

/**
 * Contratos de mensalistas. Admin e porteiro consultam e recebem mensalidades
 * (no próprio caixa); só o admin cria, edita e encerra contratos.
 */
@Controller('mensalistas')
export class MensalistasController {
  constructor(private readonly mensalistas: MensalistasService) {}

  /** GET /api/mensalistas?situacao=atrasado&busca=maria — sem situação: só os ativos. */
  @Get()
  listar(
    @Query() query: FiltroMensalistasQuery,
  ): Promise<Pagina<ContratoMensalista>> {
    return this.mensalistas.listar(query);
  }

  /** GET /api/mensalistas/veiculo/:veiculoId — contrato que cobre o veículo (para a entrada). */
  @Get('veiculo/:veiculoId')
  doVeiculo(
    @Param('veiculoId', ParseUUIDPipe) veiculoId: string,
  ): Promise<MensalistaDoVeiculo> {
    return this.mensalistas.doVeiculo(veiculoId);
  }

  /** GET /api/mensalistas/cliente/:clienteId — contratos do cliente, o ativo primeiro. */
  @Get('cliente/:clienteId')
  doCliente(
    @Param('clienteId', ParseUUIDPipe) clienteId: string,
  ): Promise<ContratoMensalista[]> {
    return this.mensalistas.doCliente(clienteId);
  }

  // Rotas com :id ficam depois das rotas fixas.
  /** GET /api/mensalistas/:id — contrato com o histórico de pagamentos. */
  @Get(':id')
  buscar(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ContratoComMensalidades> {
    return this.mensalistas.buscar(id);
  }

  /** POST /api/mensalistas — { clienteId, veiculoIds, valorMensal, inicio, carenciaDias?, observacoes? } */
  @Papeis('administrador')
  @Post()
  criar(@Body() dto: CriarContratoDto): Promise<ContratoMensalista> {
    return this.mensalistas.criar(dto);
  }

  @Papeis('administrador')
  @Patch(':id')
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarContratoDto,
  ): Promise<ContratoMensalista> {
    return this.mensalistas.atualizar(id, dto);
  }

  @Papeis('administrador')
  @Post(':id/encerrar')
  @HttpCode(200)
  encerrar(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ContratoMensalista> {
    return this.mensalistas.encerrar(id);
  }

  /** POST /api/mensalistas/:id/mensalidades — { meses, formaPagamento }; exige o caixa aberto. */
  @Post(':id/mensalidades')
  pagar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PagarMensalidadeDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ): Promise<ContratoComMensalidades> {
    return this.mensalistas.pagar(id, dto, usuario.id);
  }
}
