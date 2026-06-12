import { ParticipationStatus } from '@prisma/client';
import { IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

/** Statuses a caller may filter the participants list by (CANCELLED is excluded). */
const PARTICIPANT_STATUS_FILTERS: ParticipationStatus[] = [
  ParticipationStatus.JOINED,
  ParticipationStatus.WAITLISTED,
  ParticipationStatus.ATTENDED,
  ParticipationStatus.NO_SHOW,
];

export class ParticipantsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(PARTICIPANT_STATUS_FILTERS)
  status?: ParticipationStatus;
}
