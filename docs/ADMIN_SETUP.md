# Radio Pacis CMS setup

1. Open `.env` and replace `MONGODB_URI` with the production MongoDB Atlas connection string.
2. Add the Cloudinary cloud name, API key and API secret.
3. Restart the Next.js server after changing environment values.
4. Visit `/admin/login` and use the bootstrap super-administrator credentials stored in `.env`.

On the first valid login, the application hashes the bootstrap password with bcrypt and creates the super-administrator in MongoDB. Later logins use that database record. The session is stored in an HTTP-only, same-site cookie signed with `SESSION_SECRET` and expires after eight hours.

The super administrator can:

- create, edit, publish, archive and delete news, careers, bids, programmes, announcements and page content;
- review and resolve contact enquiries;
- upload optimized images to Cloudinary;
- change the homepage hero, announcement bar, brand colours and contact details;
- create administrators and editors, change their roles, or suspend access.

Never commit `.env`. Use the hosting provider's encrypted environment settings in production and rotate the bootstrap password after the first deployment.
