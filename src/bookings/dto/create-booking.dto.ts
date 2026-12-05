import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  Min,
  ValidateNested,
} from 'class-validator';
import { seatKey } from '../seat-key.js';

export class SeatDto {
  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  row: number;

  @ApiProperty({ example: 5, minimum: 1 })
  @IsInt()
  @Min(1)
  seat: number;
}

export class CreateBookingDto {
  @ApiProperty({ type: [SeatDto] })
  @IsArray()
  @ArrayNotEmpty()
  // The identifier runs on raw elements before nested validation, so it has to
  // survive a null in the array; ValidateNested then reports that element.
  @ArrayUnique((seat: SeatDto | null) => seat && seatKey(seat), {
    message: 'seats must not contain the same seat twice',
  })
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats: SeatDto[];
}
