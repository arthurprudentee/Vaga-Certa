import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Prisma } from '../generated/prisma/client';
import type { Usuario } from '../domain';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarUsuarioDto, CriarUsuarioDto } from './dto/usuario.dto';

// Campos devolvidos pela API — nunca inclui senhaHash.
const CAMPOS_PUBLICOS = {
  id: true,
  nome: true,
  email: true,
  papel: true,
  ativo: true,
  criadoEm: true,
} satisfies Prisma.UsuarioSelect;

type UsuarioDb = Prisma.UsuarioGetPayload<{ select: typeof CAMPOS_PUBLICOS }>;

function paraApi(u: UsuarioDb): Usuario {
  return { ...u, criadoEm: u.criadoEm.toISOString() };
}

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(): Promise<Usuario[]> {
    const usuarios = await this.prisma.usuario.findMany({
      select: CAMPOS_PUBLICOS,
      orderBy: { nome: 'asc' },
    });
    return usuarios.map(paraApi);
  }

  async buscar(id: string): Promise<Usuario> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: CAMPOS_PUBLICOS,
    });
    if (!usuario) throw new NotFoundException('Usuário não encontrado');
    return paraApi(usuario);
  }

  async criar(dto: CriarUsuarioDto): Promise<Usuario> {
    try {
      const usuario = await this.prisma.usuario.create({
        data: {
          nome: dto.nome,
          email: dto.email,
          senhaHash: await hash(dto.senha, 10),
          papel: dto.papel,
        },
        select: CAMPOS_PUBLICOS,
      });
      return paraApi(usuario);
    } catch (error) {
      throw this.traduzirErro(error);
    }
  }

  async atualizar(
    id: string,
    dto: AtualizarUsuarioDto,
    idUsuarioLogado: string,
  ): Promise<Usuario> {
    // Evita que o admin se tranque para fora do sistema.
    if (id === idUsuarioLogado) {
      if (dto.ativo === false) {
        throw new BadRequestException('Você não pode desativar a si mesmo');
      }
      if (dto.papel && dto.papel !== 'administrador') {
        throw new BadRequestException(
          'Você não pode remover seu próprio papel de administrador',
        );
      }
    }

    const data: Prisma.UsuarioUpdateInput = {};
    if (dto.nome !== undefined) data.nome = dto.nome;
    if (dto.papel !== undefined) data.papel = dto.papel;
    if (dto.ativo !== undefined) data.ativo = dto.ativo;
    if (dto.senha !== undefined) data.senhaHash = await hash(dto.senha, 10);

    try {
      const usuario = await this.prisma.usuario.update({
        where: { id },
        data,
        select: CAMPOS_PUBLICOS,
      });
      return paraApi(usuario);
    } catch (error) {
      throw this.traduzirErro(error);
    }
  }

  private traduzirErro(error: unknown): unknown {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return new ConflictException('Já existe um usuário com este email');
      }
      if (error.code === 'P2025') {
        return new NotFoundException('Usuário não encontrado');
      }
    }
    return error;
  }
}
