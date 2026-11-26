import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/auth.types';
import { Papeis, UsuarioAtual } from '../auth/decorators';
import type { Usuario } from '../domain';
import { AtualizarUsuarioDto, CriarUsuarioDto } from './dto/usuario.dto';
import { UsuariosService } from './usuarios.service';

/** Gestão de usuários do sistema — somente administradores. */
@Papeis('administrador')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Get()
  listar(): Promise<Usuario[]> {
    return this.usuarios.listar();
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string): Promise<Usuario> {
    return this.usuarios.buscar(id);
  }

  @Post()
  criar(@Body() dto: CriarUsuarioDto): Promise<Usuario> {
    return this.usuarios.criar(dto);
  }

  /** Atualiza nome, papel, senha e/ou ativo (desativar = `{ "ativo": false }`). */
  @Patch(':id')
  atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarUsuarioDto,
    @UsuarioAtual() usuarioLogado: UsuarioAutenticado,
  ): Promise<Usuario> {
    return this.usuarios.atualizar(id, dto, usuarioLogado.id);
  }
}
