import { config } from "./config";
import { createApp } from "./app";
import { connectEventBus } from "./events/publisher";

await connectEventBus(config.rabbitmqUrl);

createApp().listen(config.port, () => {
  console.log(`Reviews-service draait op http://localhost:${config.port}`);
});
