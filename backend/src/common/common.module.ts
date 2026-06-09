import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { AllExceptionsFilter } from './filters/all-exceptions.filter';

/**
 * Cross-cutting infrastructure shared by every feature module.
 * Registers the global exception filter via DI (so it can inject providers).
 */
@Module({
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class CommonModule {}
