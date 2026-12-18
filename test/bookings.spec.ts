import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configure } from '../src/app';
import { BookingsModule } from '../src/bookings/bookings.module';

// Needs DATABASE_URL. Each run uses its own room name and deletes only what it created.
const room = `test-${Date.now()}`;
const at = (hour: number) => `2030-01-01T${String(hour).padStart(2, '0')}:00:00Z`;
const booking = (from: number, to: number) => ({ room, customerName: 'Test', startsAt: at(from), endsAt: at(to) });

let app: INestApplication;
const api = () => request(app.getHttpServer());
const all = async () => (await api().get('/bookings').query({ room, limit: 100 })).body;

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [BookingsModule] }).compile();
  app = configure(module.createNestApplication());
  // One listening server for the whole file: supertest would otherwise open one per request.
  await app.listen(0);
});

afterEach(async () => {
  for (const { id } of (await all()).data) await api().delete(`/bookings/${id}`);
});

afterAll(() => app.close());

test('creates a booking and reads it back', async () => {
  const created = await api().post('/bookings').send(booking(10, 11)).expect(201);
  const read = await api().get(`/bookings/${created.body.id}`).expect(200);
  expect(read.body).toMatchObject({ room, status: 'confirmed', startsAt: '2030-01-01T10:00:00.000Z' });
});

test('refuses an overlap but allows back-to-back bookings', async () => {
  await api().post('/bookings').send(booking(10, 12)).expect(201);
  await api().post('/bookings').send(booking(11, 13)).expect(409);
  await api().post('/bookings').send(booking(12, 13)).expect(201);
});

test('accepts only one of ten parallel requests for the same time', async () => {
  const sent = await Promise.all(Array.from({ length: 10 }, () => api().post('/bookings').send(booking(10, 11))));
  expect(sent.map((r) => r.status).sort()).toEqual([201, ...Array(9).fill(409)]);
  expect((await all()).total).toBe(1);
});

test('a cancelled booking frees its time, and cannot come back over a new one', async () => {
  const { id } = (await api().post('/bookings').send(booking(10, 11))).body;
  await api().patch(`/bookings/${id}`).send({ status: 'cancelled' }).expect(200);
  await api().post('/bookings').send(booking(10, 11)).expect(201);
  await api().patch(`/bookings/${id}`).send({ status: 'confirmed' }).expect(409);
});

test.each([
  ['end before start', { ...booking(11, 10) }],
  ['a date without a time zone', { ...booking(10, 11), startsAt: '2030-01-01T10:00:00' }],
  ['an empty room', { ...booking(10, 11), room: '' }],
  ['an unknown field', { ...booking(10, 11), admin: true }],
])('rejects %s', async (_name, body) => {
  await api().post('/bookings').send(body).expect(400);
});

test('refuses null in an update', async () => {
  const { id } = (await api().post('/bookings').send(booking(10, 11))).body;
  await api().patch(`/bookings/${id}`).send({ startsAt: null }).expect(400);
  await api().patch(`/bookings/${id}`).send({ status: null }).expect(400);
});

test('pages the list', async () => {
  for (const hour of [8, 9, 10]) await api().post('/bookings').send(booking(hour, hour + 1)).expect(201);
  const page = (await api().get('/bookings').query({ room, limit: 2, page: 2 })).body;
  expect(page).toMatchObject({ total: 3, page: 2, limit: 2 });
  expect(page.data).toHaveLength(1);
  await api().get('/bookings').query({ limit: 1000 }).expect(400);
});

test('returns 404 for a missing booking and 400 for a malformed id', async () => {
  const id = '00000000-0000-4000-8000-000000000000';
  await api().get(`/bookings/${id}`).expect(404);
  await api().patch(`/bookings/${id}`).send({ status: 'cancelled' }).expect(404);
  await api().delete(`/bookings/${id}`).expect(404);
  await api().get('/bookings/not-an-id').expect(400);
});
