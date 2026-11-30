import { db } from "./client.js";
import { activities, employees, registrations } from "./schema.js";

// Datum X dagen vanaf vandaag
const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const seed = async () => {
  // 1. Leegmaken (eerst registrations, door restrict)
  await db.delete(registrations);
  await db.delete(employees);
  await db.delete(activities);

  // 2. Medewerkers
  const [sara, tom, emma] = await db.insert(employees).values([
    { firstName: "Sara", lastName: "Peeters", email: "sara@firma.be" },
    { firstName: "Tom", lastName: "Claes", email: "tom@firma.be" },
    { firstName: "Emma", lastName: "Maes", email: "emma@firma.be" },
  ]).returning();

  // 3. Activiteiten
  const [react, workshop, git] = await db.insert(activities).values([
    { title: "React cursus", description: "Basis", type: "opleiding", location: "Gent", startsAt: days(7), maxParticipants: 10 },
    { title: "Workshop", description: "Volzet", type: "opleiding", location: "Brussel", startsAt: days(10), maxParticipants: 2 },
    { title: "Git basics", description: "Voorbij", type: "opleiding", location: "Online", startsAt: days(-7), maxParticipants: 15 },
    { title: "Bowling", description: "Teamavond", type: "teamevent", location: "Antwerpen", startsAt: days(14), maxParticipants: 20 },
  ]).returning();

  if (!sara || !tom || !emma || !react || !workshop || !git) throw new Error("Seed mislukt");

  // 4. Inschrijvingen (workshop 2/2 = volzet)
  await db.insert(registrations).values([
    { activityId: react.id, employeeId: sara.id },
    { activityId: workshop.id, employeeId: sara.id },
    { activityId: workshop.id, employeeId: tom.id },
  ]);

  console.log(`REACT=${react.id}\nWORKSHOP=${workshop.id}\nGIT=${git.id}\nEMMA=${emma.id}`);
};

seed()
  .then(() => process.exit(0))
  .catch((err) => { console.error(err); process.exit(1); });

/*
=====================================================================
 TESTEN
 1. npx tsx src/db/seed.ts        → kopieer de 4 regels naar Git Bash
 2. npx tsx watch src/server.ts   (in een 2de terminal)
 3. Plak de commando's hieronder in Git Bash
=====================================================================

J="Content-Type: application/json"

# ── ACTIVITEITEN ──────────────────────────────
curl localhost:3000/activities                                   # 200 lijst
curl "localhost:3000/activities?type=teamevent"                  # 200 alleen Bowling
curl "localhost:3000/activities?upcoming=true"                   # 200 zonder Git basics
curl localhost:3000/activities/$WORKSHOP                         # 200 availableSpots: 0
curl -i -X POST localhost:3000/activities -H "$J" -d '{"title":"Nieuw","description":"x","type":"teamevent","location":"Gent","startsAt":"2027-01-10T10:00:00Z","maxParticipants":5}'   # 201
curl -i -X PATCH localhost:3000/activities/$REACT -H "$J" -d '{"location":"Brussel"}'   # 200
curl -i -X POST localhost:3000/activities -H "$J" -d '{"title":""}'                     # 400 boodschappen

# ── MEDEWERKERS ───────────────────────────────
curl localhost:3000/employees                                    # 200 lijst
curl localhost:3000/employees/$EMMA                              # 200 detail
curl -i -X POST localhost:3000/employees -H "$J" -d '{"firstName":"Jan","lastName":"Vos","email":"jan@firma.be"}'   # 201
curl -i -X POST localhost:3000/employees -H "$J" -d '{"firstName":"X","lastName":"Y","email":"JAN@firma.be"}'      # 409 e-mail bestaat
curl -i -X PATCH localhost:3000/employees/$EMMA -H "$J" -d '{"lastName":"Peeters"}'                                # 200

# ── INSCHRIJVINGEN + REGELS ───────────────────
curl -i -X POST localhost:3000/activities/$REACT/registrations -H "$J" -d "{\"employeeId\":\"$EMMA\"}"      # 201
curl -i -X POST localhost:3000/activities/$REACT/registrations -H "$J" -d "{\"employeeId\":\"$EMMA\"}"      # 409 al ingeschreven
curl -i -X POST localhost:3000/activities/$WORKSHOP/registrations -H "$J" -d "{\"employeeId\":\"$EMMA\"}"   # 409 volzet
curl -i -X POST localhost:3000/activities/$GIT/registrations -H "$J" -d "{\"employeeId\":\"$EMMA\"}"        # 409 voorbij
curl localhost:3000/activities/$REACT/registrations             # 200 deelnemers
curl localhost:3000/employees/$EMMA/activities                  # 200 activiteiten van Emma
curl -i -X DELETE localhost:3000/activities/$REACT/registrations/$EMMA   # 204 geannuleerd

# ── VERWIJDEREN ───────────────────────────────
curl -i -X DELETE localhost:3000/activities/$REACT              # 409 heeft nog inschrijvingen (Sara)
curl -i -X DELETE localhost:3000/activities/$GIT                # 204
curl -i -X DELETE localhost:3000/employees/$EMMA                # 204

 Opnieuw beginnen? → npx tsx src/db/seed.ts (wist eerst alle data)
=====================================================================
*/