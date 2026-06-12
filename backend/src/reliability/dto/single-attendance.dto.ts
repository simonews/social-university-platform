import { ParticipationStatus } from '@prisma/client';
import { IsIn } from 'class-validator';

/** Only the two terminal attendance outcomes are accepted. */
const MARKABLE_STATUSES: ParticipationStatus[] = [
  ParticipationStatus.ATTENDED,
  ParticipationStatus.NO_SHOW,
];

export class SingleAttendanceDto {
  @IsIn(MARKABLE_STATUSES)
  status!: ParticipationStatus;
}
