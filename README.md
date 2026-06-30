# Movie/Show Recommendation Backend

A Node.js + Express backend that integrates with the TMDB API to provide
filtered movie/TV recommendations, plus a personal watchlist with
file-based persistence.

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Get a free TMDB API key:
   - Sign up at https://www.themoviedb.org/signup
   - Go to https://www.themoviedb.org/settings/api and request an API key
     (choose "Developer", it's free and approval is usually instant)

3. Copy `.env.example` to `.env` and paste in your key:
   ```
   cp .env.example .env
   ```

4. Run the server:
   ```
   npm run dev
   ```
   Server starts on http://localhost:3000

## Endpoints

### Discovery / Search (proxies TMDB)

- `GET /api/discover?type=movie&genre=28&year=2020&minRating=7&sortBy=popularity.desc`
  Filtered recommendations. `type` is `movie` or `tv`. `genre` is a TMDB genre ID
  (use `/api/genres` to look them up).

- `GET /api/search?q=inception&type=movie`
  Search by title.

- `GET /api/genres?type=movie`
  Returns the genre id/name list, useful for building filter UIs.

- `GET /api/media/:id?type=movie`
  Full details for one title.

### Watchlist (your own CRUD, file-backed)

- `GET /api/watchlist` — list everything. Supports `?watched=true` and `?genre=Action`.
- `POST /api/watchlist` — add an item. Body needs at least `{ tmdbId, title, type }`.
- `PATCH /api/watchlist/:id` — update fields, e.g. `{ "watched": true }`.
- `DELETE /api/watchlist/:id` — remove an item.

## Suggested next steps (to push your fundamentals further)

1. **Pagination**: TMDB discover results are paginated — wire up a `?page=` param.
2. **Input validation**: add stricter validation (e.g. with `zod` or `express-validator`)
   instead of manual checks.
3. **Swap storage**: replace `watchlistStore.js` with SQLite (via `better-sqlite3`)
   without changing the route files — good practice for separating concerns.
4. **Caching**: cache `/api/genres` responses in memory since genre lists rarely change.
5. **Rate limiting**: add `express-rate-limit` to protect your own API.
6. **Tests**: add a few integration tests with `supertest` for the watchlist routes.
7. **Auth**: add a simple API key or JWT layer so the watchlist is per-user.
