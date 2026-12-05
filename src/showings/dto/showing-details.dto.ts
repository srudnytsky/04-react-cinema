import { ApiProperty } from '@nestjs/swagger';

export class ShowingDetails {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Тіні забутих предків' })
  filmTitle: string;

  @ApiProperty({ example: 'Червоний зал' })
  hallName: string;

  @ApiProperty({
    type: String,
    example: '2030-01-15T18:00:00.000Z',
    description: 'Start time, normalized to UTC',
  })
  startsAt: Date;

  @ApiProperty({ example: 12500, description: 'Ticket price in kopecks' })
  price: number;
}
