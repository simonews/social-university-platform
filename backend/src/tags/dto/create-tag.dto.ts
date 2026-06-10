import { TagCategory } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTagDto {
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  name!: string;

  // Optional for now; becomes meaningful alongside richer tag curation.
  @IsOptional()
  @IsEnum(TagCategory)
  category?: TagCategory;
}
