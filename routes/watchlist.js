import { Router } from "express";
import {
  readWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  updateWatchlistItem,
} from "../utils/watchlistStore.js";

const router = Router();

/**
 * GET /api/watchlist
 * Supports optional filtering: ?watched=true&genre=Action
 */
router.get("/", async (req, res, next) => {
  try {
    let list = await readWatchlist();
    const { watched, genre } = req.query;

    if (watched !== undefined) {
      const wantWatched = watched === "true";
      list = list.filter((item) => item.watched === wantWatched);
    }

    if (genre) {
      list = list.filter((item) =>
        (item.genres || []).some((g) => g.toLowerCase() === genre.toLowerCase())
      );
    }

    res.json({ count: list.length, results: list });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/watchlist
 * Body: { tmdbId, title, type, genres, rating, releaseYear, posterPath }
 */
router.post("/", async (req, res, next) => {
  try {
    const { tmdbId, title, type } = req.body;

    if (!tmdbId || !title || !type) {
      return res.status(400).json({
        error: "tmdbId, title, and type are required fields",
      });
    }

    const entry = await addToWatchlist(req.body);
    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/watchlist/:id
 * Body: any fields to update, e.g. { watched: true }
 */
router.patch("/:id", async (req, res, next) => {
  try {
    const updated = await updateWatchlistItem(req.params.id, req.body);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/watchlist/:id
 */
router.delete("/:id", async (req, res, next) => {
  try {
    await removeFromWatchlist(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
