import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Showing } from '../../showings/entities/showing.entity.js';

// The seat list is not stored: the service computes it from rows and seatsPerRow.
@Entity({ name: 'halls' })
export class Hall {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Червоний зал' })
  @Column({ type: 'varchar', unique: true })
  name: string;

  @ApiProperty({ example: 3 })
  @Column({ type: 'integer' })
  rows: number;

  @ApiProperty({ example: 5 })
  @Column({ name: 'seats_per_row', type: 'integer' })
  seatsPerRow: number;

  @OneToMany('Showing', (showing: Showing) => showing.hall)
  showings?: Showing[];
}
