# RADIO PACIS PORTAL AND BROADCASTING ECOSYSTEM

## Production Technical System Documentation and Architecture Report

**By Radio Pacis Digital Engineering Team**<br>
**Prepared for Radio Pacis, Arua, Uganda**<br>
**Document version 1.0 | 14 August 2026**

| Document detail | Value |
|---|---|
| Status | Current implementation baseline |
| Application | Radio Pacis Digital Portal |
| Production URL | `https://radiopacisportal.vercel.app/en` |
| Database | MongoDB accessed through Mongoose |
| Application framework | Next.js 16.3.1 and React 19.2.4 |
| Frequencies | Arua 90.9 FM, Nebbi 94.5 FM, Gulu 101.4 FM, Moyo 104.8 FM |
| Intended readers | Engineering, Broadcast Operations, Editorial, Commercial Operations and Management |

---

## Accuracy statement

This document describes only what is present in the Radio Pacis repository. Unimplemented infrastructure and libraries are intentionally excluded.

The implemented platform uses Next.js App Router, React, TypeScript, MongoDB, Mongoose, Cloudinary, Socket.IO, JSON Web Token session cookies, web-push, Vercel Cron, Cheerio, sanitize-html, bcrypt, and custom CSS. Live station audio is supplied through stream URLs stored in station records. The physical studio encoders and upstream broadcast servers are external to this codebase, so their internal topology cannot be truthfully specified from repository evidence.

# Section 1: System Architecture and Topology

## 1.1 Deployed application shape

The portal is a single Next.js application with public locale-prefixed pages, protected administration pages, server route handlers, a global audio player, a service worker, scheduled news ingestion, and an optional standalone Socket.IO process. Vercel builds and serves the Next.js application. MongoDB is the durable application database. Mongoose models define collection fields, validation, indexes, and relationships stored as identifiers or mixed embedded values.

Cloudinary supports public media management. The application also supports local static media under `public`. Vercel Cron calls the news-ingestion route daily at 03:00 UTC according to `vercel.json`. News ingestion reads official Radio Pacis sources, sanitizes content, deduplicates articles, processes localization, and stores article records in MongoDB.

```mermaid
flowchart TB
  subgraph Clients[User devices]
    Browser[Desktop and mobile browser]
    PWA[Installed browser application]
    Admin[Admin and studio browser]
  end

  subgraph Vercel[Vercel deployment]
    Edge[HTTPS and content delivery]
    Next[Next.js App Router]
    Routes[Next.js API route handlers]
    Cron[Vercel Cron]
    Static[Public assets and service worker]
  end

  subgraph Application[Repository services]
    Auth[JWT cookie authentication and RBAC]
    Content[News, programmes and schedules]
    Commercial[Adverts, announcements and licensing]
    Community[Inquiries, voice reports and reconnections]
    Search[Search API]
    Push[Web Push service]
    Translation[Translation service]
    Ingestion[Official news ingestion]
  end

  subgraph Persistence[Implemented persistence]
    Mongo[(MongoDB)]
    Cloudinary[(Cloudinary media)]
    Local[Local public media]
  end

  subgraph OptionalRealtime[Optional separately started process]
    Socket[Node.js Socket.IO server]
  end

  subgraph External[External dependencies]
    Official[RadioPacis.org]
    Streams[Configured station stream URLs]
    Email[Transactional email provider]
    TranslationAPI[Optional translation provider]
    PushNetwork[Browser push services]
  end

  Browser --> Edge --> Next
  PWA --> Edge
  Admin --> Edge
  Next --> Routes
  Next --> Static
  Routes --> Auth
  Routes --> Content
  Routes --> Commercial
  Routes --> Community
  Routes --> Search
  Routes --> Push
  Routes --> Translation
  Auth --> Mongo
  Content --> Mongo
  Commercial --> Mongo
  Community --> Mongo
  Search --> Mongo
  Push --> Mongo
  Content --> Cloudinary
  Next --> Local
  Cron --> Ingestion
  Official --> Ingestion
  Ingestion --> Mongo
  Ingestion --> Cloudinary
  TranslationAPI --> Translation
  Email --> Commercial
  Push --> PushNetwork --> PWA
  Browser --> Streams
  Admin <--> Socket
  Browser <--> Socket
  Socket --> Mongo
```

