import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'IsAfterNow', async: false })
export class IsAfterNowConstraint implements ValidatorConstraintInterface {
  validate(value: string): boolean {
    if (!value) return false;
    const date = new Date(value);
    return !isNaN(date.getTime()) && date > new Date();
  }

  defaultMessage(): string {
    return 'Deadline must be a future date';
  }
}

/**
 * Validates that a date string represents a point in time strictly after now.
 * Use alongside @IsDateString() to enforce format first.
 */
export function IsAfterNow(options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options,
      constraints: [],
      validator: IsAfterNowConstraint,
    });
  };
}
