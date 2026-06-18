import { EventStatus, EventVisibility, TagCategory } from '@prisma/client';
import { IsDateString, IsEnum, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { EVENT_SCOPE_VALUES, type EventScope } from '../../common/universities';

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

  /**
   * Feed scope. `my-university` restricts to the authenticated user's university
   * (falls back to all events when unauthenticated); `all` shows every
   * university. Omitted = existing behaviour (only the explicit `university`
   * filter applies).
   */
  @IsOptional()
  @IsIn(EVENT_SCOPE_VALUES)
  scope?: EventScope;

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
