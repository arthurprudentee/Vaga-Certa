import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CaixasModule } from './caixas/caixas.module';
import { ClientesModule } from './clientes/clientes.module';
import { MapaModule } from './mapa/mapa.module';
import { MensalistasModule } from './mensalistas/mensalistas.module';
import { validateEnv } from './config/env.validation';
import { PrimeiroAdminService } from './inicializacao/primeiro-admin.service';
import { PrecosModule } from './precos/precos.module';
import { PrismaModule } from './prisma/prisma.module';
import { RegistrosModule } from './registros/registros.module';
import { RelatoriosModule } from './relatorios/relatorios.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { VagasModule } from './vagas/vagas.module';
import { VeiculosModule } from './veiculos/veiculos.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    AuthModule,
    UsuariosModule,
    VagasModule,
    ClientesModule,
    VeiculosModule,
    PrecosModule,
    RegistrosModule,
    CaixasModule,
    MapaModule,
    MensalistasModule,
    RelatoriosModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrimeiroAdminService],
})
export class AppModule {}
