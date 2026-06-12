import { ParticipationStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class MyParticipationsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ParticipationStatus)
  status?: ParticipationStatus;

  /**
   * true  -> only events starting now or later;
   * false -> only past events;
   * omitted -> no time filter.
   *
   * Read from the original payload (`obj`) rather than `value` because the
   * global pipe's implicit conversion would otherwise coerce the string "false"
   * to the boolean `true` before this transform runs.
   */
  @IsOptional()
  @Transform(({ obj }) => {
    const raw: unknown = (obj as Record<string, unknown>)?.upcoming;
    if (raw === undefined) {
      return undefined;
    }
    return raw === true || raw === 'true';
  })
  @IsBoolean()
  upcoming?: boolean;
}
