import { applyDecorators } from '@nestjs/common';
import { IsString, MaxLength, MinLength, ValidateBy } from 'class-validator';

const rule = (name: string, pattern: RegExp, message: string) =>
  ValidateBy({
    name,
    validator: {
      validate: (value: unknown) => typeof value === 'string' && pattern.test(value),
      defaultMessage: () => message,
    },
  });

export function StrongPassword() {
  return applyDecorators(
    IsString(),
    MinLength(12, { message: 'Password must be at least 12 characters' }),
    MaxLength(128, { message: 'Password must be at most 128 characters' }),
    rule('hasUppercase', /[A-Z]/, 'Password must contain an uppercase letter'),
    rule('hasNumber', /\d/, 'Password must contain a number'),
    rule('hasSpecialCharacter', /[^A-Za-z0-9]/, 'Password must contain a special character'),
  );
}