import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

// The seat list is computed on every read, so the hall size needs a ceiling:
// rows and seatsPerRow of a few million would exhaust the process memory.
const MAX_HALL_SIDE = 500;

export class CreateHallDto {
  @ApiProperty({ example: 'Червоний зал' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 3, minimum: 1, maximum: MAX_HALL_SIDE })
  @IsInt()
  @Min(1)
  @Max(MAX_HALL_SIDE)
  rows: number;

  @ApiProperty({ example: 5, minimum: 1, maximum: MAX_HALL_SIDE })
  @IsInt()
  @Min(1)
  @Max(MAX_HALL_SIDE)
  seatsPerRow: number;
}
