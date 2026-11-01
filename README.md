# Radio Pacis Digital

Next.js application for Radio Pacis public radio, news and secure station administration.

## Local development

Install dependencies with `npm ci`. Copy `.env.example` to an ignored local environment file and supply the required credentials. Keep `CONTENT_STORAGE=mysql`: MySQL is the active runtime store for new content, schedules, accounts and uploads. Configure the `DB_*` connection variables and `SESSION_SECRET`; use `DB_SSL` according to the database provider's TLS support. Never commit real credentials.

Run `npm run dev` and open http://localhost:3000. The homepage and public routes use `/en`, `/sw`, `/fr` and `/ar`. Administration starts at `/admin/login`.

## Checks before deployment

```sh
npm run lint
npm run test:interface
npm run build
npm run db:verify-mysql-content
```

With the app running locally, set `MYSQL_SMOKE_BASE_URL=http://localhost:3000`, then run `npm run test:mysql:public-api` and `npm run test:mysql:rbac`. The role suite uses short-lived signed test sessions and sends an empty upload to check validation. It does not publish content.

The featured homepage programmes read published content and the existing weekly schedule through the MySQL-aware repositories. Duplicate imported titles are collapsed for display; no database records are rewritten. Programme imagery uses stored asset URLs and the station logo when artwork is missing.

## Deployment and maintenance

Set `CONTENT_STORAGE=mysql` and the required secrets in each hosting environment. Use `npm run build` and `npm start` for a production server. Database schema changes are explicit maintenance operations; the application does not apply them on startup.

See [MySQL deployment and migration guidance](docs/mysql-migration-plan.md), [system architecture](docs/RADIO_PACIS_SYSTEM_ARCHITECTURE.md) and [interface review and verification limits](docs/interface-review-2026-11-01.md). The generated architecture PDF and its unused print stylesheet have been removed; the editable architecture document remains.
