import { TagCategory } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** A tag created on the fly while creating/updating an event. */
export class NewTagInputDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name!: string;

  @IsOptional()
  @IsEnum(TagCategory)
  category?: TagCategory;
}
