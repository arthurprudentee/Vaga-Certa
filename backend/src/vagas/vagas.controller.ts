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
import type { ResumoVagas, Vaga } from '../domain';
import {
  AtualizarVagaDto,
  CriarVagaDto,
  FiltroVagasQuery,
} from './dto/vaga.dto';
import { VagasService } from './vagas.service';

/** Consulta: qualquer usuário logado. Alterações: somente administrador. */
@Controller('vagas')
export class VagasController {
  constructor(private readonly vagas: VagasService) {}

  /** GET /api/vagas?status=livre&tipo=carro */
  @Get()
  listar(@Query() filtro: FiltroVagasQuery): Promise<Vaga[]> {
    return this.vagas.listar(filtro);
  }

  /** GET /api/vagas/resumo — contagem por status (painel). */
  @Get('resumo')
  resumo(): Promise<ResumoVagas> {
    return this.vagas.resumo();
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string): Promise<Vaga> {
    return this.vagas.buscar(id);
  }

  @Papeis('administrador')
  @Post()
  criar(@Body() dto: CriarVagaDto): Promise<Vaga> {
    return this.vagas.criar(dto);
  }

  @Papeis('administrador')
  @Patch(':id')
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarVagaDto,
  ): Promise<Vaga> {
    return this.vagas.atualizar(id, dto);
  }

  @Papeis('administrador')
  @Delete(':id')
  @HttpCode(204)
  remover(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.vagas.remover(id);
  }
}
