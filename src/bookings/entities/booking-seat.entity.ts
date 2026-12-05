import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Showing } from '../../showings/entities/showing.entity.js';
import type { Booking } from './booking.entity.js';

// One row is one seat taken by one booking on one showing. showing_id repeats
// what booking_id already implies on purpose: the unique index below must be
// built over columns of this table, and it is what makes double booking
// impossible even for concurrent requests.
@Entity({ name: 'booking_seats' })
@Index('UQ_booking_seats_showing_row_seat', ['showingId', 'row', 'seat'], {
  unique: true,
})
export class BookingSeat {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'booking_id', type: 'uuid' })
  bookingId: string;

  @Column({ name: 'showing_id', type: 'uuid' })
  showingId: string;

  @Column({ type: 'integer' })
  row: number;

  @Column({ type: 'integer' })
  seat: number;

  // Deleting a booking deletes its seats in the database itself.
  @ManyToOne('Booking', (booking: Booking) => booking.seats, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'booking_id' })
  booking?: Booking;

  @ManyToOne('Showing', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'showing_id' })
  showing?: Showing;
}
