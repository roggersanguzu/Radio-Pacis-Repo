# Radio Pacis system review - 1 November 2026

This is a source review and automated runtime verification of the existing application, followed by implementation fixes. It is not a screenshot-based visual audit. No browser capture/control tool was available in this session. The reviewed changes are included in the user-requested commit; no deployment or push was performed.

## Findings and implemented fixes

### 1. Language selection and content coverage - improved, external service dependent

The public locale router already supports English, Kiswahili, French and Arabic. The root layout sets the HTML language and Arabic RTL direction. The selector previously discarded query parameters and anchors when changing language; it now preserves both.

The old automatic translator excluded the player, page headings, header, assistant and footer by CSS selector. It ran only three timed passes, capped collection at 180 strings, skipped option labels, and did not translate input placeholders or accessible labels. The API silently cut every submitted string at 350 characters, potentially replacing complete paragraphs with partial text.

The translator now observes later text/attribute changes and route transitions, drains batches without the old page-wide cap, handles placeholders, accessible labels, image alternatives and option labels, uses the existing phrase dictionary, aborts requests on cleanup and tracks nodes already translated. Authored input, editable article bodies, code, explicit opt-outs and the admin login dialog are excluded. Input values and stored content are not modified. The translation API validates requests and preserves complete strings within its documented bounds (five strings, 10,000 characters per string, 12,000 total). Cached translations use a new version so previously truncated results are not reused.

Home and news-list dates now use the selected locale. Live HTTP translation checks returned translated strings for all three non-English languages.

Remaining limits: machine translation is asynchronous and requires an available service. Source text may be visible before translation completes. Text nodes longer than 10,000 characters are not automatically translated. The `data-translation-ready` attribute reports partial failures. Human review of news translations is still needed. Persistent article translations use the separate DeepL/Google publication pipeline; neither provider key is configured locally, so automatic public-page translation currently fills that gap after hydration. This does not establish fully localized search indexing or metadata. Private dashboards retain their English administration language and are not covered by the public language selector.

### 2. Editor and media dark appearance - corrected at the shared theme level

Existing dark-mode rules covered several form controls, but the admin root did not define a complete independent palette. Many editors and nested surfaces still inherited light-mode CSS variables. Pasted rich text could also carry an explicit black text color onto a dark editor canvas.

Both admin themes now define paper, surface, text, secondary text and border variables. Editor pasted color styles inherit readable text colors. Carets, disabled input text and keyboard focus are explicitly handled. Formatting toolbars and word-count/footer rows wrap. Lists and quotations receive usable spacing. The existing server sanitizer strips pasted styles and unsafe markup before storage; regression tests exercise that behavior.

The editor role has both content and media permissions. Media/broadcast managers can upload and manage media but cannot publish news; tests confirm that separation. Content-library loading, status updates and deletion now expose errors rather than failing silently.

Remaining limits: the actual typing, paste, toolbar, link dialog, upload progress, focus management and publish interactions require a browser run. The link dialog has an accessible name and modal semantics, but a complete focus-trap/return-focus review remains necessary. No test articles, uploads or notifications were created in the connected database during this review.

### 3. Dashboard cards and controls - shared responsive fixes

Shared admin grids now account for the width of the workspace after the sidebar. Cards can shrink without text forcing adjacent columns apart. Action/analytics/system grids auto-fit with a safe minimum; filters stack on narrow screens. Header actions and editor controls wrap with gaps. Table content remains within horizontally scrollable containers. Long labels can wrap and card hover movement no longer pushes action cards into neighbouring controls.

These shared rules apply to the dashboard family rather than just one role's landing page. All 18 dashboard routes below returned HTTP 200, included the administration shell, and did not contain the generic error-boundary message. This proves server rendering, not completion of client data fetching or absence of visual collisions.

### 4. Public discovery section - replaced

The twenty equal-weight entry cards mixed duplicate listening destinations with private operational tools. The replacement gives listeners four clear destinations: live radio/schedule, community reporting, podcasts and partnerships. The lead panel uses an existing studio photograph and the remaining panels use the established brand palette. Every destination is locale-prefixed. Private operational tools remain accessible through administration.

### 5. News cards - refined

Home and archive news cards receive consistent borders, spacing, title hierarchy, imagery proportions and link placement. Decorative inset frames and sweeping overlays are removed from those cards. Missing-image cards now show the actual station brand and a newsroom label instead of the generic document/check icon and numbered placeholders from the supplied text. Home cards display category instead of an invented uniform reading time. Archive reading times remain an existing approximation.

### 6. Footer - rebuilt around listening and useful navigation

A listening invitation, larger editorial typography and a clear live-radio action anchor the footer. Existing station links, social destinations, contact details, newsletter, legal links and administrator access remain functional destinations. Link sizes, focus visibility, wrapping, spacing and mobile stacking are improved. Copyright follows the current year.

