import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

const services = ["api-server", "reviews-service", "mail-service"];

// Maakt voor elke testrun lege test-databases aan met het actuele schema.
export default function setup(): void {
  for (const service of services) {
    rmSync(`${service}/prisma/test.db`, { force: true });
  }
  execSync("npm run db:push", {
    env: { ...process.env, DB_NAME: "test.db", PRISMA_HIDE_UPDATE_MESSAGE: "1" },
    stdio: "ignore",
  });
}
