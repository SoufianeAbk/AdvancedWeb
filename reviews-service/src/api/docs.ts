// Documentatie van de reviews-service. De API Gateway toont die op zijn documentatiepagina.
// Alle /reviews-routes vragen de header X-Gateway-Key; schrijfacties ook X-User-Id, X-User-Name en X-User-Role.

const gatewayKey = "intern (X-Gateway-Key)";
const userHeaders = "intern (X-Gateway-Key en X-User-headers)";

export const reviewDocs = [
  { method: "GET", path: "/health", access: "intern", description: "Health check", responses: { 200: "Service draait" } },
  { method: "GET", path: "/docs", access: "intern", description: "Deze documentatie", responses: { 200: "Lijst van routes" } },
  { method: "GET", path: "/reviews?bookId=", access: gatewayKey, description: "Alle recensies, optioneel per boek", responses: { 200: "Lijst van recensies", 400: "Ongeldig bookId", 401: "Geen gateway-sleutel" } },
  { method: "GET", path: "/reviews/:id", access: gatewayKey, description: "Eén recensie", responses: { 200: "Recensie", 401: "Geen gateway-sleutel", 404: "Niet gevonden" } },
  {
    method: "POST", path: "/reviews", access: userHeaders, description: "Maak een recensie aan",
    body: { bookId: 1, rating: 4, comment: "Aanrader!" },
    responses: { 201: "Nieuwe recensie (event review.created)", 400: "Ongeldige invoer", 401: "Geen gateway-sleutel of gebruiker" },
  },
  {
    method: "PUT", path: "/reviews/:id", access: userHeaders, description: "Wijzig een recensie (eigenaar of admin)",
    body: { rating: 5, comment: "Nog beter" },
    responses: { 200: "Gewijzigde recensie (event review.updated)", 400: "Ongeldige invoer", 401: "Geen gateway-sleutel of gebruiker", 403: "Niet jouw recensie", 404: "Niet gevonden" },
  },
  {
    method: "DELETE", path: "/reviews/:id", access: userHeaders, description: "Verwijder een recensie (eigenaar of admin)",
    responses: { 204: "Verwijderd (event review.deleted)", 401: "Geen gateway-sleutel of gebruiker", 403: "Niet jouw recensie", 404: "Niet gevonden" },
  },
];