## 1.2 Repository layers

| Layer | Location | Responsibility |
|---|---|---|
| Public pages | `src/app/[locale]` | Localized listener experience |
| Administration | `src/app/admin` | Protected operational interfaces |
| Studio dashboard | `src/app/studio/live-meter` | Live reaction visualization |
| HTTP APIs | `src/app/api` | Validation, persistence and integration |
| Shared UI | `src/components` | Header, footer, player, cards, forms and admin UI |
| Domain helpers | `src/lib` | Authentication, RBAC, MongoDB, pricing, ingestion, translation and media |
| MongoDB models | `src/models` | Mongoose schemas, validation and indexes |
| Jobs and maintenance | `scripts` | Bootstrap, imports, ingestion, seeds and Socket.IO server |
| Static runtime assets | `public` | Images, manifest and service worker |

## 1.3 Trust boundaries

Browsers are untrusted. All roles, prices, status transitions, tracking codes, upload metadata, search terms, and content fields require server-side validation. Admin routes require the signed session cookie and the permission needed for the requested operation. MongoDB credentials, session secrets, Cloudinary secrets, VAPID private keys, email credentials, and translation credentials stay on the server.

The application receives station audio from configured external URLs. The source passwords, encoder configuration, and streaming server administration are not part of the browser application and are not stored in public variables.

# Section 2: Frontend Engine and UI Architecture

## 2.1 Framework and rendering

The application uses Next.js App Router and React Server Components by default. Components with browser state use the `use client` directive. TypeScript provides compile-time checking. React Compiler is enabled in `next.config.js`. Next Image allows Cloudinary and official Radio Pacis image hosts.

The principal styling system is `src/app/globals.css`. Tailwind dependencies exist in `package.json`, but the current interfaces are primarily class-based custom CSS. Responsive layouts use CSS Grid, Flexbox, media queries, bounded widths, minimum widths, and explicit overflow rules.

## 2.2 Internationalization

Public routes are prefixed by locale. The layout sets `lang` and sets right-to-left direction for Arabic. The language selector works with language codes rather than rendering dictionary objects. Static interface copy comes from application dictionaries. Dynamic records can contain localized fields. English is the fallback when the requested localization is unavailable.

News content is sanitized through `sanitize-html`. Cards use safe excerpts instead of exposing stored tags. Article rendering must remain behind the sanitization boundary.

## 2.3 Audio player

`GlobalAudioPlayer` is rendered through shared site chrome and persists at the bottom of public pages. It owns the active station, playing state, retry state, volume, and audio element. Station records provide an ordered set of sources or a primary stream URL. The client uses native browser audio and reconnects after interruption.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Connecting: Listener presses Play
  Connecting --> Playing: Browser emits playing
  Connecting --> Reconnecting: Error or stalled event
  Playing --> Paused: Listener pauses
  Playing --> Switching: Listener selects another station
  Switching --> Connecting: New source loads
  Reconnecting --> Connecting: Retry begins
  Reconnecting --> Failed: Retry limit reached
  Failed --> Connecting: Listener retries
  Paused --> Connecting: Listener resumes
