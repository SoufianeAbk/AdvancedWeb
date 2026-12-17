import { defineConfig } from "prisma/config";
import { databaseUrl } from "./src/data/database-url";

// Prisma-configuratie van de API-server.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: databaseUrl },
});
