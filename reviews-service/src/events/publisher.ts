import { connect, type ChannelModel, type ConfirmChannel } from "amqplib";

const QUEUE = "events";
const SOURCE = "reviews-service";

let channel: ConfirmChannel | null = null;
// Elk event blijft hier tot RabbitMQ de ontvangst bevestigt, zodat er bij een uitval niets verloren gaat.
const unconfirmed = new Set<Buffer>();

function send(message: Buffer): void {
  try {
    channel?.sendToQueue(QUEUE, message, { persistent: true }, (error) => {
      if (!error) unconfirmed.delete(message);
    });
  } catch {
    // Het kanaal sloot net: het event blijft bewaard en gaat mee na het herverbinden.
  }
}

// Verbindt met RabbitMQ; amqplib herstelt de verbinding zelf als die wegvalt.
export async function connectEventBus(url: string): Promise<void> {
  const connection = await connect(url, {
    recovery: {
      maxDelay: 5000,
      waitForConnect: false,
      async setup(model: ChannelModel) {
        const opened = await model.createConfirmChannel();
        await opened.assertQueue(QUEUE, { durable: true });
        channel = opened;
        unconfirmed.forEach(send);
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
  const event = { type, source: SOURCE, data, timestamp: new Date().toISOString() };
  const message = Buffer.from(JSON.stringify(event));
  unconfirmed.add(message);
  if (!channel) console.warn(`Event ${type} wacht tot RabbitMQ bereikbaar is`);
  send(message);
}
