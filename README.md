# Bookings API demo

One NestJS module on PostgreSQL: a `bookings` table, five endpoints, a migration, validation, Swagger docs and tests. Two confirmed bookings of the same room can never overlap, even when the requests arrive at the same moment, because a PostgreSQL exclusion constraint enforces it.

## Run it

```bash
docker compose up -d
npm install
cp .env.example .env
npm run migrate
npm run build
node --env-file=.env dist/main
```

The docs are at http://localhost:3000/docs.

## Endpoints

| Method | Path | What it does | Errors |
|---|---|---|---|
| POST | `/bookings` | Create a booking | 400, 409 |
| GET | `/bookings?room=&page=&limit=` | List, filtered by room and paged | 400 |
| GET | `/bookings/:id` | Get one booking | 400, 404 |
| PATCH | `/bookings/:id` | Move or cancel a booking | 400, 404, 409 |
| DELETE | `/bookings/:id` | Delete a booking | 400, 404 |

## Tests

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5440/bookings npm test
```

They run against a real database. One test sends ten requests for the same time at once and checks that exactly one is accepted.

## Limits

There is no login. The module is meant to be added to a project that already has one.
