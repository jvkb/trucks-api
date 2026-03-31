# Trucks API

REST API module for managing a truck fleet, built as the first module of an ERP system. Covers full CRUD, enforced status transitions, and filtered/sorted/paginated listing.

## Stack

- **NestJS** + **TypeScript**
- **TypeORM** + **better-sqlite3**
- **class-validator** / **class-transformer**
- **Swagger UI** at `/docs`

## Node.js version

Tested on **v24.14.1** (see `.nvmrc`). If you're using nvm:

```bash
nvm use
```

> `better-sqlite3` is a native module compiled against a specific Node ABI. If you ever switch Node versions and the app stops starting, run `npm rebuild better-sqlite3`.

## Setup

```bash
# install dependencies
npm install

# copy the env file and adjust if needed
cp .env.example .env

# start in watch mode
npm run start:dev
```

Server starts at `http://localhost:3000/api`, Swagger at `http://localhost:3000/docs`.

No database setup required — the SQLite file is created automatically on first run.

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `DB_PATH` | `trucks.db` | Path to the SQLite database file |

## Scripts

```bash
npm run start:dev    # dev server with hot reload
npm run build        # compile to dist/
npm run start:prod   # run the compiled build

npm run test         # unit tests
npm run test:e2e     # end-to-end tests
npm run test:cov     # unit tests + coverage report

npm run lint         # lint and auto-fix
npm run format       # run prettier
```

## API overview

All routes are under the `/api` prefix. The full spec with request/response schemas is in Swagger.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/trucks` | Create a truck |
| `GET` | `/api/trucks` | List trucks with filtering, sorting and pagination |
| `GET` | `/api/trucks/:id` | Get a single truck |
| `PATCH` | `/api/trucks/:id` | Update a truck |
| `DELETE` | `/api/trucks/:id` | Delete a truck |

### Truck fields

| Field | Required | Notes |
|---|---|---|
| `uniqueCode` | yes | Alphanumeric, 2–20 chars, must be unique |
| `name` | yes | 2–100 chars |
| `status` | yes | See values below |
| `description` | no | Max 500 chars |

### Status transitions

Valid statuses: `OUT_OF_SERVICE`, `LOADING`, `TO_JOB`, `AT_JOB`, `RETURNING`.

The following transitions are allowed:

```
* → OUT_OF_SERVICE        (always allowed)
OUT_OF_SERVICE → *        (any status)
LOADING → TO_JOB
TO_JOB → AT_JOB
AT_JOB → RETURNING
RETURNING → LOADING
```

Attempts to move to any other state will return a `403`.

### Query params (`GET /api/trucks`)

| Param | Description |
|---|---|
| `page` | Page number (default: `1`) |
| `itemsPerPage` | Items per page, max 100 (default: `25`) |
| `name` | Partial match |
| `uniqueCode` | Partial match |
| `status` | Exact match |
| `sortBy` | `name` \| `uniqueCode` \| `status` (default: `name`) |
| `sortOrder` | `ASC` \| `DESC` (default: `ASC`) |

### Response envelope

Every response uses the same wrapper:

```jsonc
// single item
{ "success": true, "data": { ... } }

// list
{ "success": true, "data": [...], "pagination": { "page": 1, "itemsPerPage": 25, "numberOfPages": 4, "totalNumberOfItems": 97 } }

// error
{ "success": false, "error": "Could not find truck with id ..." }
```
