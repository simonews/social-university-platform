import { IsUUID } from 'class-validator';

export class CancelEventDto {
  // TEMPORARY ownership check until auth exists.
  @IsUUID()
  creatorId!: string;
}