```

The repository does not contain an audio transcoder or Icecast configuration. Arua 90.9 FM, Nebbi 94.5 FM, Gulu 101.4 FM, and Moyo 104.8 FM are represented through station data and external stream endpoints.

## 2.4 Major frontend modules

- `SiteHeader` provides navigation, search, locale selection, notification opt-in and mobile controls.
- `GlobalAudioPlayer` provides persistent multi-station playback.
- Regional station cards present frequencies, regional identity and live actions.
- `ReactionBar` sends Agree, Clap, Sad and Fire reactions.
- `AdvertTrackingCard` accepts references such as `RP-AD-0008` and `RP-LOVE-8942`.
- News and programme cards render database-backed content.
- `PacisAIWidget` calls `/api/ai-chat` and is positioned independently from WhatsApp and the player.
- `Footer` contains route-aware links, contact details, signals, newsletter and admin access.
- Admin components manage users, stations, content, media, schedules and commercial queues.

## 2.5 Service worker and push

`public/sw.js` installs immediately, claims clients on activation, clears prior caches, and prevents stale JavaScript and CSS chunks from being returned from a service-worker cache. It listens for push payloads and displays title, body, icon, badge, sponsorship state and deep link. Notification clicks focus an existing matching window or open a new one.

The service worker does not currently provide a full offline article or podcast download system. It should not be described as doing so.

# Section 3: Backend and API Architecture

## 3.1 Public feature inventory

| No. | Feature | Route or location |
|---:|---|---|
| 01 | Live streaming | `/{locale}#listen-live` |
| 02 | Multi-station radio | Global player |
| 03 | Weekly scheduling | `/{locale}/programmes/schedule` |
| 04 | Programme directory | `/{locale}/programmes` |
| 05 | Podcast management | `/admin/media` and CMS |
| 06 | Podcasts on demand | `/{locale}/programmes/podcasts` |
| 07 | Presenter profiles | `/{locale}/staff` |
| 08 | Citizen voice reporter | `/{locale}/contact#voice-reporter` |
| 09 | Voice submissions | Contact and community voice API |
| 10 | Studio contact | `/{locale}/contact#studio-lines` |
| 11 | Breaking news | `/{locale}/news` |
| 12 | Newsroom publishing | `/admin/content` and `/admin/cms` |
| 13 | Event promotion | Contact topic workflow |
| 14 | Advertising | `/{locale}/adverts` |
| 15 | Sponsor partnerships | `/{locale}/support` |
| 16 | Media library | `/admin/media` |
| 17 | Mobile web app | Manifest and service worker |
| 18 | Listener enquiries | `/{locale}/contact` |
| 19 | Audience overview | `/admin/overview` |
| 20 | Super Admin Centre | `/admin/super-admin` |

## 3.2 Public APIs

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Authenticate an administrator and create session cookie |
| POST | `/api/auth/logout` | Delete the session cookie |
| GET | `/api/stations` | Return enabled station information |
| GET | `/api/schedule/on-air` | Return current schedule information |
| GET | `/api/search` | Search public content |
| GET | `/api/adverts/track` | Look up public advert status |
| POST | `/api/announcements/create` | Create a community announcement |
| GET | `/api/announcements/track` | Track an announcement |
| POST | `/api/classifieds/submissions` | Create a classified submission |
| POST | `/api/contact` | Create an inquiry |
| POST | `/api/community/voice` | Submit citizen voice metadata |
| POST | `/api/newsletter` | Register or reactivate a subscriber |
| POST | `/api/reconnections` | Create a reconnection request |
| GET and POST | `/api/polls` | Read a poll or record a response |
| GET | `/api/reactions` | Read reaction totals |
| POST | `/api/reactions/vote` | Record a listener reaction |
| POST | `/api/notifications/subscribe` | Save a Web Push subscription |
| POST | `/api/data-licensing/requests` | Create a dataset licensing request |
| GET | `/api/syndication/catalog` | Search the archive catalogue |
| POST | `/api/syndication/licenses` | Create a syndication request |
| POST | `/api/corporate/campaigns` | Create a corporate campaign inquiry |
| GET | `/api/corporate/media-kit` | Retrieve the configured media kit |
| POST | `/api/diaspora/sponsor` | Create a diaspora sponsorship record |
| POST | `/api/translate` | Translate supported content |
| POST | `/api/ai-chat` | Respond through the Radio Pacis assistant |
| GET | `/api/og` | Generate Open Graph imagery |
| GET | `/api/cron/news-ingestion` | Run authenticated news ingestion |

## 3.3 Administration APIs

The repository contains `/api/admin` handlers for announcements, classifieds, commercial workflow, content and individual content records, data requests and exports, diaspora records, inquiries and individual inquiry records, monetization summaries, notifications, reconnections, schedules, settings, stations and individual stations, uploads, users and individual users.

Each handler must obtain the current session and apply permissions from `src/lib/rbac.ts`. Implemented permissions are `system.manage`, `users.manage`, `licenses.manage`, `stations.manage`, `content.manage`, `media.manage`, `commercial.manage`, and `community.manage`.

