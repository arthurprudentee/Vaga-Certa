import { Module } from '@nestjs/common';
import { CaixasModule } from '../caixas/caixas.module';
import { MensalistasController } from './mensalistas.controller';
import { MensalistasService } from './mensalistas.service';

@Module({
  imports: [CaixasModule],
  controllers: [MensalistasController],
  providers: [MensalistasService],
  exports: [MensalistasService],
})
export class MensalistasModule {}
