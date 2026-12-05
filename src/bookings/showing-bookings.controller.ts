import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { BookingResponse, SeatStatus } from './dto/booking-response.dto.js';

// Routes nested under a showing. They live here rather than in ShowingsModule
// because seat occupancy comes from bookings, and this keeps the dependency
// one-way: bookings -> showings.
@ApiTags('bookings')
@Controller('showings/:id')
export class ShowingBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('seats')
  @ApiOperation({ summary: 'List hall seats with their state on this showing' })
  @ApiOkResponse({ type: [SeatStatus], description: 'Every seat of the hall' })
  @ApiNotFoundResponse({ description: 'No showing with this id' })
  getSeats(@Param('id', ParseIdPipe) id: string): Promise<SeatStatus[]> {
    return this.bookingsService.getSeatMap(id);
  }

  @Post('bookings')
  @ApiOperation({ summary: 'Book seats on this showing' })
  @ApiCreatedResponse({ type: BookingResponse, description: 'Booking created' })
  @ApiBadRequestResponse({
    description:
      'seats is empty or malformed, repeats a seat, or names a seat outside the hall',
  })
  @ApiNotFoundResponse({ description: 'No showing with this id' })
  @ApiConflictResponse({
    description: 'A seat is already booked; no seat from the list is booked',
  })
  create(
    @Param('id', ParseIdPipe) id: string,
    @Body() dto: CreateBookingDto,
  ): Promise<BookingResponse> {
    return this.bookingsService.create(id, dto);
  }

  @Get('bookings')
  @ApiOperation({ summary: 'List bookings of this showing' })
  @ApiOkResponse({
    type: [BookingResponse],
    description: 'Bookings of this showing',
  })
  @ApiNotFoundResponse({ description: 'No showing with this id' })
  findAll(@Param('id', ParseIdPipe) id: string): Promise<BookingResponse[]> {
    return this.bookingsService.findByShowing(id);
  }
}
