import { Body, Controller, Get, Put } from '@nestjs/common';
import { Papeis } from '../auth/decorators';
import type { MapaEstacionamento } from '../domain';
import { SalvarMapaDto } from './dto/mapa.dto';
import { MapaService } from './mapa.service';

/** Mapa do estacionamento: consulta por qualquer usuário logado; edição só pelo administrador. */
@Controller('mapa')
export class MapaController {
  constructor(private readonly mapa: MapaService) {}

  /** GET /api/mapa */
  @Get()
  obter(): Promise<MapaEstacionamento> {
    return this.mapa.obter();
  }

  /** PUT /api/mapa — { linhas, colunas, celulas } substitui o mapa inteiro. */
  @Papeis('administrador')
  @Put()
  salvar(@Body() dto: SalvarMapaDto): Promise<MapaEstacionamento> {
    return this.mapa.salvar(dto);
  }
}