Standard response behavior is 400 for invalid input, 401 for missing authentication, 403 for insufficient permission, 404 for absent records, 409 for conflicts, 429 for rate limits, and 500 or 503 for unexpected dependency failure. Stack traces and secrets must not be returned.

## 3.4 Socket.IO reaction service

`scripts/realtime-server.mjs` starts a Node HTTP server and Socket.IO server on `REALTIME_PORT`, defaulting to 3101. It reads allowed origins, connects directly to MongoDB with Mongoose, and persists listener reactions. Clients join one station room with `station:join`. They emit `reaction:send` with station, reaction and session ID. The server accepts only `agree`, `clap`, `sad`, and `fire`, limits a connection to 30 reactions per minute, stores the record, and broadcasts `reaction:update` to the station room.

```mermaid
sequenceDiagram
  participant Listener
  participant Socket as Socket.IO server
  participant Mongo as MongoDB ListenerReaction collection
  participant Studio as Studio live-meter client
  Listener->>Socket: station:join
  Studio->>Socket: station:join
  Listener->>Socket: reaction:send
  Socket->>Socket: Validate value and connection rate
  Socket->>Mongo: Create reaction document
  Mongo-->>Socket: Stored reaction and timestamp
  Socket-->>Listener: Acknowledge ok
  Socket-->>Studio: reaction:update
```

The repository does not implement a live audio call queue through Socket.IO. Contact links and community intake exist, but a browser-to-studio audio call system must not be documented as deployed.

# Section 4: MongoDB Data Architecture

## 4.1 Connection management

`src/lib/mongodb.ts` owns the Mongoose connection. It reads `MONGODB_URI`, `MONGODB_DB_NAME`, and optional direct-host and replica-set settings. A global cache reuses the connection and in-flight connection promise across Next.js route execution. Mongoose command buffering is disabled. The configured pool maximum is 10 connections, server selection timeout is 10 seconds, and socket timeout is 20 seconds.

For environments where normal SRV resolution fails, the helper can resolve MongoDB SRV and TXT records through Cloudflare or Google DNS over HTTPS, validate returned hosts, construct a direct TLS MongoDB URI, and reconnect. A failed connection is cached for 30 seconds to prevent repeated connection storms.

## 4.2 Implemented collections

| Mongoose model | MongoDB purpose | Important keys and indexes |
|---|---|---|
| `User` | Administrative accounts and roles | Unique lowercase email; role and status fields |
| `RadioStation` | Frequencies, locations and stream configuration | Station identity, order and enablement |
| `ScheduleEntry` | Weekly station programmes | Station and schedule lookup fields |
| `Content` | General CMS records | Type, slug, state and publishing fields |
| `NewsArticle` | Official ingested news | Unique source URL, optional GUID and source ID, slug, unique case-insensitive title, published date |
| `MediaAsset` | Uploaded media metadata | Asset identity and storage references |
| `Announcement` | Community announcements | Unique uppercase tracking code; status and creation index |
| `ClassifiedSubmission` | Classified adverts | Unique uppercase tracking code; status and creation index |
| `Inquiry` | Listener and business inquiries | Status and workflow metadata |
| `ReconnectionRequest` | Reconnection submissions | Reference and moderation status |
| `Subscriber` | Newsletter subscriptions | Unique normalized email |
| `PushSubscription` | Browser push subscriptions | Endpoint and subscription keys |
| `NotificationCampaign` | Breaking and sponsored pushes | Campaign state and delivery metadata |
| `ListenerReaction` | Agree, Clap, Sad and Fire events | Station and time indexes, unique session/device tuple, seven-day TTL |
| `ListenerPoll` | Listener polls and choices | Poll state and response data |
| `DataLicensingRequest` | B2B language dataset requests | Tracking code and workflow status |
| `ArchiveAsset` | Licensable audio archive catalogue | Language, topic, broadcast date, licensable index and text search |
| `SyndicationLicense` | Archive licensing applications | Tracking and contract workflow |
| `CorporateCampaign` | Corporate booking requests | Tracking and commercial state |
| `DiasporaSponsorship` | Support tiers and impact contributions | Reference and verification fields |
| `SiteSettings` | Global site and brand configuration | Singleton-style settings record |

