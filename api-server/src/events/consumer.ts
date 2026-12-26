import { connect, type ChannelModel, type ConsumeMessage } from "amqplib";
import { z } from "zod";
import { recordEvent } from "../business/system.service";

const QUEUE = "events";

const eventSchema = z.object({
  type: z.string().min(1),
  source: z.string().min(1),
  data: z.unknown(),
});

let online = false;

export function isEventBusOnline(): boolean {
  return online;
}

// Leest de events die de microservices via RabbitMQ terugsturen en bewaart ze.
// amqplib herstelt zelf de verbinding als RabbitMQ (nog) niet bereikbaar is.
export async function startEventConsumer(url: string): Promise<void> {
  const connection = await connect(url, {
    recovery: {
      maxDelay: 5000,
      waitForConnect: false,
      async setup(model: ChannelModel) {
        const channel = await model.createChannel();
        await channel.assertQueue(QUEUE, { durable: true });
        await channel.consume(QUEUE, async (message: ConsumeMessage | null) => {
          if (!message) return;
          try {
            await recordEvent(eventSchema.parse(JSON.parse(message.content.toString())));
            channel.ack(message);
          } catch (error) {
            // Ongeldige of onverwerkbare events worden uit de wachtrij gehaald.
            console.warn(`Event genegeerd: ${(error as Error).message}`);
            channel.nack(message, false, false);
          }
        });
        online = true;
        console.log("Verbonden met RabbitMQ: events worden ingelezen");
      },
    },
  });

  connection.on("disconnect", () => {
    online = false;
  });
  connection.on("error", () => {
    online = false;
  });
}
