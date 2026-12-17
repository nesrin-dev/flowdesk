import {
  Equals,
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';
import { StrongPassword } from '../../../common/validators/strong-password.decorator.js';
import { NormalizeEmail, Trim } from '../../../common/validators/transforms.js';

export class RegisterDto {
  @Trim()
  @IsString()
  @MinLength(2, { message: 'Enter your name using at least two characters' })
  @MaxLength(100)
  fullName: string;

  @NormalizeEmail()
  @IsEmail({}, { message: 'Enter a valid work email address' })
  @MaxLength(254)
  email: string;

  @StrongPassword()
  password: string;

  @IsBoolean()
  @Equals(true, { message: 'You must accept the terms to create an account' })
  acceptedTerms: boolean;
}

export class LoginDto {
  @NormalizeEmail()
  @IsEmail({}, { message: 'Enter a valid work email address' })
  @MaxLength(254)
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Enter your password' })
  @MaxLength(128)
  password: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class EmailDto {
  @NormalizeEmail()
  @IsEmail({}, { message: 'Enter a valid work email address' })
  @MaxLength(254)
  email: string;
}

export class VerifyEmailDto {
  @IsString()
  @Length(20, 200)
  token: string;
}

export class ResetPasswordDto {
  @IsString()
  @Length(20, 200)
  token: string;

  @StrongPassword()
  password: string;
}