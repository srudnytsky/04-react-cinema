import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { isPgError, PgErrorCode } from '../common/database/pg-error.js';
import { Seat } from '../halls/dto/seat.dto.js';
import { HallsService } from '../halls/halls.service.js';
import { ShowingsService } from '../showings/showings.service.js';
import { BookingResponse, SeatStatus } from './dto/booking-response.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { BookingSeat } from './entities/booking-seat.entity.js';
import { Booking } from './entities/booking.entity.js';
import { seatKey } from './seat-key.js';

const describeSeats = (seats: Seat[]): string =>
  seats.map(({ row, seat }) => `row ${row} seat ${seat}`).join(', ');

const bySeat = (a: Seat, b: Seat): number => a.row - b.row || a.seat - b.seat;

@Injectable()
export class BookingsService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Booking)
    private readonly bookingsRepository: Repository<Booking>,
    @InjectRepository(BookingSeat)
    private readonly bookingSeatsRepository: Repository<BookingSeat>,
    private readonly showingsService: ShowingsService,
    private readonly hallsService: HallsService,
  ) {}

  async create(
    showingId: string,
    { seats }: CreateBookingDto,
  ): Promise<BookingResponse> {
    const showing = await this.showingsService.getWithHall(showingId);
    const { hall } = showing;

    const outsideHall = seats.filter(
      (seat) => !this.hallsService.hasSeat(hall, seat),
    );
    if (outsideHall.length > 0) {
      throw new BadRequestException(
        `Hall "${hall.name}" has no such seats: ${describeSeats(outsideHall)}`,
      );
    }

    // No "is it free?" check up front: two requests could both pass it. The
    // unique index on (showing_id, row, seat) decides, and the transaction
    // makes sure a rejected seat leaves neither the booking nor other seats.
    // The try wraps the whole transaction: catching inside the callback would
    // hide the error from TypeORM and it would commit a partial booking.
    let booking: Booking;
    try {
      booking = await this.dataSource.transaction(async (manager) => {
        const created = await manager.save(
          manager.create(Booking, {
            showingId,
            totalPrice: showing.price * seats.length,
          }),
        );
        created.seats = await manager.save(
          seats.map(({ row, seat }) =>
            manager.create(BookingSeat, {
              bookingId: created.id,
              showingId,
              row,
              seat,
            }),
          ),
        );
        return created;
      });
    } catch (error) {
      if (isPgError(error, PgErrorCode.UNIQUE_VIOLATION)) {
        throw new ConflictException(
          await this.describeConflict(showingId, seats),
        );
      }
      throw error;
    }

    return this.toResponse(booking);
  }

  async findAll(): Promise<BookingResponse[]> {
    const bookings = await this.bookingsRepository.find({
      relations: { seats: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return bookings.map((booking) => this.toResponse(booking));
  }

  async findByShowing(showingId: string): Promise<BookingResponse[]> {
    await this.showingsService.getById(showingId);
    const bookings = await this.bookingsRepository.find({
      where: { showingId },
      relations: { seats: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return bookings.map((booking) => this.toResponse(booking));
  }

  async getSeatMap(showingId: string): Promise<SeatStatus[]> {
    const { hall } = await this.showingsService.getWithHall(showingId);
    const booked = await this.bookingSeatsRepository.find({
      select: { row: true, seat: true },
      where: { showingId },
    });
    const bookedKeys = new Set(booked.map(seatKey));
    return this.hallsService
      .listSeats(hall)
      .map((seat) => ({ ...seat, isBooked: bookedKeys.has(seatKey(seat)) }));
  }

  // booking_seats.booking_id is ON DELETE CASCADE: the database frees the seats.
  async remove(id: string): Promise<void> {
    const { affected } = await this.bookingsRepository.delete({ id });
    if (!affected) {
      throw new NotFoundException(`Booking with id "${id}" not found`);
    }
  }

  // Runs after the rollback, only to name the taken seats in the 409 message;
  // the database error itself never reaches the client.
  private async describeConflict(
    showingId: string,
    seats: Seat[],
  ): Promise<string> {
    const taken = await this.bookingSeatsRepository.find({
      select: { row: true, seat: true },
      where: { showingId, row: In(seats.map(({ row }) => row)) },
    });
    const requested = new Set(seats.map(seatKey));
    const takenRequested = taken
      .filter((seat) => requested.has(seatKey(seat)))
      .sort(bySeat);
    return takenRequested.length > 0
      ? `Seats already booked: ${describeSeats(takenRequested)}`
      : 'One or more seats are already booked';
  }

  private toResponse({
    id,
    showingId,
    totalPrice,
    seats = [],
  }: Booking): BookingResponse {
    return {
      id,
      showingId,
      seats: seats.map(({ row, seat }) => ({ row, seat })).sort(bySeat),
      totalPrice,
    };
  }
}
