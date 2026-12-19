import path from "node:path";

// De reviews-service heeft een eigen SQLite-bestand in zijn eigen prisma-map.
// Tests gebruiken via DB_NAME een aparte database (test.db).
const file = path.join(import.meta.dirname, "..", "..", "prisma", process.env.DB_NAME ?? "dev.db");

export const databaseUrl = `file:${file.replaceAll("\\", "/")}`;
