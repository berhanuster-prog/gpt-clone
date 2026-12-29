import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { setupDatabase } from "./db/setup.js";
import mainRouter from "./src/api/main.routes.js";
import { errorHandler } from "./src/middleware/error-handler.js";
import cors from 'cors';

const app = express();
const port = process.env.PORT || 3000;
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let setup = null;
// Runs once. If the database was not reachable, the next request tries again.
const ensureDatabase = () => {
  setup ??= setupDatabase().catch((error) => {
    setup = null;
    throw error;
  });
  return setup;
};

// Open /health to see what is missing. It never shows passwords or keys.
app.get("/health", async (req, res) => {
  let database = "ok";
  try {
    await ensureDatabase();
  } catch (error) {
    database = `not connected (${error.code || "unknown error"})`;
  }
  const gemini = process.env.GEMINI_API_KEY ? "ok" : "GEMINI_API_KEY is missing";
  const ok = database === "ok" && gemini === "ok";
  res.status(ok ? 200 : 503).json({ status: ok ? "ok" : "problem", database, gemini });
});

app.use(
  "/api",
  async (req, res, next) => {
    await ensureDatabase();
    next();
  },
  mainRouter,
);

// Serves the built frontend when it has been copied into backend/public
app.use(express.static(publicDir));

app.use(errorHandler);

app.listen(port, (err) => {
  if (err) {
    console.error("Error starting server", err);
    process.exit(1);
  }
  console.log(`Server is running on port ${port}`);

  ensureDatabase()
    .then(() => console.log("Connected to the database"))
    .catch((error) => console.error("Error connecting to the database", error));
  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is missing, so questions cannot be answered.");
  }
});

export default app;
