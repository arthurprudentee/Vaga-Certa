import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Papeis } from '../auth/decorators';
import type { Pagina, Veiculo, VeiculoDetalhado } from '../domain';
import {
  AtualizarVeiculoDto,
  CriarVeiculoDto,
  FiltroVeiculosQuery,
} from './dto/veiculo.dto';
import { VeiculosService } from './veiculos.service';

/** Admin e porteiro cadastram e editam; só o admin exclui. */
@Controller('veiculos')
export class VeiculosController {
  constructor(private readonly veiculos: VeiculosService) {}

  /** GET /api/veiculos?busca=ABC&clienteId=...&pagina=1 */
  @Get()
  listar(
    @Query() query: FiltroVeiculosQuery,
  ): Promise<Pagina<VeiculoDetalhado>> {
    return this.veiculos.listar(query);
  }

  /** GET /api/veiculos/placa/ABC1D23 — busca exata (aceita "abc-1d23"). */
  @Get('placa/:placa')
  buscarPorPlaca(@Param('placa') placa: string): Promise<VeiculoDetalhado> {
    return this.veiculos.buscarPorPlaca(placa);
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string): Promise<VeiculoDetalhado> {
    return this.veiculos.buscar(id);
  }

  @Post()
  criar(@Body() dto: CriarVeiculoDto): Promise<Veiculo> {
    return this.veiculos.criar(dto);
  }

  @Patch(':id')
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarVeiculoDto,
  ): Promise<Veiculo> {
    return this.veiculos.atualizar(id, dto);
  }

  @Papeis('administrador')
  @Delete(':id')
  @HttpCode(204)
  remover(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.veiculos.remover(id);
  }
}
