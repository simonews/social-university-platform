import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface SuccessResponse<T> {
  success: true;
  data: T;
}

/**
 * Wraps every successful controller result in a consistent envelope:
 *   { "success": true, "data": <result> }
 *
 * Errors bypass this interceptor and are shaped by AllExceptionsFilter, which
 * emits the mirror envelope ({ "success": false, ... }).
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, SuccessResponse<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<SuccessResponse<T>> {
    return next.handle().pipe(map((data) => ({ success: true, data })));
  }
}
