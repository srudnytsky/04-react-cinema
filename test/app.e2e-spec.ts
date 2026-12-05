import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module.js';

const MISSING_ID = '00000000-0000-4000-8000-000000000000';
const STARTS_AT = '2099-01-15T18:00:00.000Z';

describe('Cinema API (e2e)', () => {
  let app: INestApplication<App>;

  const http = () => request(app.getHttpServer());

  const film = (overrides = {}) => ({
    title: 'Film',
    durationMinutes: 100,
    releaseYear: 2020,
    ...overrides,
  });
  const hall = (overrides = {}) => ({
    name: 'Hall',
    rows: 3,
    seatsPerRow: 5,
    ...overrides,
  });

  const createFilm = async (overrides = {}) =>
    (await http().post('/films').send(film(overrides)).expect(201)).body;
  const createHall = async (overrides = {}) =>
    (await http().post('/halls').send(hall(overrides)).expect(201)).body;
  const createShowing = async (
    overrides: { filmId?: string; hallId?: string; price?: number } = {},
  ) => {
    const body = {
      filmId: overrides.filmId ?? (await createFilm()).id,
      hallId: overrides.hallId ?? (await createHall()).id,
      startsAt: STARTS_AT,
      price: overrides.price ?? 12500,
    };
    return (await http().post('/showings').send(body).expect(201)).body;
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    await app
      .get(DataSource)
      .query(
        'TRUNCATE booking_seats, bookings, showings, films, halls RESTART IDENTITY CASCADE',
      );
  });

  afterEach(async () => {
    await app.close();
  });

  describe('films', () => {
    it('creates, reads, updates and deletes a film', async () => {
      await http().get('/films').expect(200, []);

      const created = await createFilm();
      expect(created).toEqual({ ...film(), id: expect.any(String) });

      await http().get('/films').expect(200, [created]);
      await http().get(`/films/${created.id}`).expect(200, created);

      const updated = await http()
        .patch(`/films/${created.id}`)
        .send({ title: 'New title' })
        .expect(200);
      expect(updated.body).toEqual({ ...created, title: 'New title' });

      await http().delete(`/films/${created.id}`).expect(204, '');
      await http().get(`/films/${created.id}`).expect(404);
    });

    it.each([
      ['missing field', { title: 'A', durationMinutes: 100 }],
      ['wrong type', film({ durationMinutes: '100' })],
      ['non-integer', film({ durationMinutes: 1.5 })],
      ['non-positive', film({ durationMinutes: 0 })],
      ['empty title', film({ title: '' })],
    ])('rejects POST with %s', async (_, body) => {
      await http().post('/films').send(body).expect(400);
    });

    it('rejects a POST body that is not an object', async () => {
      await http().post('/films').send([1, 2]).expect(400);
    });

    it('strips fields that are not in the DTO', async () => {
      const created = await createFilm({ id: 'mine', isAdmin: true });
      expect(created.id).not.toBe('mine');
      expect(created).not.toHaveProperty('isAdmin');
    });

    it.each([
      ['wrong type', { releaseYear: 'old' }],
      ['null', { title: null }],
    ])('rejects PATCH with %s', async (_, body) => {
      const { id } = await createFilm();
      await http().patch(`/films/${id}`).send(body).expect(400);
    });

    it('keeps omitted fields on PATCH', async () => {
      const created = await createFilm();
      await http()
        .patch(`/films/${created.id}`)
        .send({ releaseYear: 1999 })
        .expect(200, { ...created, releaseYear: 1999 });
      await http().patch(`/films/${created.id}`).send({}).expect(200);
      await http()
        .get(`/films/${created.id}`)
        .expect(200, { ...created, releaseYear: 1999 });
    });

    it.each(['get', 'patch', 'delete'] as const)(
      'answers 404 on %s of an unknown id',
      async (method) => {
        await http()[method](`/films/${MISSING_ID}`).expect(404);
        await http()[method]('/films/not-a-uuid').expect(404);
      },
    );

    it('refuses to delete a film used by a showing', async () => {
      const { id: filmId } = await createFilm();
      await createShowing({ filmId });
      await http().delete(`/films/${filmId}`).expect(409);
      await http().get(`/films/${filmId}`).expect(200);
    });
  });

  describe('halls', () => {
    it('creates, reads and deletes a hall', async () => {
      const created = await createHall();
      expect(created).toEqual({ ...hall(), id: expect.any(String) });
      await http().get('/halls').expect(200, [created]);

      const { body } = await http().get(`/halls/${created.id}`).expect(200);
      expect(body.seats).toHaveLength(15);
      expect(body.seats[0]).toEqual({ row: 1, seat: 1 });
      expect(body.seats[14]).toEqual({ row: 3, seat: 5 });

      await http().delete(`/halls/${created.id}`).expect(204, '');
      await http().get(`/halls/${created.id}`).expect(404);
    });

    it.each([
      ['missing field', { name: 'A', rows: 3 }],
      ['wrong type', hall({ rows: '3' })],
      ['zero', hall({ rows: 0 })],
      ['negative', hall({ seatsPerRow: -1 })],
      ['fraction', hall({ seatsPerRow: 2.5 })],
      ['absurd size', hall({ rows: 1_000_000_000 })],
    ])('rejects POST with %s', async (_, body) => {
      await http().post('/halls').send(body).expect(400);
    });

    it('rejects a duplicate name', async () => {
      await createHall();
      await http().post('/halls').send(hall()).expect(409);
    });

    it('answers 404 for an unknown id', async () => {
      await http().get(`/halls/${MISSING_ID}`).expect(404);
      await http().delete(`/halls/${MISSING_ID}`).expect(404);
    });

    it('refuses to delete a hall used by a showing', async () => {
      const { id: hallId } = await createHall();
      await createShowing({ hallId });
      await http().delete(`/halls/${hallId}`).expect(409);
    });
  });

  describe('showings', () => {
    const post = (body: object) => http().post('/showings').send(body);

    it('creates a showing and shows names instead of ids', async () => {
      const { id: filmId } = await createFilm({ title: 'Dune' });
      const { id: hallId } = await createHall({ name: 'Red' });
      const body = { filmId, hallId, startsAt: STARTS_AT, price: 12500 };
      const created = (await post(body).expect(201)).body;
      expect(created).toEqual({ ...body, id: expect.any(String) });

      const details = {
        id: created.id,
        filmTitle: 'Dune',
        hallName: 'Red',
        startsAt: STARTS_AT,
        price: 12500,
      };
      await http().get(`/showings/${created.id}`).expect(200, details);
      const { body: page } = await http().get('/showings').expect(200);
      expect(page).toEqual({ items: [details], total: 1, page: 1, limit: 20 });
    });

    it('shows the current film title after a rename', async () => {
      const { id: filmId } = await createFilm({ title: 'Old' });
      const { id } = await createShowing({ filmId });
      await http().patch(`/films/${filmId}`).send({ title: 'New' });
      const { body } = await http().get(`/showings/${id}`).expect(200);
      expect(body.filmTitle).toBe('New');
    });

    it('names the missing record', async () => {
      const { id: filmId } = await createFilm();
      const { id: hallId } = await createHall();
      const base = { startsAt: STARTS_AT, price: 100 };

      const noFilm = await post({ ...base, filmId: MISSING_ID, hallId });
      expect(noFilm.status).toBe(400);
      expect(noFilm.body.message).toContain(`Film with id "${MISSING_ID}"`);

      const noHall = await post({ ...base, filmId, hallId: MISSING_ID });
      expect(noHall.status).toBe(400);
      expect(noHall.body.message).toContain(`Hall with id "${MISSING_ID}"`);
    });

    it.each([
      ['garbage', 'tomorrow', 'startsAt'],
      ['impossible day', '2099-02-30T10:00:00Z', 'startsAt'],
      ['impossible month', '2099-13-01T10:00:00Z', 'startsAt'],
      ['week date', '2099-W03-2', 'startsAt'],
      ['ordinal date', '2099-015', 'startsAt'],
      ['past moment', '2001-01-01T10:00:00Z', 'startsAt'],
      ['number', 1234567890, 'startsAt'],
    ])('rejects startsAt: %s', async (_, startsAt, field) => {
      const { id: filmId } = await createFilm();
      const { id: hallId } = await createHall();
      const res = await post({ filmId, hallId, startsAt, price: 100 });
      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body.message)).toContain(field);
    });

    it.each([[0], [-1], [12.5], ['100'], [null]])(
      'rejects price %s',
      async (price) => {
        const { id: filmId } = await createFilm();
        const { id: hallId } = await createHall();
        const res = await post({ filmId, hallId, startsAt: STARTS_AT, price });
        expect(res.status).toBe(400);
        expect(JSON.stringify(res.body.message)).toContain('price');
      },
    );

    it('rejects a body with missing fields', async () => {
      await post({}).expect(400);
    });

    it('answers 404 for an unknown id', async () => {
      await http().get(`/showings/${MISSING_ID}`).expect(404);
    });

    describe('listing', () => {
      let filmA: string;
      let filmB: string;
      let hallId: string;

      const add = async (filmId: string, startsAt: string) =>
        (await post({ filmId, hallId, startsAt, price: 100 }).expect(201)).body
          .id as string;
      const list = async (query = '') =>
        (await http().get(`/showings${query}`).expect(200)).body.items as {
          id: string;
          startsAt: string;
        }[];

      beforeEach(async () => {
        filmA = (await createFilm({ title: 'A' })).id;
        filmB = (await createFilm({ title: 'B' })).id;
        hallId = (await createHall()).id;
      });

      it('sorts by actual time across UTC offsets', async () => {
        const late = await add(filmA, '2099-01-15T12:00:00+00:00');
        const early = await add(filmA, '2099-01-15T13:00:00+05:00');
        expect((await list()).map(({ id }) => id)).toEqual([early, late]);
      });

      it('orders ties by id', async () => {
        const ids = [
          await add(filmA, STARTS_AT),
          await add(filmA, STARTS_AT),
          await add(filmA, STARTS_AT),
        ];
        expect((await list()).map(({ id }) => id)).toEqual(ids.sort());
      });

      it('filters by film, by day and by both', async () => {
        const a15 = await add(filmA, '2099-01-15T10:00:00Z');
        const b15 = await add(filmB, '2099-01-15T11:00:00Z');
        const a16 = await add(filmA, '2099-01-16T10:00:00Z');
        const ids = async (query: string) =>
          (await list(query)).map(({ id }) => id);

        expect(await ids(`?filmId=${filmA}`)).toEqual([a15, a16]);
        expect(await ids('?date=2099-01-15')).toEqual([a15, b15]);
        expect(await ids(`?filmId=${filmA}&date=2099-01-15`)).toEqual([a15]);
        expect(await ids(`?filmId=${MISSING_ID}`)).toEqual([]);
      });

      it('applies the date to the UTC day', async () => {
        const first = await add(filmA, '2099-01-15T00:00:00.000Z');
        const last = await add(filmA, '2099-01-15T23:59:59.999Z');
        await add(filmA, '2099-01-16T00:00:00.000Z');
        const shifted = await add(filmA, '2099-01-16T01:00:00+02:00');

        expect((await list('?date=2099-01-15')).map(({ id }) => id)).toEqual([
          first,
          shifted,
          last,
        ]);
      });

      it.each(['15-01-2099', '2099-1-5', '2099-13-01', '2099-02-30', ''])(
        'rejects date "%s"',
        async (date) => {
          await http().get(`/showings?date=${date}`).expect(400);
        },
      );

      it('pages and sorts in both directions', async () => {
        const ids: string[] = [];
        for (let day = 10; day < 15; day++) {
          ids.push(await add(filmA, `2099-01-${day}T10:00:00Z`));
        }

        const { body: first } = await http()
          .get('/showings?limit=2')
          .expect(200);
        expect(first.total).toBe(5);
        expect(first.page).toBe(1);
        expect(first.limit).toBe(2);
        expect(first.items.map(({ id }: { id: string }) => id)).toEqual(
          ids.slice(0, 2),
        );

        expect((await list('?page=3&limit=2')).map(({ id }) => id)).toEqual([
          ids[4],
        ]);
        expect(await list('?page=4&limit=2')).toEqual([]);
        expect(
          (await list('?sort=desc&limit=2&page=1')).map(({ id }) => id),
        ).toEqual([ids[4], ids[3]]);
      });

      it('counts total over the filters, not over the page', async () => {
        await add(filmA, '2099-01-15T10:00:00Z');
        await add(filmA, '2099-01-15T11:00:00Z');
        await add(filmB, '2099-01-15T12:00:00Z');
        const { body } = await http()
          .get(`/showings?filmId=${filmA}&limit=1`)
          .expect(200);
        expect(body.total).toBe(2);
        expect(body.items).toHaveLength(1);
      });

      it.each([
        'page=0',
        'page=-1',
        'page=1.5',
        'page=abc',
        'page=',
        'limit=0',
        'limit=101',
        'limit=2.5',
        'sort=up',
        'sort=ASC',
      ])('rejects %s', async (query) => {
        await http().get(`/showings?${query}`).expect(400);
      });
    });
  });

  describe('errors', () => {
    it('share one shape with status, message and path', async () => {
      const { body } = await http().get(`/films/${MISSING_ID}`).expect(404);
      expect(body).toMatchObject({
        statusCode: 404,
        message: expect.any(String),
        path: `/films/${MISSING_ID}`,
      });
    });
  });

  describe('bookings', () => {
    const book = (showingId: string, seats: unknown) =>
      http().post(`/showings/${showingId}/bookings`).send({ seats });
    const bookedSeats = async (showingId: string) => {
      const { body } = await http().get(`/showings/${showingId}/seats`);
      return (body as { row: number; seat: number; isBooked: boolean }[])
        .filter((seat) => seat.isBooked)
        .map(({ row, seat }) => `${row}:${seat}`);
    };

    it('books seats and computes the total', async () => {
      const showing = await createShowing({ price: 12500 });
      const seats = [
        { row: 1, seat: 1 },
        { row: 3, seat: 5 },
      ];
      const { body } = await book(showing.id, seats).expect(201);
      expect(body).toEqual({
        id: expect.any(String),
        showingId: showing.id,
        seats,
        totalPrice: 25000,
      });

      await http().get('/bookings').expect(200, [body]);
      await http().get(`/showings/${showing.id}/bookings`).expect(200, [body]);
    });

    it('marks booked seats on the seat map', async () => {
      const { id } = await createShowing();
      await book(id, [{ row: 2, seat: 3 }]).expect(201);

      const { body } = await http().get(`/showings/${id}/seats`).expect(200);
      expect(body).toHaveLength(15);
      expect(body[0]).toEqual({ row: 1, seat: 1, isBooked: false });
      expect(await bookedSeats(id)).toEqual(['2:3']);
    });

    it('frees the seats after a cancellation', async () => {
      const { id } = await createShowing();
      const seats = [{ row: 1, seat: 1 }];
      const { body } = await book(id, seats).expect(201);

      await http().delete(`/bookings/${body.id}`).expect(204, '');
      await http().delete(`/bookings/${body.id}`).expect(404);
      await http().get('/bookings').expect(200, []);
      expect(await bookedSeats(id)).toEqual([]);
      await book(id, seats).expect(201);
    });

    it('books nothing when one seat of the list is taken', async () => {
      const { id } = await createShowing();
      await book(id, [{ row: 1, seat: 1 }]).expect(201);

      await book(id, [
        { row: 1, seat: 2 },
        { row: 1, seat: 1 },
      ]).expect(409);

      expect(await bookedSeats(id)).toEqual(['1:1']);
      await http()
        .get('/bookings')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveLength(1);
        });
    });

    it('does not leak the database error in a 409', async () => {
      const { id } = await createShowing();
      await book(id, [{ row: 1, seat: 1 }]).expect(201);
      const { body } = await book(id, [{ row: 1, seat: 1 }]).expect(409);
      expect(JSON.stringify(body)).not.toMatch(
        /duplicate key|constraint|23505/,
      );
    });

    it('lets exactly one of concurrent requests take a seat', async () => {
      const { id } = await createShowing();
      const statuses = await Promise.all(
        Array.from({ length: 8 }, () =>
          book(id, [{ row: 2, seat: 2 }]).then(({ status }) => status),
        ),
      );
      expect(statuses.filter((status) => status === 201)).toHaveLength(1);
      expect(statuses.filter((status) => status === 409)).toHaveLength(7);
      await http()
        .get('/bookings')
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveLength(1);
        });
    });

    it('keeps seats of different showings apart', async () => {
      const first = await createShowing();
      const second = await createShowing({ hallId: first.hallId });
      const seats = [{ row: 1, seat: 1 }];
      await book(first.id, seats).expect(201);
      await book(second.id, seats).expect(201);
      const { body } = await http()
        .get(`/showings/${second.id}/bookings`)
        .expect(200);
      expect(body).toHaveLength(1);
    });

    it.each([
      ['empty array', []],
      ['not an array', 'A1'],
      ['missing seat number', [{ row: 1 }]],
      ['missing row', [{ seat: 1 }]],
      ['string number', [{ row: '1', seat: 1 }]],
      ['null element', [null]],
      ['two null elements', [null, null]],
      ['primitive element', [1]],
      [
        'duplicate seat',
        [
          { row: 1, seat: 1 },
          { row: 1, seat: 1 },
        ],
      ],
      ['row above the hall', [{ row: 4, seat: 1 }]],
      ['seat above the hall', [{ row: 1, seat: 6 }]],
      ['zero row', [{ row: 0, seat: 1 }]],
      ['negative seat', [{ row: 1, seat: -1 }]],
      ['fractional seat', [{ row: 1, seat: 1.5 }]],
    ])('rejects seats: %s', async (_, seats) => {
      const { id } = await createShowing();
      await book(id, seats).expect(400);
      await http().get('/bookings').expect(200, []);
    });

    it('rejects a body without seats', async () => {
      const { id } = await createShowing();
      await http().post(`/showings/${id}/bookings`).send({}).expect(400);
    });

    it('answers 404 for an unknown showing or booking', async () => {
      const seats = [{ row: 1, seat: 1 }];
      await book(MISSING_ID, seats).expect(404);
      await http().get(`/showings/${MISSING_ID}/bookings`).expect(404);
      await http().get(`/showings/${MISSING_ID}/seats`).expect(404);
      await http().delete(`/bookings/${MISSING_ID}`).expect(404);
    });
  });
});
