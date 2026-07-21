# Radio Pacis CMS setup

1. Open `.env` and replace `MONGODB_URI` with the production MongoDB Atlas connection string.
2. Confirm that `MONGODB_DB_NAME` is set to `radio_pacis`.
3. Restart the Next.js server after changing environment values.
4. Run `npm run db:bootstrap` once to create or update the super administrator, global settings and the four Radio Pacis stations.
5. Visit `/admin/login` and use the bootstrap super-administrator credentials stored in `.env`.

The bootstrap command hashes the password with bcrypt and stores only the hash in MongoDB. The session is stored in an HTTP-only, same-site cookie signed with `SESSION_SECRET` and expires after eight hours.

To refresh the public archive from the legacy WordPress website, run `npm run db:import`, followed by `npm run media:localize`. The first command updates content and the second saves optimized media inside `public/media/library` and replaces external image references with local paths.

The super administrator can:

- create, edit, publish, archive and delete news, careers, bids, programmes, schedules, staff profiles, announcements and page content;
- review and resolve contact enquiries;
- upload images directly into the app’s built-in media library;
- change the homepage hero, announcement bar, brand colours, WhatsApp number and contact details;
- update live station labels, locations, stream URLs, colours, order and visibility;
- create administrators and editors, change their roles, or suspend access.

Never commit `.env`. Use the hosting provider's encrypted environment settings in production and rotate the bootstrap password after the first deployment.

## Radio Pacis Assistant

The public assistant always answers common Radio Pacis questions from the website database. To enable its full AI intelligence and current-world web search, add these server-side environment values to the deployment:

```text
OPENAI_API_KEY=your_secret_api_key
OPENAI_MODEL=gpt-5.6-sol
```

`OPENAI_MODEL` is optional; the assistant defaults to `gpt-5.6-sol`. Keep `OPENAI_API_KEY` in encrypted server environment settings only. Never prefix it with `NEXT_PUBLIC_` or expose it in browser code. Restart or redeploy the application after adding the key.
