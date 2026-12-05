// Fills a migrated database with a small data set for manual checks:
// npm run seed. Every record has a fixed id and is inserted with
// ON CONFLICT DO NOTHING, so running the script again adds no duplicates.
import { EntityManager, ObjectLiteral, EntityTarget } from 'typeorm';
import { BookingSeat } from './bookings/entities/booking-seat.entity.js';
import { Booking } from './bookings/entities/booking.entity.js';
import dataSource from './database/data-source.js';
import { Film } from './films/entities/film.entity.js';
import { Hall } from './halls/entities/hall.entity.js';
import { Showing } from './showings/entities/showing.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Showings start at 18:00 UTC on the next days, so they are always in the
// future on the first run.
const daysFromNow = (days: number): Date => {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setUTCHours(18, 0, 0, 0);
  return date;
};

const films: Partial<Film>[] = [
  {
    id: '11111111-1111-4111-8111-000000000001',
    title: 'Тіні забутих предків',
    durationMinutes: 97,
    releaseYear: 1965,
  },
  {
    id: '11111111-1111-4111-8111-000000000002',
    title: 'Земля',
    durationMinutes: 75,
    releaseYear: 1930,
  },
];

const halls: Partial<Hall>[] = [
  {
    id: '22222222-2222-4222-8222-000000000001',
    name: 'Червоний зал',
    rows: 5,
    seatsPerRow: 8,
  },
  {
    id: '22222222-2222-4222-8222-000000000002',
    name: 'Синій зал',
    rows: 3,
    seatsPerRow: 5,
  },
];

const showings: Partial<Showing>[] = [
  {
    id: '33333333-3333-4333-8333-000000000001',
    filmId: films[0].id,
    hallId: halls[0].id,
    startsAt: daysFromNow(1),
    price: 12500,
  },
  {
    id: '33333333-3333-4333-8333-000000000002',
    filmId: films[1].id,
    hallId: halls[1].id,
    startsAt: daysFromNow(2),
    price: 9000,
  },
  {
    id: '33333333-3333-4333-8333-000000000003',
    filmId: films[0].id,
    hallId: halls[1].id,
    startsAt: daysFromNow(3),
    price: 11000,
  },
  {
    id: '33333333-3333-4333-8333-000000000004',
    filmId: films[1].id,
    hallId: halls[0].id,
    startsAt: daysFromNow(4),
    price: 15000,
  },
];

const bookedSeats = [
  { row: 2, seat: 3 },
  { row: 2, seat: 4 },
];

const booking: Partial<Booking> = {
  id: '44444444-4444-4444-8444-000000000001',
  showingId: showings[0].id,
  totalPrice: showings[0].price! * bookedSeats.length,
};

const seats: Partial<BookingSeat>[] = bookedSeats.map(({ row, seat }, i) => ({
  id: `55555555-5555-4555-8555-00000000000${i + 1}`,
  bookingId: booking.id,
  showingId: booking.showingId,
  row,
  seat,
}));

// Returns how many rows were actually inserted (conflicting ones are skipped).
const insertMissing = async <T extends ObjectLiteral>(
  manager: EntityManager,
  entity: EntityTarget<T>,
  rows: Partial<T>[],
): Promise<number> => {
  const result = await manager
    .createQueryBuilder()
    .insert()
    .into(entity)
    .values(rows as never)
    .orIgnore()
    .returning('id')
    .execute();
  return result.raw.length;
};

async function seed(): Promise<void> {
  await dataSource.initialize();
  try {
    const counts = await dataSource.transaction(async (manager) => ({
      films: await insertMissing(manager, Film, films),
      halls: await insertMissing(manager, Hall, halls),
      showings: await insertMissing(manager, Showing, showings),
      bookings: await insertMissing(manager, Booking, [booking]),
      bookingSeats: await insertMissing(manager, BookingSeat, seats),
    }));
    console.log('Seed finished, rows inserted:', counts);
  } finally {
    await dataSource.destroy();
  }
}

await seed();
