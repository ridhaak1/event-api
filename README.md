# Events API

REST API om interne opleidingen en teamevents te plannen, en medewerkers in te schrijven.

**Stack:** Node.js + TypeScript · Fastify · Drizzle ORM · PostgreSQL (Supabase) · Zod

## Opstarten

```bash
npm install
cp .env.example .env     # vul DATABASE_URL in (Supabase: Session pooler, poort 5432)
npm run db:migrate       # tabellen aanmaken
npm run db:seed          # testdata (⚠️ wist eerst alle data)
npm run dev              # http://localhost:3000/health
npm run typecheck        # TypeScript-controle
```
**Testen:** `npm run db:seed` print de ids van de testdata. Plak die regels in Git Bash en volg het testplan onderaan `src/db/seed.ts`. Elke vereiste heeft daar een curl-commando met het verwachte resultaat.

## Endpoints

| Methode | URL | Doel |
|---|---|---|
| GET | `/activities?type=opleiding&upcoming=true` | lijst + filters |
| GET | `/activities/:id` | detail + vrije plaatsen |
| POST / PATCH / DELETE | `/activities`, `/activities/:id` | aanmaken / aanpassen / verwijderen |
| GET | `/employees`, `/employees/:id` | lijst / detail |
| POST / PATCH / DELETE | `/employees`, `/employees/:id` | aanmaken / aanpassen / verwijderen |
| POST | `/activities/:id/registrations` | inschrijven, body: `{ "employeeId": "..." }` |
| DELETE | `/activities/:id/registrations/:employeeId` | annuleren |
| GET | `/activities/:id/registrations` | deelnemers van een activiteit |
| GET | `/employees/:id/activities` | activiteiten van een medewerker |

**Statuscodes:** `400` ongeldige input · `404` niet gevonden · `409` business rule geschonden

Alle fouten hebben hetzelfde formaat, ook een onbekende route:
```json
{ "error": "Ongeldige invoer", "details": [{ "field": "title", "message": "Titel is verplicht" }] }
```

## Projectstructuur

```
src/
├── server.ts → start de server
├── app.ts → bouwt de app: error handler, 404, routes
├── routes/ → HTTP: request lezen, valideren, response sturen
├── services/ → businessregels, weten niets van HTTP
├── schemas/ → Zod-schema's voor validatie aan de grens
├── db/ → Drizzle schema, client en seed
└── lib/ → gedeelde helpers (errors)
```

- Elke laag hangt alleen af van de laag eronder: routes → services → db.
- Elke map heeft een `index.ts` als enige toegangspunt. Importeer van buiten de map
  altijd via `index.js`; binnen dezelfde map rechtstreeks via het bestand.

## Keuzes

**Structuur**
- Per laag een map (`schemas/`, `services/`, `routes/`), met één bestand per domein (`activities`, `employees`, `registrations`).
- Routes kennen HTTP, services de business rules. Geen repository-laag: Drizzle is al de data-laag.
- Eigen errors (`NotFoundError`, `ConflictError`) worden in één centrale error handler omgezet naar statuscodes.
- Database-fouten (unique `23505`, foreign key `23503`) worden vertaald naar `409` of `404`, nooit naar `500`.

**Database: de database beschermt zelf de data**
- `pgEnum` voor het type, en een `check` dat `max_participants > 0` is.
- Een unique index op `lower(email)`: één e-mail per medewerker, ongeacht hoofdletters.
- `unique(activity_id, employee_id)` tegen dubbele inschrijvingen.
- Vrije plaatsen worden berekend met `COUNT`, niet opgeslagen: dat kan nooit uit sync raken.
- `restrict` op activiteit: een activiteit met inschrijvingen verwijderen geeft `409`.
- `cascade` op medewerker: als een medewerker verwijderd wordt, verdwijnen ook zijn inschrijvingen. Dit botst met "historiek bewaren"; zie *Met meer tijd*.

**Inschrijven**
- In een transaction met `SELECT ... FOR UPDATE`: 2 gelijktijdige inschrijvingen kunnen de laatste plaats niet allebei krijgen.
- Volgorde van de checks: bestaat → voorbij → al ingeschreven → volzet.
- `maxParticipants` verlagen onder het aantal inschrijvingen geeft `409`, met dezelfde lock als bij inschrijven.
- Annuleren van een voorbije activiteit wordt geweigerd, om de historiek te bewaren. *(Eigen keuze.)*
- Gevolg daarvan: een voorbije activiteit met inschrijvingen kan niet verwijderd worden. Dit is bewust: die activiteit is historiek.

**Validatie**
- Zod met eigen Nederlandse boodschappen per veld. De types worden uit de schema's afgeleid.
- Een activiteit aanmaken of verplaatsen naar het verleden wordt geweigerd. *(Eigen keuze.)*
- `maxParticipants` mag maximaal 10000 zijn.
- E-mails worden opgeslagen in kleine letters.
- `upcoming=true` toont enkel toekomstige activiteiten. Zonder filter, of met `upcoming=false`, krijg je alle activiteiten.

## Tests

```bash
npm run test
```

`src/app.test.ts` bevat een API-test met Vitest en `app.inject()`:
- **Wat:** `POST /activities` met een lege titel geeft `400`, met de boodschap "Titel is verplicht".
- **Hoe:** `app.inject()` stuurt een request rechtstreeks in de app, zonder server en zonder poort. Dat kan omdat `app.ts` (de app bouwen) en `server.ts` (de app starten) gescheiden zijn.
- **Geen database nodig:** Zod weigert de input al vóór de service. De test is dus snel en verandert geen data.

## Met meer tijd
- Frontend.
- Geautomatiseerde tests (Vitest + `app.inject`). Daarom zijn `app.ts` en `server.ts` gescheiden.
- Soft delete voor medewerkers (`deletedAt`) in plaats van `cascade`, zodat de historiek bewaard blijft.
- Paginering op de lijsten.