## 4.3 Representative Mongoose schemas

The actual news collection is represented by the following structure:

```ts
type NewsArticleDocument = {
  sourceUrl: string;
  sourceGuid?: string;
  sourceId?: string;
  sourceModifiedAt?: Date;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  publishedAt: Date;
  sourceImage: string;
  cloudinaryImage: string;
  localizations: Record<string, unknown>;
  ingestionMethod: "wordpress-rest" | "html-crawl";
  createdAt: Date;
  updatedAt: Date;
};
```

Indexes enforce a unique `sourceUrl`, sparse lookup on source identifiers, descending publication lookup, and case-insensitive unique article title. Deduplication is therefore enforced both in ingestion logic and by MongoDB indexes.

Announcements contain `trackingCode`, submitter identity, phone, optional email, category, selected stations, delivery mode, script or audio URL, preferred date and slot, price estimate, workflow status, schedule and air timestamps, editorial notes, and reviewer data. Allowed statuses are `pending_review`, `quote_confirmed`, `payment_pending`, `approved`, `scheduled`, `aired`, `edits_requested`, and `rejected`.

Classified submissions contain `trackingCode`, advertiser name, phone, stations, category, script, optional audio URL, requested dates, workflow status, notes, schedule and air timestamps, and reviewer data. The status and creation time compound index supports the admin queue.

Listener reactions contain station, reaction, session ID, hashed device token, source, and creation time. MongoDB automatically expires these documents after seven days through the TTL index. The unique station, session and device index prevents repeated records from the same vote identity.

## 4.4 Document relationships

MongoDB records use embedded objects, arrays, plain identifiers, URLs, and `Schema.Types.Mixed` values rather than relational foreign keys. Integrity between related documents is maintained by application services and validation. Operations that change multiple documents should use MongoDB transactions when the configured deployment supports them.

```mermaid
erDiagram
  USER {
    ObjectId _id
    string email
    string role
    string status
  }
  RADIO_STATION {
    ObjectId _id
    string frequency
    string stream
    boolean enabled
  }
  SCHEDULE_ENTRY {
    ObjectId _id
    string station
    string programme
    string day
  }
  NEWS_ARTICLE {
    ObjectId _id
    string sourceUrl
    string slug
    date publishedAt
    object localizations
  }
  MEDIA_ASSET {
    ObjectId _id
    string url
    string publicId
    string kind
  }
  ANNOUNCEMENT {
    ObjectId _id
    string trackingCode
    array stations
    string status
  }
  CLASSIFIED_SUBMISSION {
    ObjectId _id
    string trackingCode
    array stations
    string status
  }
  LISTENER_REACTION {
    ObjectId _id
    string station
    string reaction
    date createdAt
  }
  USER ||--o{ NEWS_ARTICLE : edits_through_CMS
  RADIO_STATION ||--o{ SCHEDULE_ENTRY : has
  RADIO_STATION ||--o{ LISTENER_REACTION : receives
  RADIO_STATION ||--o{ ANNOUNCEMENT : selected_by
  RADIO_STATION ||--o{ CLASSIFIED_SUBMISSION : selected_by
  NEWS_ARTICLE o|--o{ MEDIA_ASSET : references
```

The diagram shows logical application relationships, not enforced MongoDB foreign keys.

## 4.5 Data safety and backup

MongoDB production should use an authenticated managed deployment with TLS, restricted network access, automated snapshots, and point-in-time recovery when supported by the chosen MongoDB service tier. Backups must be restored into an isolated environment during regular recovery tests. Credentials belong in Vercel encrypted environment settings and must never be committed.

# Section 5: News and Media Pipeline

## 5.1 Official news ingestion

The ingestion service is implemented in `src/lib/news-ingestion.ts` and invoked by `/api/cron/news-ingestion` or `npm run news:ingest`. It reads official Radio Pacis content, extracts source identifiers, URLs, titles, timestamps, body content and images, sanitizes article HTML, uploads or binds eligible imagery, prepares localizations, and upserts records in MongoDB.

