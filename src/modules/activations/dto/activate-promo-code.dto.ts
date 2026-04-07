import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsNotEmpty } from 'class-validator';

export class ActivatePromoCodeDto {
  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
  })
  @IsEmail({}, { message: 'email must be a valid email address' })
  email!: string;

  @ApiProperty({
    description: 'Promo code to activate',
    example: 'SUMMER25',
  })
  @IsString()
  @IsNotEmpty()
  code!: string;
}
