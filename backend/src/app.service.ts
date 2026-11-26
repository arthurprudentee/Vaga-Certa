import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

export interface StatusSaude {
  status: 'ok';
  banco: 'ok';
}

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async saude(): Promise<StatusSaude> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Banco de dados indisponível');
    }
    return { status: 'ok', banco: 'ok' };
  }
}
