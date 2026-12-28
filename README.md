# AdvancedWeb – Bibliotheekplatform

Een bibliotheekplatform gebouwd met **Node.js, Express en TypeScript**. Bezoekers bekijken boeken en recensies, ingelogde gebruikers schrijven recensies en mailen boektips naar vrienden, en beheerders beheren de boeken en de API-keys van de mail-service.

Het project bestaat uit drie servers:

| Server | Poort | Rol |
| --- | --- | --- |
| **API-server** (`api-server/`) | 3000 | Front-end (`public/`) en API Gateway met data-, business- en API-laag |
| **Reviews-service** (`reviews-service/`) | 3001 | Interne microservice met een volledige CRUD voor recensies, bereikbaar via een proxy |
| **Mail-service** (`mail-service/`) | 3002 | Zelfgebouwde externe API die mails verstuurt (een lange taak), beveiligd met `X-API-Key` |

Daarnaast draait **RabbitMQ** (via Docker) voor de events van de microservices naar de API-server.

Elke server is een apart npm-project met een eigen `package.json`, database en `Dockerfile`, en kan dus apart gebouwd en uitgerold worden.

> **Het versturen van mails is gesimuleerd:** er gaat geen echte e-mail de deur uit. De mail-service wacht enkele seconden en zet de status dan op `SENT`, of op `FAILED` voor adressen op `@fail.test`. Zo kan je de lange taak testen zonder mailserver.

```
Browser ──► API-server :3000 (front-end + API Gateway) ──► SQLite: gebruikers, boeken, events
                │ proxy                 │ fetch + X-API-Key             ▲
                ▼                       ▼                               │ leest events
        reviews-service :3001    mail-service :3002                     │
        SQLite: recensies        SQLite: mails, API-keys                │
                │                       │                               │
                └──── events ──────────►┴──► RabbitMQ (queue "events") ─┘
```

## Vereisten

- [Node.js](https://nodejs.org) 22 (vanaf 22.15), 24, of 26 en hoger (ontwikkeld met Node 26) en npm
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) voor RabbitMQ en voor `npm run build`

## Installeren en opstarten

```bash
npm install     # installeert ook de drie servers en genereert hun Prisma-clients
npm run run     # start RabbitMQ (Docker) en daarna de drie servers
```

Open daarna **http://localhost:3000**.

`npm run run` doet het volgende:

