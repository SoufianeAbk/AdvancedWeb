// Documentatie van de mail-service. De API Gateway toont die op zijn documentatiepagina.

export const mailDocs = [
  { method: "GET", path: "/health", access: "publiek", description: "Health check", responses: { 200: "Service draait" } },
  { method: "GET", path: "/docs", access: "publiek", description: "Deze documentatie", responses: { 200: "Lijst van routes" } },
  {
    method: "POST", path: "/mails", access: "X-API-Key", description: "Zet een mail in de wachtrij; versturen duurt enkele seconden (adressen op @fail.test mislukken). Enkel een admin-key mag ook een reference (kenmerk) meegeven",
    body: { to: "lezer@mail.be", subject: "Boektip", body: "Lees dit boek!" },
    responses: { 202: "Mail met status QUEUED (later event mail.sent of mail.failed)", 400: "Ongeldige invoer", 401: "Geen of ongeldige key", 403: "reference meegegeven zonder admin-key", 429: "Limiet van 30 requests per minuut" },
  },
  { method: "GET", path: "/mails?reference=", access: "X-API-Key", description: "Mails van deze key (admin-key: alle mails)", responses: { 200: "Lijst van mails", 401: "Geen of ongeldige key" } },
  { method: "GET", path: "/mails/:id", access: "X-API-Key", description: "Status van één mail: QUEUED, SENT of FAILED", responses: { 200: "Mail", 401: "Geen of ongeldige key", 404: "Niet gevonden" } },
  { method: "GET", path: "/keys", access: "admin-X-API-Key", description: "Alle API-keys (zonder geheime waarde)", responses: { 200: "Lijst van keys", 403: "Geen admin-key" } },
  {
    method: "POST", path: "/keys", access: "admin-X-API-Key", description: "Maak een API-key aan; de key wordt maar één keer getoond",
    body: { name: "Partner X" }, responses: { 201: "Nieuwe key", 400: "Ongeldige invoer", 403: "Geen admin-key" },
  },
  { method: "DELETE", path: "/keys/:id", access: "admin-X-API-Key", description: "Trek een API-key in", responses: { 204: "Ingetrokken", 400: "Eigen key", 403: "Geen admin-key", 404: "Niet gevonden" } },
];
