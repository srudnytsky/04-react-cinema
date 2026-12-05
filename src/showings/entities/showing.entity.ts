import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Booking } from '../../bookings/entities/booking.entity.js';
import type { Film } from '../../films/entities/film.entity.js';
import type { Hall } from '../../halls/entities/hall.entity.js';

@Entity({ name: 'showings' })
export class Showing {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ format: 'uuid' })
  @Index()
  @Column({ name: 'film_id', type: 'uuid' })
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  @Index()
  @Column({ name: 'hall_id', type: 'uuid' })
  hallId: string;

  @ApiProperty({
    type: String,
    example: '2030-01-15T18:00:00.000Z',
    description: 'Start time, normalized to UTC',
  })
  @Index()
  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @ApiProperty({ example: 12500, description: 'Ticket price in kopecks' })
  @Column({ type: 'integer' })
  price: number;

  // RESTRICT: a film or hall with showings cannot be deleted, the database
  // rejects it and the service turns the rejection into 409.
  @ManyToOne('Film', (film: Film) => film.showings, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'film_id' })
  film?: Film;

  @ManyToOne('Hall', (hall: Hall) => hall.showings, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'hall_id' })
  hall?: Hall;

  @OneToMany('Booking', (booking: Booking) => booking.showing)
  bookings?: Booking[];
}
