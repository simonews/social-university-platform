import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class ReplaceInterestsDto {
  /** Full replacement set of tag IDs. An empty array clears all interests. */
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  tagIds!: string[];
}
