import { IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  emailOrUsername!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}
