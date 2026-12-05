import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Showing } from '../../showings/entities/showing.entity.js';

@Entity({ name: 'films' })
export class Film {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Тіні забутих предків' })
  @Column({ type: 'varchar' })
  title: string;

  @ApiProperty({ example: 97 })
  @Column({ name: 'duration_minutes', type: 'integer' })
  durationMinutes: number;

  @ApiProperty({ example: 1965 })
  @Column({ name: 'release_year', type: 'integer' })
  releaseYear: number;

  // Entity classes that reference each other are named by string: under ESM a
  // class reference would be read while the other file is still loading.
  @OneToMany('Showing', (showing: Showing) => showing.film)
  showings?: Showing[];
}