1. `docker compose up -d rabbitmq` start RabbitMQ (beheerpagina op http://localhost:15672, login `guest` / `guest`).
2. `concurrently` start de API-server, de reviews-service en de mail-service in één terminal.
3. Elke server maakt of actualiseert bij het starten zijn eigen SQLite-database (`prisma db push`).

Bij de eerste start wordt automatisch een beheerder aangemaakt en worden enkele voorbeeldboeken toegevoegd:

| E-mailadres | Wachtwoord | Rol |
| --- | --- | --- |
| `admin@bibliotheek.be` | `Admin123!` | ADMIN |

Een gewone gebruiker maak je zelf aan via **Account → Registreren**.

> Zonder Docker kan je de servers ook starten met `npm start`. Alles werkt dan behalve de events: de statuspagina toont RabbitMQ als *offline* en de tellers blijven op 0.

### Configuratie (optioneel)

Alle instellingen hebben een standaardwaarde. Wil je iets aanpassen, kopieer dan `.env.example` naar `.env`. Dat bestand geldt ook voor `docker compose up`; alleen de poorten en de adressen van de servers liggen binnen Docker vast. De belangrijkste variabelen:

| Variabele | Standaard | Betekenis |
| --- | --- | --- |
| `JWT_SECRET` | `verander-dit-geheim` | Geheim om de JWT-tokens te ondertekenen |
| `MAIL_SERVICE_API_KEY` | `gateway-admin-key` | Admin-API-key waarmee de API-server de mail-service aanspreekt |
| `GATEWAY_KEY` | `intern-gateway-geheim` | Gedeelde sleutel tussen de API-server en de reviews-service |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | zie tabel hierboven | Beheerder die bij het opstarten wordt aangemaakt |
| `MAIL_DELAY_MS` | `3000` | Hoe lang het versturen van één mail duurt |
| `RABBITMQ_URL` | `amqp://localhost:5672` | Adres van RabbitMQ |

## Scripts

| Script | Wat het doet |
| --- | --- |
| `npm run run` | Start RabbitMQ en alle servers |
| `npm start` | Start de drie servers (zonder Docker) |
| `npm test` | Voert alle unit-, integratie- en contracttests uit |
| `npm run build` | Maakt de Docker-images `advancedweb-api`, `advancedweb-reviews` en `advancedweb-mail` |
| `npm run typecheck` | Controleert alle TypeScript-code |

## Wat doet de service?

De front-end (pure HTML, CSS en JavaScript in `api-server/public`) spreekt alle API's aan met `fetch`. Rechts (of onderaan op een smal scherm) toont het paneel **Laatste API-call** de methode, de URL, de statuscode en het JSON-antwoord van elke call. Fouten verschijnen als rode melding, inclusief de validatiedetails van de API.

| Tab | Functionaliteit | Wie |
| --- | --- | --- |
| Boeken | Zoeken op titel of auteur en de details van een boek bekijken; boeken toevoegen, wijzigen en verwijderen | iedereen / beheerder |
| Recensies | Recensies per boek lezen en de details van een recensie bekijken; schrijven, wijzigen en verwijderen (via de reviews-microservice) | iedereen / ingelogd / eigenaar of beheerder |
| Boektip mailen | Een boek per mail aanraden; de status volgt live van `QUEUED` naar `SENT` of `FAILED` | ingelogd |
| Status | Bereikbaarheid van de servers en tellers van de ontvangen events (verstuurde mails, recensies …) | iedereen |
| API-keys | API-keys van de mail-service aanmaken, bekijken en intrekken | beheerder |
| Documentatie | Alle routes van de gateway en van beide microservices | iedereen |
| Account | Registreren, inloggen, profiel en uitloggen | iedereen |

### Routes van de API Gateway

De volledige documentatie (met voorbeeld-body's en alle statuscodes) staat in de tab **Documentatie** en op `GET /api/docs`. Die pagina haalt ook de documentatie op die de reviews-service en de mail-service zelf publiceren.

| Methode | Route | Toegang | Achter de schermen |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | publiek | |
| POST | `/api/auth/login` | publiek | |
| GET | `/api/auth/me` | ingelogd | |
| GET | `/api/books?search=` | publiek | |
| GET | `/api/books/:id` | publiek | |
| POST | `/api/books` | beheerder | |
| PUT | `/api/books/:id` | beheerder | |
| DELETE | `/api/books/:id` | beheerder | |
| GET | `/api/reviews?bookId=` | publiek | proxy → reviews-service |
| GET | `/api/reviews/:id` | publiek | proxy → reviews-service |
| POST | `/api/reviews` | ingelogd | proxy → reviews-service |
| PUT | `/api/reviews/:id` | eigenaar of beheerder | proxy → reviews-service |
| DELETE | `/api/reviews/:id` | eigenaar of beheerder | proxy → reviews-service |
| POST | `/api/mails` | ingelogd | fetch → mail-service (202 Accepted) |
| GET | `/api/mails` | ingelogd | fetch → mail-service |
| GET | `/api/mails/:id` | ingelogd | fetch → mail-service |
| GET | `/api/keys` | beheerder | fetch → mail-service |
| POST | `/api/keys` | beheerder | fetch → mail-service |
| DELETE | `/api/keys/:id` | beheerder | fetch → mail-service |
| GET | `/api/status` | publiek | health checks + events |
| GET | `/api/docs` | publiek | documentatie van alle servers |

## Hoe testen?

### Automatische tests

```bash
npm test
```

De tests draaien op aparte test-databases (`prisma/test.db`) die bij elke testrun opnieuw worden aangemaakt, dus je eigen data blijft onaangeroerd.

| Bestand | Soort | Wat wordt getest |
| --- | --- | --- |
| `api-server/tests/unit/auth.service.test.ts` | unit | wachtwoord strippen, JWT aanmaken en controleren |
| `api-server/tests/unit/book.service.test.ts` | unit | tijdstempels strippen, dubbel ISBN (409) met gemockte datalaag |
| `api-server/tests/unit/middleware.test.ts` | unit | authenticatie (401), autorisatie (403), validatie (400), id-controle |
| `api-server/tests/unit/mail-client.test.ts` | unit | `fetch` naar de mail-service: X-API-Key, 503, 504, 404, 502 en contractcontrole |
| `api-server/tests/integration/api.test.ts` | integratie | `/api/auth/register` (ook twee keer tegelijk), `/api/auth/login`, `/api/auth/me`, de volledige `/api/books`-flow, 413 bij een te grote body en 404 voor een recensie over een onbestaand boek |
| `reviews-service/tests/review.service.test.ts` | unit | volledige CRUD van de microservice, events en eigenaarschap |
| `reviews-service/tests/publisher.test.ts` | unit | events worden bewaard en alsnog verstuurd als RabbitMQ weg was |
| `reviews-service/tests/gateway-key.test.ts` | integratie | de reviews-service weigert requests die niet van de gateway komen (401) |
| `mail-service/tests/contract.test.ts` | contract | de mail-service antwoordt volgens het contract van de API-server |

### Manueel testen via de front-end

1. Open http://localhost:3000 en kijk in **Documentatie** welke routes er zijn.
2. Log in **Account** in met een fout wachtwoord: je krijgt een rode melding en in het paneel de 401 van de API.
3. Registreer een gebruiker in **Account**, schrijf een recensie in **Recensies** en pas ze aan. De knop **Details** (bij boeken en recensies) haalt dat ene item op via `GET /api/books/:id` of `GET /api/reviews/:id`.
4. Mail in **Boektip mailen** een boek naar `iemand@mail.be` (wordt `SENT`) en naar `iemand@fail.test` (wordt `FAILED`).
5. Bekijk in **Status** dat de tellers *Mails verstuurd*, *Mails mislukt* en *Recensies geschreven* zijn opgehoogd door de events.
6. Log in als beheerder, maak in **API-keys** een nieuwe key aan en gebruik die hieronder rechtstreeks op de mail-service.
7. Stuur een formulier met foute waarden (bv. een ISBN met letters) en bekijk de validatiefout.

### De externe mail-service rechtstreeks aanspreken (PowerShell)

Elke request naar de mail-service heeft een `X-API-Key` nodig. Gebruik de admin-key uit de configuratie of een key die je in de tab **API-keys** hebt aangemaakt.

```powershell
$headers = @{ "X-API-Key" = "gateway-admin-key" }

# Mail in de wachtrij zetten: antwoordt meteen met 202 en status QUEUED
Invoke-RestMethod -Method Post -Uri http://localhost:3002/mails -Headers $headers -ContentType "application/json" -Body '{"to":"lezer@mail.be","subject":"Test","body":"Hallo!"}'

# Enkele seconden later: status SENT
Invoke-RestMethod -Uri http://localhost:3002/mails/1 -Headers $headers

# Zonder of met een foute key: 401
Invoke-RestMethod -Uri http://localhost:3002/mails
```

## Ontwerpkeuzes

### Lagen

Elke server is opgesplitst in dezelfde mappen:

- `data/` – Prisma-client en repositories: enkel databasetoegang.
- `business/` – de logica: regels, rechten, aanroepen van andere services en het **strippen van onnodige data** (wachtwoord-hash van gebruikers, tijdstempels van boeken, de hash van API-keys, de inhoud van mails …).
- `api/` – Express-routes, middleware, validatie (zod) en documentatie.
- `events/` – RabbitMQ: de microservices publiceren, de API-server leest.

### Authenticatie en autorisatie

Na registreren of inloggen krijgt de gebruiker een **JWT** (2 uur geldig) die de front-end meestuurt in de header `Authorization: Bearer …`. De middleware `authenticate` controleert de token, `requireRole("ADMIN")` controleert de rol. Recensies mag enkel de schrijver of een beheerder aanpassen; die controle doet de reviews-service op basis van de gebruiker die de gateway meestuurt in de headers `X-User-Id`, `X-User-Name` en `X-User-Role`. De gateway verwijdert die headers altijd eerst, zodat een client ze niet kan vervalsen.

De reviews-service aanvaardt die headers alleen van de gateway: elke request naar `/reviews` moet de gedeelde sleutel `X-Gateway-Key` bevatten, anders volgt 401. Rechtstreeks op poort 3001 kan niemand zich dus als beheerder voordoen. Kies buiten je eigen computer een eigen `GATEWAY_KEY` en `JWT_SECRET`.

Bij een nieuwe recensie controleert de gateway eerst of het boek bestaat (anders 404), omdat de boeken in zijn database staan.

### Rate limiting

| Limiet | Waar | Waarom |
| --- | --- | --- |
| 300 requests per 15 minuten per IP | hele API Gateway | beschermt tegen overbelasting en scraping |
| 10 mislukte pogingen per 15 minuten per IP | inloggen en registreren | tegen brute-force-aanvallen; geslaagde logins tellen niet mee |
| 5 mails per minuut per gebruiker | `POST /api/mails` | mails versturen is een zware taak en mag niet misbruikt worden voor spam |
| 30 requests per minuut per API-key | mail-service | elke externe klant krijgt een eerlijk deel; admin-keys zoals die van de gateway zijn vrijgesteld omdat de gateway zelf per gebruiker limiteert |

### Microservices en events

- De **reviews-service** wordt via `http-proxy-middleware` aangesproken. Ze heeft een eigen map, `package.json`, `Dockerfile`, server en database, en kan dus apart gedeployd worden door een ander team.
- De **mail-service** wordt met `fetch` aangesproken (met een time-out van 5 seconden). Ze antwoordt meteen met **202 Accepted** en verstuurt de mail op de achtergrond. De API-server vertaalt fouten: niet bereikbaar → 503, te traag → 504, serverfout of ongeldig antwoord → 502.
- Beide services sturen events naar de RabbitMQ-queue `events`: `review.created`, `review.updated`, `review.deleted`, `mail.sent` en `mail.failed`. De API-server leest ze, valideert ze en bewaart ze in zijn eigen database. `GET /api/status` telt ze per type.
- Is RabbitMQ even onbereikbaar, dan bewaart de service het event en verstuurt ze het zodra de verbinding terug is; het verdwijnt pas als RabbitMQ de ontvangst bevestigt. Die wachtrij zit in het geheugen: herstart je de service tijdens de uitval, dan zijn die events weg.
- Elke server heeft een eigen SQLite-bestand (`<server>/prisma/dev.db`): zo gebruikt elke service een apart deel van de database.

### API-keys

De mail-service bewaart enkel een SHA-256-hash en een herkenbaar prefix van elke key. De volledige key wordt maar één keer getoond, bij het aanmaken. Admin-keys mogen keys beheren, gewone keys enkel mails versturen en hun eigen mails opvragen. Enkel een admin-key mag een `reference` meegeven: daarmee koppelt de API-server een mail aan een gebruiker, en zo kan een klant niets in iemands lijst plaatsen. Een ingetrokken key geeft meteen 401.

## Docker

```bash
npm run build          # maakt de drie images
docker compose up      # start RabbitMQ en de drie containers samen
```

Elke server heeft een eigen image dat volledig vanuit zijn eigen map gebouwd wordt, bv. `docker build -t advancedweb-reviews reviews-service`. Poort 3000 (front-end en gateway) en 3002 (externe mail-service) worden opengezet. De reviews-service blijft intern.

## Mapstructuur

```
├── api-server/
│   ├── prisma/schema.prisma       # User, Book, Event
│   ├── public/                    # front-end (HTML, CSS, JS)
│   ├── src/
│   │   ├── api/                   # routes, middleware, schema's, documentatie
│   │   ├── business/              # services, mail-client en contract
│   │   ├── data/                  # Prisma en repositories
│   │   ├── events/consumer.ts     # leest events uit RabbitMQ
│   │   ├── app.ts                 # Express-app
│   │   └── server.ts              # opstarten
│   ├── tests/                     # unit- en integratietests
│   ├── Dockerfile
│   └── package.json               # eigen dependencies
├── reviews-service/               # interne microservice (zelfde opbouw)
├── mail-service/                  # externe API (zelfde opbouw)
├── docker-compose.yml             # RabbitMQ + de drie images
└── package.json                   # scripts voor het hele project en de testtools
```
