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
import { PaginacaoQuery } from '../common/paginacao';
import type { Cliente, ClienteDetalhado, Pagina } from '../domain';
import { ClientesService } from './clientes.service';
import { AtualizarClienteDto, CriarClienteDto } from './dto/cliente.dto';

/** Admin e porteiro cadastram e editam; só o admin exclui. */
@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientes: ClientesService) {}

  /** GET /api/clientes?busca=maria&pagina=1&porPagina=20 */
  @Get()
  listar(@Query() query: PaginacaoQuery): Promise<Pagina<Cliente>> {
    return this.clientes.listar(query);
  }

  /** GET /api/clientes/:id — inclui os veículos do cliente. */
  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string): Promise<ClienteDetalhado> {
    return this.clientes.buscar(id);
  }

  @Post()
  criar(@Body() dto: CriarClienteDto): Promise<Cliente> {
    return this.clientes.criar(dto);
  }

  @Patch(':id')
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarClienteDto,
  ): Promise<Cliente> {
    return this.clientes.atualizar(id, dto);
  }

  @Papeis('administrador')
  @Delete(':id')
  @HttpCode(204)
  remover(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.clientes.remover(id);
  }
}
