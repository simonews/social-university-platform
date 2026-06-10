import { EventStatus, EventVisibility, TagCategory } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export enum EventSort {
  UPCOMING = 'upcoming',
  RECENT = 'recent',
  POPULAR = 'popular',
}

export class QueryEventsDto extends PaginationQueryDto {
  /** Free-text match against title, description and locationName. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  university?: string;

  /** Tag name or normalizedName. */
  @IsOptional()
  @IsString()
  @MaxLength(50)
  tag?: string;

  @IsOptional()
  @IsEnum(TagCategory)
  category?: TagCategory;

  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @IsOptional()
  @IsEnum(EventVisibility)
  visibility?: EventVisibility;

  @IsOptional()
  @IsUUID()
  creatorId?: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsEnum(EventSort)
  sort?: EventSort;
}
