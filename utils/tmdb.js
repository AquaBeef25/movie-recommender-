import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const BASE_URL = "https://api.themoviedb.org/3";
const API_KEY = process.env.TMDB_API_KEY;

if (!API_KEY || API_KEY === "your_api_key_here") {
  console.warn(
    "[tmdb] WARNING: TMDB_API_KEY is not set. Add it to your .env file. " +
    "Get a free key at https://www.themoviedb.org/settings/api"
  );
}

/**
 * Generic TMDB request helper.
 * @param {string} endpoint - e.g. "/discover/movie"
 * @param {Object} params - query params to append
 */
async function tmdbRequest(endpoint, params = {}) {
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.set("api_key", API_KEY);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  }

  const response = await fetch(url);

  if (!response.ok) {
    const body = await response.text();
    const error = new Error(`TMDB request failed: ${response.status} ${response.statusText}`);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return response.json();
}

/**
 * Search movies/TV shows by title.
 */
export async function searchMedia(query, type = "movie") {
  const endpoint = type === "tv" ? "/search/tv" : "/search/movie";
  return tmdbRequest(endpoint, { query });
}

/**
 * Discover movies/TV with filters: genre, year, min rating, sort order.
 */
export async function discoverMedia({ type = "movie", genreId, year, minRating, sortBy } = {}) {
  const endpoint = type === "tv" ? "/discover/tv" : "/discover/movie";

  const params = {
    with_genres: genreId,
    "vote_average.gte": minRating,
    sort_by: sortBy || "popularity.desc",
  };

  // Movies use primary_release_year, TV uses first_air_date_year
  if (year) {
    params[type === "tv" ? "first_air_date_year" : "primary_release_year"] = year;
  }

  return tmdbRequest(endpoint, params);
}

/**
 * Get full genre list (used to map genre names <-> ids for filtering).
 */
export async function getGenres(type = "movie") {
  const endpoint = type === "tv" ? "/genre/tv/list" : "/genre/movie/list";
  return tmdbRequest(endpoint);
}

/**
 * Get full details for a single movie/show by TMDB id.
 */
export async function getMediaDetails(id, type = "movie") {
  const endpoint = type === "tv" ? `/tv/${id}` : `/movie/${id}`;
  return tmdbRequest(endpoint);
}
