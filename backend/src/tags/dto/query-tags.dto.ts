import { TagCategory } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export enum TagSort {
  POPULAR = 'popular',
  RECENT = 'recent',
  ALPHABETICAL = 'alphabetical',
}

export class QueryTagsDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(TagCategory)
  category?: TagCategory;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  search?: string;

  @IsOptional()
  @IsEnum(TagSort)
  sort?: TagSort;
}
