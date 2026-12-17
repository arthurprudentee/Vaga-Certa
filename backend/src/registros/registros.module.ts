import { Module } from '@nestjs/common';
import { CaixasModule } from '../caixas/caixas.module';
import { MensalistasModule } from '../mensalistas/mensalistas.module';
import { PrecosModule } from '../precos/precos.module';
import { RegistrosController } from './registros.controller';
import { RegistrosService } from './registros.service';

@Module({
  imports: [PrecosModule, CaixasModule, MensalistasModule],
  controllers: [RegistrosController],
  providers: [RegistrosService],
})
export class RegistrosModule {}