### 7. Alternate storage publishing consistency - corrected

The MongoDB PATCH path fetched only status/metadata, did not regenerate localized fields after editorial edits, and could replace an existing news category with Others during an unrelated status update. It now fetches the document, preserves the category when omitted and refreshes localized fields when translatable content changes, matching the MySQL path. This branch was source-reviewed; local runtime uses MySQL.

## Verification results

1. Production build: completed successfully, including TypeScript and static generation. Existing warning: some metadata exports lack metadataBase and fall back to localhost for social images. The final featured-programme implementation was also checked with a fresh production build.
2. TypeScript: `npx tsc --noEmit` passed, including the final presentation edits. Full-project `npm run lint` passed with zero warnings/errors. Both changed stylesheets passed PostCSS syntax parsing, and `git diff --check` passed.
3. Focused regression tests: `node --test scripts/test-interface-regressions.mjs` - 20 passed, zero failed. These cover sanitization, hyperlinks, category normalization, three-language content fallback, editor/media permissions, malformed translation input, long-paragraph translation, and English passthrough. External translation calls are mocked in this suite.
4. Live translations: Kiswahili, French and Arabic each returned HTTP 200 and translated all three supplied UI strings.
5. Public page/API checks: 14 successful HTTP responses. These cover /en, /sw, /fr, /ar, /en/news, /en/programmes, /en/programmes/podcasts, /en/contact, /admin/login, /api/stations, /api/search, /api/syndication/catalog, /api/schedule/on-air and /api/polls. Locale root markup matched the URL and Arabic had RTL direction.
6. Existing role smoke suite: 103 passed, zero failed, across six roles and 17 endpoints plus the unauthenticated guard. It reads data and submits an empty invalid upload; it does not publish content.
7. Administration render checks: 18 successful routes: overview, super-admin, content, cms, media, podcasts, stations, inquiries, announcements, notifications, classifieds, reconnections, diaspora, data-requests, monetization-overview, settings, users and account. Used a short-lived local signed review session, without creating a database user.
8. Visual screenshots, measured contrast across every component, responsive overlap detection, keyboard/screen-reader journeys, real streaming playback, push delivery, payment/advert workflows and end-to-end draft/upload/publish were not verified.

## Recommended next checks

- Open the public homepage/news and editor/media dashboards at phone, tablet and desktop sizes in both themes. Exercise long titles, long translated labels and browser zoom.
- In an isolated test database, create a draft, paste styled content, upload media, preview, publish, edit, unpublish and delete it; verify each supported locale.
- Configure and validate a publication translation provider if translations must be stored and indexed before the visitor opens a page.
- Consolidate the large legacy global stylesheet incrementally; repeated overrides increase the risk of future theme and breakpoint regressions.
- Add browser-driven regression coverage for content editing and the language selector when browser automation is available.


## Featured programmes follow-up and cleanup

The requested favourite-show section now uses an isolated CSS module with explicit light/dark palettes. Automated contrast checks require at least 4.5:1 for primary, secondary and accent text against both section and card surfaces. Real stored artwork is used, with the station logo as the missing-art fallback. Four distinct titles are selected after punctuation-insensitive deduplication, avoiding the duplicate English Sunday Mass import. The programme directory uses the same deduplication helper.

Existing MySQL weekly schedule rows supply category, station frequencies and localized weekday/time text when imported content has no meaningful metadata. An editorial override remains authoritative. Unscheduled programmes do not display made-up times. The cards link to actual locale-prefixed programme detail pages and the weekly schedule. New data continues through the existing MySQL repositories; this change performs no database writes or migration.

Cleanup removed 214 obsolete show/platform CSS selectors and their unused show animation keyframes, plus the old reveal-observer targets. More than 1,000 obsolete stylesheet lines were removed. The unused generated architecture PDF and print-only CSS were removed; the editable architecture, MySQL deployment guidance and this requested review are retained. The starter README was replaced with application-specific MySQL setup and validation instructions. A stylesheet comparison also verified that all 3,825 unaffected selector rules retain their original declarations and media contexts. A static import traversal found no orphaned source modules; imported compatibility wrappers and legacy storage/migration code remain because they are referenced.

Follow-up validation: all 20 focused tests pass, including programme deduplication, schedule enrichment without mutations, editorial overrides, locale links, localized weekdays, absent-schedule behavior and both-theme contrast. A read-only MySQL verification passed against the configured MySQL 5.7 database: all four required publishing tables exist, representative JSON metadata/localizations are valid and published content is present. HTTP checks confirmed four unique homepage cards in all four locales, valid schedule links, and HTTP 200 for all four English programme detail and artwork destinations (12 grouped checks).

The 4.5:1 contrast checks validate the defined palettes, not screenshots, image overlays or accessibility compliance across the whole application. Browser visual inspection remains unavailable in this session. Existing deployment checks must still set the production site URL and MySQL secrets in the host environment.
