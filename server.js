import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import discoverRoutes from "./routes/discover.js";
import watchlistRoutes from "./routes/watchlist.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Serve static frontend
app.use(express.static(path.join(__dirname, "public")));

// Simple request logger - useful for debugging while you build
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Keep a JSON endpoint describing API for developers
app.get("/api", (req, res) => {
  res.json({
    message: "Movie Recommendation API",
    endpoints: {
      discover: "GET /api/discover?type=movie&genre=28&year=2020&minRating=7",
      search: "GET /api/search?q=inception&type=movie",
      genres: "GET /api/genres?type=movie",
      mediaDetails: "GET /api/media/:id?type=movie",
      watchlist: {
        list: "GET /api/watchlist",
        add: "POST /api/watchlist",
        update: "PATCH /api/watchlist/:id",
        remove: "DELETE /api/watchlist/:id",
      },
    },
  });
});

app.use("/api", discoverRoutes);
app.use("/api/watchlist", watchlistRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`Movie recommender API running on http://localhost:${PORT}`);
});
