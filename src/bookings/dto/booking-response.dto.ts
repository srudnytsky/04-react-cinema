import { ApiProperty } from '@nestjs/swagger';
import { Seat } from '../../halls/dto/seat.dto.js';

// The API shape of a booking: seats live in their own table, but the client
// still gets them inline, exactly as before the move to the database.
export class BookingResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  showingId: string;

  @ApiProperty({ type: [Seat] })
  seats: Seat[];

  @ApiProperty({
    example: 25000,
    description: 'Showing price times the number of seats, in kopecks',
  })
  totalPrice: number;
}

export class SeatStatus extends Seat {
  @ApiProperty({ example: false })
  isBooked: boolean;
}
