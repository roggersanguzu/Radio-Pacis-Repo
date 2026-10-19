# MySQL storage and Vercel deployment

## Runtime storage mode

MySQL is the selected storage mode for new application data and uploads when `CONTENT_STORAGE=mysql` is set. The API routes and repositories include MySQL-backed paths; older files and content remain readable from their existing URLs or imported database rows. Set the variable in local `.env` and in Vercel Development, Preview, and Production. If it is omitted or set to `mongodb`, the legacy MongoDB and Cloudinary paths remain active.

MySQL storage is implemented through parameterized `mysql2/promise` queries and a shared connection pool in `src/lib/mysql.ts`. If enabling that mode on Vercel, configure a modest `DB_CONNECTION_LIMIT` (start at 1) to avoid opening excessive connections during concurrent function instances. The database must accept TLS as required by its provider and allow the Vercel app's outbound connections. Do not enable broad remote access just to make a connection succeed.

## Environment variables

Keep real credentials only in ignored local `.env` and Vercel Project Settings → Environment Variables. Use values from the database host's Database Management and Remote MySQL pages or hosting support:

```dotenv
CONTENT_STORAGE=mysql
DB_HOST=<MySQL application hostname>
DB_PORT=3306
DB_USER=<database user with access to this database>
DB_PASSWORD=<rotated database-user password>
DB_NAME=dn1y2w44_dn1y2w44_radiopacis2k26
DB_SSL=true
DB_CONNECTION_LIMIT=1
MYSQL_MEDIA_MAX_BYTES=16777216
```

Use `DB_SSL=true` only when the provider supports TLS with a trusted certificate; the connection verifies certificates. Keep the existing required application secrets (for example `SESSION_SECRET`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, site URL, mail, and push credentials) in the same secret store. `DB_*` values must be set in Vercel separately for each environment; the Vercel CLI/dashboard is not configured by this repository.

The database account must have remote MySQL access from the deployed app. The phpMyAdmin URL is a browser interface, not `DB_HOST`. Confirm the actual hostname, port, TLS and Remote MySQL allow-list with the hosting provider. If the shared MySQL host cannot allow a safe connection from Vercel, use a supported database proxy or move the database to a provider designed for remote/serverless access.

## Upload limit on Vercel

Vercel Functions limit each request to about 4.5 MB. Podcast audio in the admin Media Studio can be up to 40 MiB because the browser uploads it as sequential 3 MiB chunks. The app stores those chunks in `media_upload_chunks` and streams them back for playback, including byte-range requests, without sending a 40 MiB request or response through one function invocation. Apply `npm run db:migrate-mysql-large-media` once to create the chunk tables and set `MYSQL_MEDIA_MAX_BYTES=41943040` in local `.env` and Vercel. Other audio submission forms and images remain limited to 4 MiB. Existing Cloudinary asset URLs continue to work.

## Database schema, migration, and verification

`mysql/schema.sql` and additive scripts under `mysql/migrations/` define the MySQL tables. The application does not automatically create or migrate the production schema at startup. Review and apply schema changes deliberately with the hosting database selected and a current backup available.

The confirmed database is `dn1y2w44_dn1y2w44_radiopacis2k26` (MySQL 5.7.44). The last recorded migration verification imported 9,542 MongoDB documents into 24 tables, retained source IDs as `legacy_id`, and reported matching ID sets and no mismatches in sampled fields. This is historical evidence, not a fresh verification of the live database in this deployment. Existing Cloudinary binary files were not copied to MySQL; their original URLs remain usable.

Run these locally after setting valid `.env` values:

```powershell
npm run db:verify-mysql
npm run db:verify-mysql-content
npm run db:verify-mysql-content-write
npm run db:verify-mysql-data-licensing-write
npm run db:verify-mysql-media-write
npm run db:migrate-mysql-large-media
npm run lint
npm run build
```

Rollback-only write checks clean up their test rows. The HTTP media check also requires the app to be running and configured credentials in the environment. `npm run test:mysql:rbac` and `npm run test:mysql:public-api` exercise routes against a running app; set the script's documented base URL/session credentials as needed. Do not run tests that create live user submissions against production.

## Vercel deployment

The project is a standard Next.js application and uses the built-in Vercel Next.js support. No Cloudflare adapter, Worker configuration, Hyperdrive binding, or Wrangler command is required. `vercel.json` schedules protected news ingestion daily at 04:00 UTC; set `CRON_SECRET` in Vercel so the platform can authorize it. Deploy by connecting the repository in Vercel or using the Vercel CLI after authenticating locally. Set `CONTENT_STORAGE=mysql` and all required `DB_*` secrets in Vercel Development, Preview, and Production before deployment. Also configure `SESSION_SECRET` and any enabled email, push, or scheduled-job integrations. Verify MySQL connectivity, authentication/roles, content CRUD, workflows, comments, search, media uploads/playback, and scheduled jobs on each deployment. Keep MongoDB and Cloudinary credentials available only for rollback and older media access. This repository does not perform a Vercel login or deployment.

Vercel Hobby is restricted to personal, non-commercial projects; this radio platform should use a plan whose terms permit its operation. Review current plan pricing and usage in Vercel before deployment. The MySQL host's remote-access policy and upload-size limit are separate from the Vercel plan.

## Security and rollback

The database password previously shared in chat must be rotated. Never put real secrets in `.env.example`, source, issue text, or chat. Keep MongoDB and Cloudinary data and credentials until production traffic, media playback, role permissions, admin workflows, scheduled imports, and backups have been verified and a rollback has been rehearsed. No data is deleted by the application migration code.
