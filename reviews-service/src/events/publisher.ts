import { connect, type Channel, type ChannelModel } from "amqplib";

const QUEUE = "events";
const SOURCE = "reviews-service";

let channel: Channel | null = null;

// Verbindt met RabbitMQ; amqplib herstelt de verbinding zelf als die wegvalt.
export async function connectEventBus(url: string): Promise<void> {
  const connection = await connect(url, {
    recovery: {
      maxDelay: 5000,
      waitForConnect: false,
      async setup(model: ChannelModel) {
        channel = await model.createChannel();
        await channel.assertQueue(QUEUE, { durable: true });
        console.log("Verbonden met RabbitMQ");
      },
    },
  });
  connection.on("disconnect", () => {
    channel = null;
  });
  connection.on("error", () => {
    channel = null;
  });
}

// Stuurt een event terug naar de API-server via de gedeelde wachtrij.
export function publishEvent(type: string, data: object): void {
  if (!channel) {
    console.warn(`Event ${type} niet verstuurd: geen verbinding met RabbitMQ`);
    return;
  }
  const event = { type, source: SOURCE, data, timestamp: new Date().toISOString() };
  channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(event)), { persistent: true });
}
