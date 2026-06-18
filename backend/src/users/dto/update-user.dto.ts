import { IsIn, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

import { ALLOWED_UNIVERSITY_NAMES } from '../../common/universities';

/**
 * Editable profile fields only. id, email, username and reliabilityScore are
 * deliberately absent: with `forbidNonWhitelisted` enabled globally, sending
 * any of them is rejected (400) rather than silently ignored.
 */
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  displayName?: string;

  // Send `null` to clear the avatar; a non-empty value must be a valid URL.
  @IsOptional()
  @IsUrl()
  @MaxLength(2048)
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsString()
  @IsIn(ALLOWED_UNIVERSITY_NAMES, {
    message: 'university must be one of the supported universities',
  })
  university?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  course?: string;
}
