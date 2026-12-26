import { config } from "../config";
import { countEventsByType, createEvent, findRecentEvents } from "../data/event.repository";

export interface IncomingEvent {
  type: string;
  source: string;
  data?: unknown;
}

export interface ServiceDocs {
  name: string;
  baseUrl: string;
  routes: unknown[];
  error?: string;
}

type ServiceState = "online" | "offline";

export async function recordEvent(event: IncomingEvent): Promise<void> {
  await createEvent({ type: event.type, source: event.source, payload: JSON.stringify(event.data ?? {}) });
}

async function checkHealth(baseUrl: string): Promise<ServiceState> {
  try {
    const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(2000) });
    return response.ok ? "online" : "offline";
  } catch {
    return "offline";
  }
}

// Status van het platform: bereikbaarheid van de servers en de tellers van de teruggestuurde events.
export async function getStatus(eventBusOnline: boolean) {
  const [reviewsService, mailService, counts, recentEvents] = await Promise.all([
    checkHealth(config.reviewsServiceUrl),
    checkHealth(config.mailServiceUrl),
    countEventsByType(),
    findRecentEvents(10),
  ]);

  return {
    services: { reviewsService, mailService, rabbitmq: eventBusOnline ? "online" : "offline" },
    events: Object.fromEntries(counts.map((count) => [count.type, count._count._all])),
    recentEvents: recentEvents.map(({ type, source, receivedAt }) => ({ type, source, receivedAt })),
  };
}

// Haalt de routedocumentatie op die een microservice zelf publiceert.
export async function fetchServiceDocs(name: string, baseUrl: string): Promise<ServiceDocs> {
  try {
    const response = await fetch(`${baseUrl}/docs`, { signal: AbortSignal.timeout(2000) });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    return { name, baseUrl, routes: await response.json() };
  } catch {
    return { name, baseUrl, routes: [], error: "Documentatie niet beschikbaar: de service is offline" };
  }
}
