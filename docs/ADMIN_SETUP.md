# Radio Pacis CMS setup

1. Open `.env` and replace `MONGODB_URI` with the production MongoDB Atlas connection string.
2. Add the Cloudinary cloud name, API key and API secret.
3. Restart the Next.js server after changing environment values.
4. Run `npm run db:bootstrap` once to create or update the super administrator, global settings and the four Radio Pacis stations.
5. Visit `/admin/login` and use the bootstrap super-administrator credentials stored in `.env`.

The bootstrap command hashes the password with bcrypt and stores only the hash in MongoDB. The session is stored in an HTTP-only, same-site cookie signed with `SESSION_SECRET` and expires after eight hours.

To refresh the public archive from the legacy WordPress website, run `npm run db:import`. The importer is idempotent and resumable: it upserts content, deduplicates media by source URL, uploads reachable assets to Cloudinary, and stores Cloudinary URLs in MongoDB. Use `npm run db:import -- --skip-media` when only content should be refreshed.

The super administrator can:

- create, edit, publish, archive and delete news, careers, bids, programmes, schedules, staff profiles, announcements and page content;
- review and resolve contact enquiries;
- upload optimized images to Cloudinary;
- change the homepage hero, announcement bar, brand colours, WhatsApp number and contact details;
- update live station labels, locations, stream URLs, colours, order and visibility;
- create administrators and editors, change their roles, or suspend access.

Never commit `.env`. Use the hosting provider's encrypted environment settings in production and rotate the bootstrap password after the first deployment.
