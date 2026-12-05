import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsISO8601, IsUUID, Matches, Min } from 'class-validator';

// IsISO8601 also accepts week and ordinal dates ("2030-W03-2", "2030-015"),
// which Date cannot parse, and dates without a time.
const DATE_TIME_FORMAT =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;

export class CreateShowingDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  hallId: string;

  @ApiProperty({
    example: '2030-01-15T20:00:00+02:00',
    description: 'ISO 8601 date and time, not in the past',
  })
  @IsISO8601({ strict: true })
  @Matches(DATE_TIME_FORMAT, {
    message: 'startsAt must include both date and time',
  })
  startsAt: string;

  @ApiProperty({
    example: 12500,
    minimum: 1,
    description: 'Ticket price in kopecks',
  })
  @IsInt()
  @Min(1)
  price: number;
}
