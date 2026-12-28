// Documentatie van alle routes van de API Gateway.
// De microservices publiceren hun eigen documentatie op GET /docs.

export interface RouteDoc {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  access: string;
  description: string;
  body?: Record<string, unknown>;
  responses: Record<number, string>;
}

const bookExample = { title: "Dune", author: "Frank Herbert", year: 1965, isbn: "9780441172719", description: "Sciencefiction" };

export const gatewayDocs: RouteDoc[] = [
  {
    method: "POST", path: "/api/auth/register", access: "publiek", description: "Registreer een nieuwe gebruiker",
    body: { name: "Jan", email: "jan@mail.be", password: "Wachtwoord1" },
    responses: { 201: "Gebruiker en JWT-token", 400: "Ongeldige invoer", 409: "E-mailadres al in gebruik", 429: "Te veel pogingen" },
  },
  {
    method: "POST", path: "/api/auth/login", access: "publiek", description: "Log in en ontvang een JWT-token",
    body: { email: "jan@mail.be", password: "Wachtwoord1" },
    responses: { 200: "Gebruiker en JWT-token", 400: "Ongeldige invoer", 401: "Foute gegevens", 429: "Te veel mislukte pogingen" },
  },
  { method: "GET", path: "/api/auth/me", access: "ingelogd", description: "Profiel van de ingelogde gebruiker", responses: { 200: "Gebruiker", 401: "Niet ingelogd" } },
  { method: "GET", path: "/api/books?search=", access: "publiek", description: "Lijst van boeken, optioneel gefilterd op titel of auteur", responses: { 200: "Lijst van boeken" } },
  { method: "GET", path: "/api/books/:id", access: "publiek", description: "Eén boek", responses: { 200: "Boek", 400: "Ongeldig id", 404: "Niet gevonden" } },
  {
    method: "POST", path: "/api/books", access: "admin", description: "Voeg een boek toe", body: bookExample,
    responses: { 201: "Nieuw boek", 400: "Ongeldige invoer", 401: "Niet ingelogd", 403: "Geen beheerder", 409: "ISBN bestaat al" },
  },
  {
    method: "PUT", path: "/api/books/:id", access: "admin", description: "Wijzig een boek", body: bookExample,
    responses: { 200: "Gewijzigd boek", 400: "Ongeldige invoer", 401: "Niet ingelogd", 403: "Geen beheerder", 404: "Niet gevonden" },
  },
  { method: "DELETE", path: "/api/books/:id", access: "admin", description: "Verwijder een boek", responses: { 204: "Verwijderd", 401: "Niet ingelogd", 403: "Geen beheerder", 404: "Niet gevonden" } },
  { method: "GET", path: "/api/reviews?bookId=", access: "publiek", description: "Recensies (proxy naar de reviews-service)", responses: { 200: "Lijst van recensies", 503: "Reviews-service offline" } },
  { method: "GET", path: "/api/reviews/:id", access: "publiek", description: "Eén recensie (proxy)", responses: { 200: "Recensie", 404: "Niet gevonden" } },
  {
    method: "POST", path: "/api/reviews", access: "ingelogd", description: "Schrijf een recensie (proxy)",
    body: { bookId: 1, rating: 4, comment: "Aanrader!" }, responses: { 201: "Nieuwe recensie", 400: "Ongeldige invoer", 401: "Niet ingelogd", 404: "Boek niet gevonden" },
  },
  {
    method: "PUT", path: "/api/reviews/:id", access: "eigenaar of admin", description: "Wijzig een recensie (proxy)",
    body: { rating: 5, comment: "Nog beter bij herlezen" }, responses: { 200: "Gewijzigde recensie", 401: "Niet ingelogd", 403: "Niet jouw recensie", 404: "Niet gevonden" },
  },
  { method: "DELETE", path: "/api/reviews/:id", access: "eigenaar of admin", description: "Verwijder een recensie (proxy)", responses: { 204: "Verwijderd", 401: "Niet ingelogd", 403: "Niet jouw recensie", 404: "Niet gevonden" } },
  {
    method: "POST", path: "/api/mails", access: "ingelogd", description: "Mail een boektip via de externe mail-service (wordt op de achtergrond verstuurd)",
    body: { bookId: 1, to: "vriend@mail.be", message: "Lees dit zeker!" },
    responses: { 202: "Mail in de wachtrij", 400: "Ongeldige invoer", 401: "Niet ingelogd", 404: "Boek niet gevonden", 429: "Max. 5 mails per minuut", 503: "Mail-service offline", 504: "Mail-service te traag" },
  },
  { method: "GET", path: "/api/mails", access: "ingelogd", description: "Je eigen verstuurde mails met hun status", responses: { 200: "Lijst van mails", 401: "Niet ingelogd" } },
  { method: "GET", path: "/api/mails/:id", access: "ingelogd", description: "Status van één mail (QUEUED, SENT of FAILED)", responses: { 200: "Mail", 401: "Niet ingelogd", 404: "Niet gevonden" } },
  { method: "GET", path: "/api/keys", access: "admin", description: "Alle API-keys van de mail-service", responses: { 200: "Lijst van keys", 403: "Geen beheerder" } },
  { method: "POST", path: "/api/keys", access: "admin", description: "Maak een nieuwe API-key aan (de key is maar één keer zichtbaar)", body: { name: "Partner X" }, responses: { 201: "Nieuwe key", 400: "Ongeldige invoer", 403: "Geen beheerder" } },
  { method: "DELETE", path: "/api/keys/:id", access: "admin", description: "Trek een API-key in", responses: { 204: "Ingetrokken", 400: "Eigen key", 403: "Geen beheerder", 404: "Niet gevonden" } },
  { method: "GET", path: "/api/status", access: "publiek", description: "Status van de servers en tellers van de ontvangen events", responses: { 200: "Status" } },
  { method: "GET", path: "/api/docs", access: "publiek", description: "Deze documentatie, aangevuld met die van de microservices", responses: { 200: "Documentatie" } },
];
