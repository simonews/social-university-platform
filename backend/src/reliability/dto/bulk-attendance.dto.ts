import { ArrayMaxSize, ArrayUnique, IsArray, IsOptional, IsUUID } from 'class-validator';

/**
 * Bulk attendance confirmation. Both arrays are optional, but the service
 * rejects the request when both are empty, and rejects any user that appears
 * more than once (within an array via @ArrayUnique, across arrays in the
 * service).
 */
export class BulkAttendanceDto {
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  attendedUserIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  noShowUserIds?: string[];
}