```mermaid
sequenceDiagram
  participant Cron as Vercel Cron
  participant Route as News ingestion route
  participant Source as RadioPacis.org
  participant Worker as Ingestion service
  participant Translate as Translation helper
  participant Media as Cloudinary
  participant Mongo as MongoDB NewsArticle
  Cron->>Route: Authenticated scheduled GET
  Route->>Worker: Start ingestion
  Worker->>Source: Fetch official posts or pages
  Source-->>Worker: Article data and media references
  Worker->>Worker: Normalize, sanitize and deduplicate
  Worker->>Translate: Prepare supported localizations
  Translate-->>Worker: Localized fields or English fallback
  opt Article has a valid image
    Worker->>Media: Upload or resolve image
    Media-->>Worker: Cloudinary URL
  end
  Worker->>Mongo: Upsert by source URL and identifiers
  Mongo-->>Worker: Created or updated record
  Worker-->>Route: Counts and errors
```

Articles without an image retain empty image fields. Public cards then use the text-only presentation instead of recycling a generic placeholder.

## 5.2 Cloudinary

`src/lib/cloudinary.ts` and media helpers configure Cloudinary operations. Next Image allows `res.cloudinary.com`. Cloudinary is used for web-deliverable media. Local station artwork may also be served from `public/media`. Private broadcast archive masters require access controls appropriate to their rights; the repository's `ArchiveAsset` model keeps `masterStorageKey` excluded from normal query results.

## 5.3 Live audio boundary

The portal plays station stream URLs, but this repository does not define the physical contribution chain, codecs, transcoder, origin redundancy, or upstream provider. Operational documentation for those external systems must come from Radio Pacis Broadcast Engineering or the stream provider. This report intentionally does not invent that infrastructure.

# Section 6: Functional Workflows

## 6.1 Advert tracking

Tracking references are normalized to uppercase and validated. The public API searches announcement and classified records and returns a safe status projection. It does not return phone numbers, email addresses, internal notes or reviewer details.

```mermaid
stateDiagram-v2
  [*] --> PendingReview
  PendingReview --> EditsRequested: Editor requests changes
  EditsRequested --> PendingReview: Advertiser resubmits
  PendingReview --> Approved: Editorial approval
  Approved --> Scheduled: Station and time assigned
  Scheduled --> Aired: Broadcast recorded
  PendingReview --> Rejected: Editorial rejection
  Aired --> [*]
  Rejected --> [*]
```

```mermaid
sequenceDiagram
  actor User
  participant Card as AdvertTrackingCard
  participant API as Advert tracking API
  participant Mongo as MongoDB
  User->>Card: Enter RP-LOVE-8942
  Card->>Card: Trim, uppercase and validate
  Card->>API: GET with encoded code
  API->>Mongo: Find matching advert record
  alt Found
    Mongo-->>API: Advert document
    API-->>Card: Public status projection
    Card-->>User: Render progress timeline
  else Missing
    API-->>Card: Not found response
    Card-->>User: Unrecognised reference message
  end
```

## 6.2 Listener reactions

The browser generates a session identity, selects a station and sends one of four permitted reactions. Socket.IO is preferred when `NEXT_PUBLIC_REALTIME_URL` is configured. HTTP routes provide an application fallback. MongoDB stores events and expires them after seven days. The studio page reads recent totals and receives live updates.

## 6.3 Web Push

The listener explicitly grants notification permission. The browser creates a push subscription using the public VAPID key and posts it to `/api/notifications/subscribe`. The server stores it in MongoDB. Authorized administrators create breaking or sponsored campaigns through `/admin/notifications`. The server signs payloads with the VAPID private key. Browser push services deliver them to `sw.js`, which shows the notification and opens its deep link when selected.

## 6.4 Administration workflow

```mermaid
sequenceDiagram
  actor Staff
  participant Login as Admin login
  participant Auth as Authentication service
  participant Mongo as MongoDB User
  participant Cookie as HTTP-only session cookie
  participant Admin as Protected admin route
  Staff->>Login: Submit email and password
  Login->>Auth: Authenticate
  Auth->>Mongo: Find user including password hash
  Mongo-->>Auth: User document
  Auth->>Auth: bcrypt comparison, status and role normalization
  alt Valid and active
    Auth->>Cookie: Sign JWT and set secure cookie
    Cookie-->>Staff: Session established
    Staff->>Admin: Open control page
    Admin->>Auth: Verify JWT and permission
    Auth-->>Admin: Authorized session
  else Invalid, suspended or unassigned
    Auth-->>Login: Safe specific failure code
  end
```

