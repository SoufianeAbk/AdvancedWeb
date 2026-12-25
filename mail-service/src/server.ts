import { config } from "./config";
import { createApp } from "./app";
import { ensureAdminKey } from "./business/api-key.service";
import { resumeQueuedMails } from "./business/mail.service";
import { connectEventBus } from "./events/publisher";

await ensureAdminKey(config.adminApiKey);
await connectEventBus(config.rabbitmqUrl);
await resumeQueuedMails();

createApp().listen(config.port, () => {
  console.log(`Mail-service draait op http://localhost:${config.port}`);
});
