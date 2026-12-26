import { config } from "./config";
import { createApp } from "./app";
import { ensureAdmin } from "./business/auth.service";
import { ensureSampleBooks } from "./business/book.service";
import { startEventConsumer } from "./events/consumer";

await ensureAdmin(config.adminEmail, config.adminPassword);
await ensureSampleBooks();
await startEventConsumer(config.rabbitmqUrl);

createApp().listen(config.port, () => {
  console.log(`API-server en front-end draaien op http://localhost:${config.port}`);
});