# Section 7: Security and Access Control

## 7.1 Authentication

Passwords are hashed through bcrypt with cost 12. Sessions are signed using `jose` with HS256 and stored in the `rp_admin_session` cookie. The cookie is HTTP-only, SameSite Lax, scoped to `/`, secure in production, and lasts 8 hours or 30 days when Remember Me is selected.

The configured super administrator can act as recovery access if MongoDB is unavailable. Credential comparison uses SHA-256 and `timingSafeEqual`. In normal operation, the account is stored in MongoDB with a bcrypt password hash. Production must provide a strong `SESSION_SECRET` because the code contains a development fallback that is not suitable for deployment.

## 7.2 Roles and permissions

Implemented normalized roles are Super Admin, Station Administrator, Content or Editor Lead, Media and Broadcast Manager, Commercial or Ad Manager, and Community and Engagement Moderator. Legacy `admin` and `editor` values normalize to current roles.

| Permission | Super Admin | Station Admin | Content Lead | Media Manager | Commercial Manager | Community Mod |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| `system.manage` | Yes | No | No | No | No | No |
| `users.manage` | Yes | No | No | No | No | No |
| `licenses.manage` | Yes | No | No | No | Yes | No |
| `stations.manage` | Yes | Yes | No | Yes | No | No |
| `content.manage` | Yes | No | Yes | No | No | No |
| `media.manage` | Yes | No | Yes | Yes | No | No |
| `commercial.manage` | Yes | No | No | No | Yes | No |
| `community.manage` | Yes | No | No | No | No | Yes |

The primary protected super-admin record includes `protectedAccount`. User management must prevent other users from suspending, deleting, demoting or replacing that protected identity.

## 7.3 Required controls

- Keep secrets in encrypted deployment settings.
- Require HTTPS for production.
- Validate and sanitize all client input.
- Sanitize imported article HTML.
- Restrict Cloudinary uploads to authorized media roles.
- Rate limit login, public submissions, reactions and AI chat.
- Never return password hashes or protected account fields.
- Check permission in API handlers, not only in navigation.
- Record security-relevant administrative operations.
- Rotate the recovery password after use.
- Remove dead push subscriptions after browser services return expiration responses.
- Keep the service worker from caching deployment JavaScript chunks.

# Section 8: Deployment and Operations

## 8.1 Vercel deployment

The application builds with `npm run build`, which runs `next build --webpack`. Vercel deploys immutable builds from the connected Git repository. `vercel.json` registers the daily news-ingestion cron. Preview deployments should use non-production or read-only data where possible.

The verified local release checks are:

```text
npm run lint
npx tsc --noEmit
npm run build
```

