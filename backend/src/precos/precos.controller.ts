import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { Papeis } from '../auth/decorators';
import type { TabelaPreco } from '../domain';
import { AtualizarPrecoDto, TipoParam } from './dto/preco.dto';
import { PrecosService } from './precos.service';

/** Consulta: qualquer usuário logado. Alteração: somente administrador. */
@Controller('precos')
export class PrecosController {
  constructor(private readonly precos: PrecosService) {}

  @Get()
  listar(): Promise<TabelaPreco[]> {
    return this.precos.listar();
  }

  /** PUT /api/precos/carro — substitui os valores do tipo. */
  @Papeis('administrador')
  @Put(':tipo')
  atualizar(
    @Param() { tipo }: TipoParam,
    @Body() dto: AtualizarPrecoDto,
  ): Promise<TabelaPreco> {
    return this.precos.atualizar(tipo, dto);
  }
}
