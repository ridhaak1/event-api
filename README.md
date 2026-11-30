# Events API: interne opleidingen en teamevents

REST API om interne opleidingen en teamevents te plannen, en medewerkers in te schrijven.

**Stack:** Node.js + TypeScript, Fastify, Drizzle ORM (met migrations), PostgreSQL (Supabase), Zod (validatie).

## Lokaal opstarten

1. **Installeren**
   ```bash
   npm install
   ```
2. **Database:** kopieer `.env.example` naar `.env` en vul `DATABASE_URL` in.
   Bij Supabase gebruik je de **Session pooler** URL (poort 5432).
3. **Migrations uitvoeren**
   ```bash
   npm run db:migrate
   ```
4. **Testdata (optioneel)**
   ```bash
   npm run db:seed
   ```
   ⚠️ Dit wist eerst alle bestaande data. Het script print ids die je kan gebruiken om te testen.
   Onderaan `src/db/seed.ts` staat een volledig testplan met curl-commando's.
5. **Starten**
   ```bash
   npm run dev
   ```
   De API draait op `http://localhost:3000`. Check: `GET /health`.

## Endpoints

| Methode | URL | Beschrijving | Statuscodes |
|---|---|---|---|
| GET | `/activities?type=opleiding&upcoming=true` | lijst, met optionele filters | 200, 400 |
| GET | `/activities/:id` | detail + `registeredCount` en `availableSpots` | 200, 400, 404 |
| POST | `/activities` | aanmaken | 201, 400 |
| PATCH | `/activities/:id` | aanpassen (enkel meegestuurde velden) | 200, 400, 404 |
| DELETE | `/activities/:id` | verwijderen | 204, 404, 409 |
| GET | `/employees` | lijst | 200 |
| GET | `/employees/:id` | detail | 200, 400, 404 |
| POST | `/employees` | aanmaken | 201, 400, 409 |
| PATCH | `/employees/:id` | aanpassen | 200, 400, 404, 409 |
| DELETE | `/employees/:id` | verwijderen | 204, 404 |
| POST | `/activities/:id/registrations` | inschrijven, body: `{ "employeeId": "..." }` | 201, 400, 404, 409 |
| DELETE | `/activities/:id/registrations/:employeeId` | inschrijving annuleren | 204, 400, 404 |
| GET | `/activities/:id/registrations` | ingeschreven medewerkers | 200, 400, 404 |
| GET | `/employees/:id/activities` | activiteiten van een medewerker | 200, 400, 404 |

**Foutformaat**
```json
{ "error": "Ongeldige invoer", "details": [{ "field": "title", "message": "Titel is verplicht" }] }
```
- `400`: ongeldige input
- `404`: niet gevonden
- `409`: conflict met een business rule (volzet, voorbij, dubbel, e-mail bestaat al, activiteit heeft nog inschrijvingen)

## Keuzes en waarom

**Structuur**
- **Per module** (`activities`, `employees`, `registrations`), met in elke module `schemas` → `service` → `routes`.
- **Routes** kennen HTTP, **services** kennen de business rules en de database. Een aparte repository-laag heb ik weggelaten, omdat Drizzle zelf al de data-laag is.
- **Eigen errors** (`NotFoundError`, `ConflictError`): de service gooit ze, en één centrale error handler zet ze om naar HTTP-statuscodes. Zo hoeven de routes geen try/catch te doen.
- **`app.ts` en `server.ts` zijn gescheiden**, zodat de app later getest kan worden met `app.inject()` zonder echte server.

**Database**
- **uuid als id**: uniek en niet te raden.
- **`pgEnum`** voor het type: de database zelf laat alleen `opleiding` of `teamevent` toe.
- **`check (max_participants > 0)`**: de database weigert ongeldige aantallen.
- **Unique index op `lower(email)`**: één e-mailadres per medewerker, ongeacht hoofdletters.
- **`registrations`** is de koppeltabel voor de many-to-many, met een `unique (activity_id, employee_id)` tegen dubbele inschrijvingen.
- **`onDelete: restrict` voor activiteiten**: een activiteit met inschrijvingen verwijderen geeft 409, in plaats van data stil te wissen.
- **`onDelete: cascade` voor medewerkers**: als een medewerker verwijderd wordt, verdwijnen zijn inschrijvingen mee.
- **Het aantal ingeschrevenen wordt berekend** (`COUNT`) en niet opgeslagen. Zo kan het nooit uit sync raken.

**Principe:** de database beschermt zelf de data-integriteit, Zod geeft duidelijke foutmeldingen, en de service controleert de business rules.

**Inschrijven**
- Gebeurt in een **transaction** met **`SELECT ... FOR UPDATE`** op de activiteit. Zo kunnen 2 gelijktijdige inschrijvingen de laatste plaats niet allebei krijgen.
- Volgorde van de checks: bestaat de activiteit → bestaat de medewerker → voorbij → al ingeschreven → volzet.
- De unique constraint blijft het laatste vangnet.
- **409** voor business rules: het verzoek botst met de huidige staat van de activiteit.

**Validatie**
- **Zod**, omdat de TypeScript-types uit de schema's worden afgeleid: één bron van waarheid.
- **Eigen Nederlandse foutmeldingen per veld.**
- **Een activiteit in het verleden aanmaken of verplaatsen wordt geweigerd.** De opdracht zegt hier niets over; ik ga ervan uit dat het om plannen gaat.
- **E-mails worden opgeslagen in kleine letters.**

**Overig**
- **ES Modules met `NodeNext`**, daarom `.js` in de imports.
- **Seed** schrijft rechtstreeks via Drizzle, met datums relatief aan vandaag, zodat de demo-data altijd klopt.

## Wat nog niet af is / met meer tijd
- **Geautomatiseerde tests** met Vitest en `app.inject()`. Nu is er een manueel testplan in `seed.ts`.
- **`maxParticipants` verlagen onder het aantal inschrijvingen** is nu toegestaan. Dat zou ik weigeren met een 409.
- **Annuleren van een voorbije activiteit** is nu toegestaan. Ik zou dat blokkeren, om de aanwezigheidshistoriek te bewaren.
- **Paginering** voor de lijsten.
- **API-documentatie** met OpenAPI/Swagger (`@fastify/swagger`).
- **Authenticatie**: nu kan iedereen elke medewerker inschrijven.
- **Foutcodes** (bv. `ACTIVITY_FULL`) naast de boodschap, zodat een frontend ze kan vertalen.
- **Frontend**: niet gedaan, de focus lag op een goed uitgewerkte backend.