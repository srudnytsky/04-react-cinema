import { ApiProperty } from '@nestjs/swagger';
import { Hall } from '../entities/hall.entity.js';

export class Seat {
  @ApiProperty({ example: 1 })
  row: number;

  @ApiProperty({ example: 5 })
  seat: number;
}

export class HallWithSeats extends Hall {
  @ApiProperty({ type: [Seat] })
  seats: Seat[];
}
