import { DataSourceOptions } from 'typeorm';
import { BookingSeat } from '../bookings/entities/booking-seat.entity.js';
import { Booking } from '../bookings/entities/booking.entity.js';
import { Film } from '../films/entities/film.entity.js';
import { Hall } from '../halls/entities/hall.entity.js';
import { Showing } from '../showings/entities/showing.entity.js';

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

export const ENTITIES = [Film, Hall, Showing, Booking, BookingSeat];

// Shared by the application (values from ConfigService) and the CLI data
// source, so both connect the same way.
export const buildDataSourceOptions = (
  config: DatabaseConfig,
): DataSourceOptions => ({
  type: 'postgres',
  ...config,
  uuidExtension: 'pgcrypto',
  entities: ENTITIES,
  // Compiled migrations only: dist also holds .d.ts files that must not load.
  migrations: [`${import.meta.dirname}/migrations/*.js`],
  // The schema comes from migrations only.
  synchronize: false,
  migrationsRun: false,
});
