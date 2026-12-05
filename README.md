# RadioHub

Térképalapú közösségi rádiós platform: aktív rádiósok, átjátszók, papagájok, SDR-ek, check-in, napló.

**Stack:** Vue 3 + Vite + TypeScript + Pinia + Leaflet (OpenStreetMap) · Fastify + TypeScript · Prisma · MariaDB

## Indítás

Kell hozzá: Node 20+ és egy elérhető MariaDB szerver (nincs Docker).

**1. Adatbázis előkészítése** (egyszer, a MariaDB szerveren, rendszergazdaként):

```sql
CREATE DATABASE radiohub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- ha külön felhasználót szeretnél:
-- CREATE USER 'radiohub'@'%' IDENTIFIED BY 'jelszo';
GRANT ALL PRIVILEGES ON `radiohub`.* TO 'radiohub'@'%';
-- a `prisma migrate dev` shadow adatbázist hoz létre, ehhez ez is kell:
GRANT ALL PRIVILEGES ON `prisma\_migrate\_shadow%`.* TO 'radiohub'@'%';
FLUSH PRIVILEGES;
```

A szervernek a gépedről (LAN) elérhetőnek kell lennie: `bind-address` és tűzfal a 3306-os porton.

**2. Projekt**

```bash
npm install                      # telepít mindent + prisma generate
cp server/.env.example server/.env   # és írd be a DATABASE_URL-t
npm run db:migrate               # táblák létrehozása (Prisma migráció)
npm run db:seed                  # demo adatok
npm run dev                      # API: :3001, web: http://localhost:5173
```

Ha a felhasználónak nincs CREATE jogosultsága a shadow adatbázishoz, használd helyette: `npm run db:push` (közvetlenül szinkronizálja a sémát migrációs fájlok nélkül, fejlesztéshez jó). Élesen: `npx prisma migrate deploy`.

**Fontos:** a `db:seed` törli a tábláit, ezért kizárólag a saját, külön `radiohub` adatbázison futtasd, ne egy másik projekt adatbázisán.

Demo belépés: `HA5DEMO` / `demo1234` (ADMIN).

Később séma módosításnál: `npm run migrate -w server -- --name valtozas_neve`.

## Szerkezet

```
server/prisma/schema.prisma   adatmodell (User, Place, Checkin, Report, Equipment)
server/src/routes/            auth, places, checkins, me, stream (SSE)
client/src/views/             Térkép, Check-in, Napló, Profil, Új helyszín, Belépés
client/src/components/RadioMap.vue   Leaflet + OSM csempék
```

## API

| Végpont                                           | Leírás                                       |
| ------------------------------------------------- | -------------------------------------------- |
| `GET /api/places?bbox=&type=&band=&mode=&q=`      | helyszínek a látható területre               |
| `POST /api/places`                                | új helyszín (PENDING, moderátornak VERIFIED) |
| `POST /api/places/:id/reports`                    | hibajelentés (2 nyitott után DISPUTED)       |
| `GET /api/checkins/active?bbox=...`               | aktív rádiósok                               |
| `POST /api/checkins` · `POST /api/checkins/end`   | bejelentkezés / befejezés                    |
| `GET /api/me` · `PATCH /api/me` · `/me/equipment` | profil, felszerelés                          |
| `GET /api/me/checkins` · `/me/stats`              | napló, statisztika                           |
| `GET /api/stream`                                 | SSE: `changed` esemény, a kliens újratölt    |

## Fontos tudnivalók

- **OSM csempék:** a `tile.openstreetmap.org` fejlesztéshez oké, élesben a használati szabályzat miatt saját/harmadik feles csempeszolgáltatót használj (`RadioMap.vue`-ban cserélhető az URL).
- **Adatvédelem:** a check-in helye ~100 m-re kerekítve tárolódik (`util.ts` → `fuzz`).
- **Térbeli lekérdezés:** most `lat`/`lon` bbox szűrés van indexszel. Nagyobb adatmennyiségnél érdemes raw SQL-lel `POINT` + `SPATIAL INDEX`-re váltani.
- A seed adatai kitaláltak, nem valós átjátszólista.

## Ötletek a folytatáshoz

- Jelölő-klaszterezés (`leaflet.markercluster`)
- Moderátori felület a PENDING / DISPUTED helyszínekhez, „megerősítem" szavazat
- Hívójel-ellenőrzés (VERIFIED szerepkör)
- CHIRP CSV és ADIF export
- Rate limit (`@fastify/rate-limit`), e-mail megerősítés, jelszó-visszaállítás
