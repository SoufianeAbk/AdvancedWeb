import { defineConfig } from "prisma/config";
import { databaseUrl } from "./src/data/database-url";

// Prisma-configuratie van de reviews-microservice.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: databaseUrl },
});