## 8.2 Environment configuration

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_DB_NAME` | MongoDB database, default `radio_pacis` |
| `MONGODB_DIRECT_HOSTS` | Optional direct hosts for SRV fallback |
| `MONGODB_REPLICA_SET` | Optional replica-set name for direct fallback |
| `SESSION_SECRET` | Session JWT signing secret |
| `SUPER_ADMIN_NAME` | Recovery administrator name |
| `SUPER_ADMIN_EMAIL` | Recovery administrator email |
| `SUPER_ADMIN_PASSWORD` | Recovery administrator password |
| `NEXT_PUBLIC_SITE_URL` | Canonical public URL |
| `NEXT_PUBLIC_REALTIME_URL` | Optional Socket.IO service URL |
| `REALTIME_PORT` | Optional Socket.IO server port |
| `REALTIME_ALLOWED_ORIGINS` | Socket.IO CORS allowlist |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Browser-visible push public key |
| `VAPID_PRIVATE_KEY` | Server-only push signing key |
| `VAPID_SUBJECT` | Push operator identity |
| `RESEND_API_KEY` | Transactional email provider key |
| `EMAIL_FROM` | Verified sender identity |
| `CORPORATE_MEDIA_KIT_URL` | Approved media kit URL |
| `LUGBARA_TRANSLATION_API_URL` | Optional Lugbara translation endpoint |
| `LUGBARA_TRANSLATION_API_KEY` | Optional translation credential |

Cloudinary variables used by the media helper must also remain server-only except values specifically designed for public delivery.

## 8.3 Scheduled and manual tasks

| Command | Function |
|---|---|
| `npm run db:bootstrap` | Create or update initial administrator and system data |
| `npm run db:import` | Import official legacy content |
| `npm run db:schedule` | Seed official schedule data |
| `npm run db:podcasts` | Seed podcast data |
| `npm run db:ayiko` | Seed staff data |
| `npm run media:localize` | Store supported media locally |
| `npm run news:ingest` | Run news ingestion manually |
| `npm run push:keys` | Generate VAPID keys |
| `npm run realtime:start` | Start the optional Socket.IO process |
| `npm run db:data-licensing` | Run data-licensing migration script |
| `npm run db:news-cms` | Run news CMS migration script |

# Section 9: Monitoring, Maintenance and Recovery

## 9.1 What must be monitored

Vercel logs and deployment checks cover the application build and server route execution. MongoDB monitoring must cover connection availability, pool saturation, query latency, storage, index use, and replication health when a replica set is used. The Socket.IO process needs connection counts, reaction rates, acknowledgement errors and MongoDB write failures. Each configured station stream requires an external playback probe because the application cannot determine upstream broadcast health from an HTTP URL alone.

Recommended alerts include application 5xx rate, authentication failures, news-ingestion failure, database connection failure, expired push subscriptions, translation-provider failure, Cloudinary upload failure, reaction write failure, and station stream unavailability.

## 9.2 MongoDB recovery

Use the backup and point-in-time features of the actual MongoDB hosting service. Backups should include all application collections and indexes. At least quarterly, restore a backup into an isolated database, connect a staging build, compare document counts, confirm unique indexes, authenticate a test administrator, retrieve public content, and exercise an advert tracking lookup.

Before a destructive data correction, export the exact affected documents and record the query used. Do not run broad delete or update commands without first testing the filter through a read-only query.

```mermaid
flowchart TD
  Alert[Monitoring or user report] --> Triage[Identify application, MongoDB, stream or provider scope]
  Triage --> App{New application release?}
  App -->|Yes| Rollback[Rollback Vercel deployment]
  App -->|No| Database{MongoDB failure?}
  Database -->|Yes| Provider[Check MongoDB service and connectivity]
  Provider --> Restore{Integrity loss confirmed?}
  Restore -->|Yes| Isolate[Restore backup to isolated MongoDB database]
  Isolate --> Validate[Validate documents, indexes and application workflows]
  Validate --> Cutover[Controlled connection cutover]
  Database -->|No| Stream{External stream failure?}
  Stream -->|Yes| Broadcast[Escalate to station or stream provider]
  Stream -->|No| Integration[Check Cloudinary, email, translation or push provider]
  Rollback --> Verify[Run production smoke tests]
  Cutover --> Verify
  Broadcast --> Verify
  Integration --> Verify
  Verify --> Review[Document cause and corrective actions]
```

## 9.3 Routine checks

Daily checks cover all four streams, failed ingestion, database connectivity, submission queues and security alerts. Weekly checks cover broken links, stale push subscriptions, admin access changes, Cloudinary failures and unresolved workflows. Monthly checks cover role assignments, protected super-admin state, dependency updates, backup success and capacity. Quarterly checks include a MongoDB restore exercise, session-secret review, VAPID and provider credential review, and an accessibility regression pass.

## 9.4 Ownership

Platform Engineering owns the Next.js application, MongoDB integration, deployment, authentication and APIs. Editorial owns newsroom accuracy, sanitization decisions and publishing workflows. Broadcast Engineering owns the external studio encoders and stream providers. Commercial Operations owns advert, sponsorship, syndication and licensing state. Community staff own inquiries and moderation. Super Admin owners control users, settings and protected system access.

Any future change to a different database must be treated as a separate approved architecture project. Until such a migration is implemented and verified, MongoDB and Mongoose are the documented and operational data architecture of Radio Pacis.
