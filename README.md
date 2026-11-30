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
```

**Testen:** `npm run db:seed` print een header-variabele en de ids. Plak die regels in Git Bash, en volg dan het testplan onderaan `src/db/seed.ts`. Elke vereiste en elke business rule heeft daar een curl-commando met het verwachte resultaat.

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

```json
{ "error": "Ongeldige invoer", "details": [{ "field": "title", "message": "Titel is verplicht" }] }
```

## Keuzes

**Structuur**
- Per module (`activities`, `employees`, `registrations`): `schemas` → `service` → `routes`.
- Routes kennen HTTP, services de business rules. Geen repository-laag: Drizzle is al de data-laag.
- Eigen errors (`NotFoundError`, `ConflictError`) worden in één centrale error handler omgezet naar statuscodes.

**Database: de database beschermt zelf de data**
- `pgEnum` voor het type, en een `check` dat `max_participants > 0` is.
- Een unique index op `lower(email)`: één e-mail per medewerker, ongeacht hoofdletters.
- `unique(activity_id, employee_id)` tegen dubbele inschrijvingen.
- `restrict` op activiteit: een activiteit met inschrijvingen verwijderen geeft `409`. `cascade` op medewerker.
- Vrije plaatsen worden berekend met `COUNT`, niet opgeslagen: dat kan nooit uit sync raken.

**Inschrijven**
- In een transaction met `SELECT ... FOR UPDATE`: 2 gelijktijdige inschrijvingen kunnen de laatste plaats niet allebei krijgen.
- Volgorde van de checks: bestaat → voorbij → al ingeschreven → volzet.
- Annuleren van een voorbije activiteit wordt geweigerd, om de historiek te bewaren. *(Eigen keuze.)*

**Validatie**
- Zod met eigen Nederlandse boodschappen per veld. De types worden uit de schema's afgeleid.
- Een activiteit aanmaken in het verleden wordt geweigerd. *(Eigen keuze.)*
- E-mails worden opgeslagen in kleine letters.

## Met meer tijd
- Geautomatiseerde tests (Vitest + `app.inject`). Daarom zijn `app.ts` en `server.ts` gescheiden.
- Paginering op de lijsten.
- `maxParticipants` verlagen onder het aantal inschrijvingen weigeren.
- API-documentatie (OpenAPI/Swagger) en authenticatie.
- Frontend.