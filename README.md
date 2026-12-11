# Chat-to-Order Engine

Monorepo: `bot/`, `api/`, `dashboard/`, `shared/`, `docs/`.

## After resetting the database

If you run `docker compose down -v` (to fix a Postgres issue), the volume is wiped. Re-run:

    cd api
    npx prisma migrate deploy
    npx tsx scripts/create-staff.ts staff@example.com "changeme123" "Staff One"
    npx prisma db seed

Login: staff@example.com / changeme123