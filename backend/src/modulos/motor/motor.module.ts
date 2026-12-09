import { Global, Module } from '@nestjs/common';
import { MOTOR_RIESGO } from '../../compartido/dominio/tokens';
import { MotorRiesgoServicio } from './motor-riesgo.servicio';

/** Global: cualquier módulo pide `@Inject(MOTOR_RIESGO)` sin importarlo. */
@Global()
@Module({
  providers: [{ provide: MOTOR_RIESGO, useClass: MotorRiesgoServicio }],
  exports: [MOTOR_RIESGO],
})
export class MotorModule {}
