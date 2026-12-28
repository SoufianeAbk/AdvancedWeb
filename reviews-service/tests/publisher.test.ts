import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { connectEventBus, publishEvent } from "../src/events/publisher";

// Unittest van de publisher met een nagebootste RabbitMQ: geen enkel event mag verloren gaan.
const broker = vi.hoisted(() => ({
  setup: async (_model: unknown): Promise<void> => {},
  disconnect: (): void => {},
  received: [] as string[],
  refuse: false,
}));

vi.mock("amqplib", () => ({
  connect: async (_url: string, options: { recovery: { setup: typeof broker.setup } }) => {
    broker.setup = options.recovery.setup;
    return {
      on: (event: string, handler: () => void) => {
        if (event === "disconnect") broker.disconnect = handler;
      },
    };
  },
}));

// Bij elke (her)verbinding roept amqplib de setup van de publisher opnieuw aan.
function reconnect() {
  return broker.setup({
    createConfirmChannel: async () => ({
      assertQueue: async () => {},
      sendToQueue: (_queue: string, message: Buffer, _options: object, confirm: (error: Error | null) => void) => {
        if (!broker.refuse) broker.received.push(JSON.parse(message.toString()).type);
        confirm(broker.refuse ? new Error("niet bevestigd") : null);
      },
    }),
  });
}

describe("publisher", () => {
  beforeAll(() => connectEventBus("amqp://test"));
  beforeEach(() => {
    broker.received.length = 0;
  });

  it("bewaart een event tot RabbitMQ bereikbaar is en verstuurt het dan één keer", async () => {
    publishEvent("review.created", {});
    expect(broker.received).toEqual([]);

    await reconnect();
    await reconnect();
    expect(broker.received).toEqual(["review.created"]);
  });

  it("verstuurt opnieuw na een uitval of een niet-bevestigd bericht", async () => {
    broker.refuse = true;
    publishEvent("review.updated", {});
    broker.disconnect();
    publishEvent("review.deleted", {});

    broker.refuse = false;
    await reconnect();
    expect(broker.received).toEqual(["review.updated", "review.deleted"]);
  });
});
