import { readFile, writeFile } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "watchlist.json");

/**
 * Ensures the data file exists before reading/writing.
 */
async function ensureDataFile() {
  if (!existsSync(DATA_FILE)) {
    await writeFile(DATA_FILE, JSON.stringify([], null, 2));
  }
}

export async function readWatchlist() {
  await ensureDataFile();
  const raw = await readFile(DATA_FILE, "utf-8");
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function writeWatchlist(list) {
  await writeFile(DATA_FILE, JSON.stringify(list, null, 2));
}

export async function addToWatchlist(item) {
  const list = await readWatchlist();

  const alreadyExists = list.some(
    (entry) => entry.tmdbId === item.tmdbId && entry.type === item.type
  );
  if (alreadyExists) {
    const err = new Error("Item already in watchlist");
    err.status = 409;
    throw err;
  }

  const newEntry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    addedAt: new Date().toISOString(),
    watched: false,
    ...item,
  };

  list.push(newEntry);
  await writeWatchlist(list);
  return newEntry;
}

export async function removeFromWatchlist(id) {
  const list = await readWatchlist();
  const filtered = list.filter((entry) => entry.id !== id);

  if (filtered.length === list.length) {
    const err = new Error("Watchlist item not found");
    err.status = 404;
    throw err;
  }

  await writeWatchlist(filtered);
  return true;
}

export async function updateWatchlistItem(id, updates) {
  const list = await readWatchlist();
  const index = list.findIndex((entry) => entry.id === id);

  if (index === -1) {
    const err = new Error("Watchlist item not found");
    err.status = 404;
    throw err;
  }

  list[index] = { ...list[index], ...updates };
  await writeWatchlist(list);
  return list[index];
}
