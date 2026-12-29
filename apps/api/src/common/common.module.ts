import { Global, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CLOCK, SystemClock } from './clock';
import { ApiExceptionFilter } from './errors/api-exception.filter';

@Global()
@Module({
  providers: [
    { provide: CLOCK, useClass: SystemClock },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
  exports: [CLOCK],
})
export class CommonModule {}
