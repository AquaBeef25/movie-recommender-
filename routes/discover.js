import { Router } from "express";
import { searchMedia, discoverMedia, getGenres, getMediaDetails } from "../utils/tmdb.js";

const router = Router();

/**
 * GET /api/discover?type=movie&genre=28&year=2020&minRating=7&sortBy=popularity.desc
 * Filtered recommendations using TMDB's discover endpoint.
 */
router.get("/discover", async (req, res, next) => {
  try {
    const { type, genre, year, minRating, sortBy } = req.query;

    const data = await discoverMedia({
      type,
      genreId: genre,
      year,
      minRating,
      sortBy,
    });

    res.json({
      count: data.results?.length || 0,
      page: data.page,
      totalPages: data.total_pages,
      results: data.results,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/search?q=inception&type=movie
 */
router.get("/search", async (req, res, next) => {
  try {
    const { q, type } = req.query;

    if (!q) {
      return res.status(400).json({ error: "Query param 'q' is required" });
    }

    const data = await searchMedia(q, type);
    res.json({
      count: data.results?.length || 0,
      results: data.results,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/genres?type=movie
 * Useful for the client to build genre filter dropdowns.
 */
router.get("/genres", async (req, res, next) => {
  try {
    const { type } = req.query;
    const data = await getGenres(type);
    res.json(data.genres);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/media/:id?type=movie
 */
router.get("/media/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type } = req.query;
    const data = await getMediaDetails(id, type);
    res.json(data);
  } catch (err) {
    next(err);
  }
});



export default router;
