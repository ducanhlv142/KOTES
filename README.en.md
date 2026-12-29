<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/kuvko-logo-horizontal-on-dark.svg" />
    <img src="public/brand/kuvko-logo-horizontal-color.svg" alt="KUVKO" height="64" />
  </picture>
</p>

# KOTES

[Tiếng Việt](README.md) · **English**

A lunar–solar calendar and reminder assistant for Vietnamese families: **death anniversaries (giỗ), birthdays, wedding days, Tết and other festivals, and the 1st and 15th of every lunar month**. KOTES converts lunar dates to solar dates every year and reminds the whole family ahead of time. It also includes divination tools, an offline knowledge base and an AI assistant.

KOTES runs on the web (installable to the Home Screen), on iOS/Android and on Windows/macOS. The web, phone and desktop apps are available in Vietnamese, English, Chinese, Japanese and Korean; reminders, digests and sign-in emails follow each person's language.

## Contents

- [Run it on your computer](#run-it-on-your-computer)
- [Install on iPhone](#install-on-iphone)
- [Features](#features)
- [For developers](#for-developers)
- [More documentation](#more-documentation)

## Run it on your computer

**Windows:** double-click `kotes.bat`. **macOS/Linux:** `./kotes.sh`.

`kotes.bat` works in two places: inside the code folder it runs that code; copied on its own to the Desktop, it downloads the code to `%USERPROFILE%\KOTES` on first run. Before running it checks for Git and Node.js 22+ (installing them with winget if missing), then shows a menu: run, run with an HTTPS tunnel for iPhone, run without updating, rebuild, reinstall dependencies, development mode, edit `.env`, create a Desktop shortcut, open the folder. Passing options (e.g. `kotes.bat --tunnel`) skips the menu. CI runs this file on Windows whenever it changes.

The first run takes a few minutes; later runs take seconds. Each time, the script:

1. Pulls the latest code from git (skipped if you have uncommitted changes).
2. Installs dependencies, **only when `pnpm-lock.yaml` changed**.
3. Creates `.env` if it's missing and generates `AUTH_SECRET` and push notification keys.
4. Updates the database.
5. Builds the app, **only when the source changed**.
6. Starts the web server and the reminder worker, then opens your browser.

Press Ctrl+C to stop.

| Option                                    | Effect                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------ |
| `--tunnel`                                | Opens a Cloudflare tunnel (HTTPS) for iPhone; the address is copied to the clipboard |
| `--dev`                                   | Development mode (`pnpm dev`, no build)                                              |
| `--port 3000`                             | Change the port                                                                      |
| `--no-pull` · `--rebuild` · `--reinstall` | Don't pull · rebuild · reinstall dependencies                                        |
| `--no-worker` · `--no-open`               | Don't run the reminder worker · don't open the browser                               |

No account needed: the sign-in page has **Use it now, no sign-in needed**; data belongs to that browser and can be moved into an account later. If you do sign in without email configured, the 6-digit code and link are printed in the running window. The script keeps its state in `.kotes-local/` (not committed).

## Put it online for the family

`kotes.bat` only runs while your computer is on. For an `https://` link that stays up, rent an Ubuntu VPS and double-click **`Phat-hanh.bat`**. It asks for the IP and domain (optional), copies your existing data if you agree, installs everything and prints the link. Double-click again to publish updates. Details (in Vietnamese): [DEPLOY.md](DEPLOY.md).

## Install on iPhone

No Mac needed.

1. On your laptop, run `kotes.bat --tunnel` and copy the `https://….trycloudflare.com` address it prints.
2. Open that address in **Safari** on the iPhone → Share → **Add to Home Screen**.
3. Open KOTES from the Home Screen and tap **Use it now, no sign-in needed**, or enter your email and type the 6-digit code you receive.
4. Settings → **Turn on notifications**.

For a permanent address, deploy to a VPS ([DEPLOY.md](DEPLOY.md)). For a real iOS app (with custom notification sounds), build with EAS; this needs an Apple Developer account. Full guide and troubleshooting (in Vietnamese): [docs/INSTALL_IPHONE.md](docs/INSTALL_IPHONE.md).

## Features

### Calendar

- **Today:** a calendar sheet with the solar and lunar dates, the Can Chi (sexagenary) name, the solar term and auspicious hours, with the moon drawn in its real phase. Moving to the next day tears the sheet off; going back puts it back. Swipe left/right on phones or use ←/→ on desktop. Below it is a list of the next 60 days.
- **Month view:** solar and lunar dates side by side. The 1st and 15th lunar days are highlighted in gold (with a moon on the 15th); Sundays and public holidays are in red. A gold bar marks a good day, a grey bar a day to avoid major matters; select a day to see what it suits, what to avoid and which birth years it clashes with.
- **Good days:** choose what you are planning (wedding, building, moving, opening a business, signing, buying, travelling, worship, grave work) and the people involved; KOTES suggests the most suitable days with reasons, and one tap turns a day into an event with reminders.
- **Lunar ↔ solar converter:** runs entirely on the device, no network or sign-in needed.
- **Accurate Vietnamese lunar calendar:** Hồ Ngọc Đức's astronomical algorithm in UTC+7 (unlike the Chinese calendar in UTC+8, so Tết falls on a different day in 1985, 2007, 2030…). Covers 1900–2100, with leap months, Can Chi and the 24 solar terms.
- **Vietnamese holidays:** statutory holidays, traditional festivals and the 1st/15th of each lunar month, each of which can be turned on or off. From 2027 it includes the new 27/7 and 24/11 days off under the amended law passed on 21 November 2026.

### Events

- Death anniversaries, birthdays, wedding days and other anniversaries, on the lunar or solar calendar, repeating yearly, monthly or once. KOTES counts "the Nth death anniversary" or "turns N" and previews the next occurrence as you type.
- Handles the hard cases: anniversaries in a **leap month** (observe in the regular month, the leap month, or both), **day 30** in a 29-day month (move to the 29th or the 1st of next month), and **February 29**.
- **Quick add in one sentence** (the AI understands the sentence; dates are always computed by code), **import from a photo** of a notebook (photos are not stored), CSV and JSON import/export.

### Reminders

- **Custom reminders per event:** up to 10. For each one, pick how many days before (0–365) or a date on the calendar, and a time. Defaults: 3 days before, 1 day before and on the day at 07:00.
- **Reminders for the 1st and 15th lunar days** without creating events: choose the days, remind on the day or several days ahead, pick the time, channels and sound. The full moons of months 1, 7 and 8 get their festival names.
- **Channels:** notifications on the device (web and app), email, Telegram. A daily or weekly morning digest.
- Notifications have **Remind me in 1 hour** and **All prepared** buttons.
- **Sounds in the phone app:** temple bell, gong, wooden fish, wind chime, zither, bamboo flute or the default sound; set one for everything or per event, with a preview. Browser notifications (including the iPhone Home Screen app) can't change the sound because browsers don't allow it.
- Reminders follow **each person's time zone**, are never sent twice, and if the worker has been down for more than 6 hours old reminders are skipped instead of arriving late.

### Family

- **Family groups:** invite by link or email, with owner / can edit / view only roles. Everyone in the group sees its events and gets reminded.
- **Assign** preparation tasks to people, for one year or every year.
- **Family tree:** a tree you can drag and zoom, covering both sides of the family. Age at death shows under each name; select a person for dates, the next memorial and relatives. Unknown dates show as `?`. Start with any generation and add older ones later. Pick one of 5 tree styles (red lacquer, old paper, lotus pond, banyan tree, moonlit night) and name the clan shown on it. KOTES creates birthdays for the living and death anniversaries for those who have passed.
- **Calendar sync (ICS)** to Google Calendar or the iPhone Calendar, with lunar anniversaries converted to solar dates.

### Divination

Calculations are done by tested code; the AI (or pre-written text when AI is off) only interprets. Results are always labeled as entertainment/reference, never predict illness or accidents, never give investment advice and **never produce lottery or betting numbers**. Divination texts are in Vietnamese.

| Group         | Systems                                                                                                                                                                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vietnamese    | Auspicious days and hours (what to do and avoid, 28 mansions, taboo days), age and yearly fortune (Tam Tai, Kim Lâu, Hoang Ốc, Cửu Diệu), compatibility, Tử Vi Đẩu Số, Bát Trạch, temple lots (100 Guan Yin lots), Bói Kiều (full text, 3,254 lines), dream interpretation (114 symbols) |
| International | Tarot (original 1909 art), I Ching (coins, Plum Blossom; all 384 line texts in Ngô Tất Tố's translation), numerology, Western astrology, Bazi/Saju, Nine Star Ki, Jyotish, Maya Tzolk'in, Chaldean, Lenormand, runes, Omikuji                                                            |
| From a photo  | Palm reading, tea leaves/coffee grounds, face reading (requires separate consent; photos are not stored)                                                                                                                                                                                 |
| JSON packs    | Drop a file into `divination-packs/` and the app loads it without a rebuild                                                                                                                                                                                                              |

Birthplaces come from 54,000 GeoNames places (every place over 5,000 people plus every town in Vietnam), searchable with or without accents, by older names (Saigon) or in Chinese characters; if nothing matches, the server also asks OpenStreetMap. Dates and times are picked on a calendar that shows lunar days and a 12 double-hour chart, or typed.

Readings can be saved as an image to share (without the question or personal data).

### Offline knowledge base

16 knowledge packs with 476 entries on calendar science, the traditional almanac, customs, Tử Vi, Bazi, I Ching, Tarot, feng shui, numerology, folk literature, the full text of The Tale of Kiều and photo-reading terms. Built to the KOLF Knowledge Engineering Standard V1.0:

- Every entry has a source or is marked as written by KOTES, with a confidence label. Lookup tables are tested against the code.
- Search it on the **Knowledge** page. The chat assistant searches it, cites sources, and says when data is missing instead of making things up.
- Packs changed after sealing, or containing text aimed at the AI, are not loaded.

The content is in Vietnamese. Details: [docs/knowledge/](docs/knowledge/README.md).

### AI assistant

- **Sign in to your own AI** under Settings → AI, with no files to edit: OpenRouter (Claude, GPT, Gemini, DeepSeek and free models), ChatGPT Plus/Pro (when KOTES is opened on the computer that runs it), or paste a Gemini, Claude or OpenAI key. It also works without a KOTES sign-in. Keys are encrypted with `AUTH_SECRET` before they are saved.
- The server owner can also provide shared AI through Claude (`ANTHROPIC_API_KEY`) or a local model such as Ollama (`AI_PROVIDER=local`). Without AI, every core feature still works.
- The **chat assistant** looks up the user's real data (calendar, events, date conversion, knowledge base) instead of guessing.
- Per event: preparation checklists, messages, gift ideas.
- Hourly/daily usage limits; users can turn AI off in Settings.

### Interface

- A dark "KUVKO moonlit night" theme: night background like the logo, the logo's violet as the accent, vermilion for Sundays and holidays, gold for the lunar calendar. The web and phone apps share the palette and the moon phase calculation.
- The shared KUVKO logo is used instead of the KOTES wordmark.
- All animation is turned off when the device has "reduce motion" on.
- Installable as an app (PWA); pages you've opened work offline.

## For developers

### Stack

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · Prisma 7 (SQLite via libSQL, or PostgreSQL) · Auth.js (magic link + Google) · Zod · Vitest · Playwright. Phone app: Expo (React Native). Desktop app: Tauri 2.

### Commands

```bash
pnpm install
cp .env.example .env          # set AUTH_SECRET (openssl rand -base64 32)
pnpm exec prisma migrate dev
pnpm db:seed                  # sample data, account demo@kotes.local
pnpm dev                      # http://localhost:3000
pnpm worker                   # reminder worker (second terminal)
```

| Command                                                                 | What it does                                                   |
| ----------------------------------------------------------------------- | -------------------------------------------------------------- |
| `pnpm lint` · `pnpm typecheck` · `pnpm format`                          | Check and format code                                          |
| `pnpm test`                                                             | Unit tests (Vitest)                                            |
| `pnpm e2e`                                                              | E2E tests (Playwright), after `pnpm build`                     |
| `pnpm knowledge:check` · `pnpm knowledge eval` · `pnpm knowledge:build` | Check the knowledge base, run the evaluation set, rebuild it   |
| `python3 scripts/gen-icons.py` · `python3 scripts/gen-sounds.py`        | Regenerate icons from the logo, regenerate notification sounds |
| `pnpm telegram:webhook`                                                 | Register the Telegram bot webhook                              |

### Layout

```
src/app              pages and API (Next.js App Router)
src/modules          events, people, family, reminders, notifications, ai,
                     divination, knowledge, interop, apps
src/worker           reminder worker (runs separately)
src/i18n             interface strings (vi is the source; en, zh, ja, ko must match its keys)
packages/core        shared by web and apps: lunar calendar, recurrence, holidays,
                     time zones, moon phase, sounds, Vietnamese text
apps/mobile          iOS/Android app (Expo)
apps/desktop         Windows/macOS app (Tauri 2)
knowledge-packs/     knowledge packs (generated from knowledge/ by the pipeline)
knowledge/           source data, pack build scripts, source catalog, evaluation set
divination-packs/    extra divination packs in JSON
public/brand/         official KUVKO logo files (kuvko-brand v1.0.0), never edited by hand
data/places.tsv.gz   54,000 birthplaces (GeoNames, built by scripts/gen-places.mjs)
prisma/              schema and migrations
scripts/             kotes.mjs (one-click launcher), icon, sound and lunar fixture generators
e2e/                 E2E tests
```

### Adding a language

1. Add the code to `LOCALES` in `packages/core/src/i18n.ts`, then the calendar text (weekdays, months, solar terms, holiday names, event types).
2. Copy `src/i18n/messages/en.ts` to a new file, translate it and register it in `src/i18n/messages/index.ts`.
3. `pnpm test` fails if any key or `{placeholder}` is missing.

Then add text for the remaining parts:

- Reminders and digests: `NOTIFY_TEXT` in `src/modules/notifications/message.ts`, 1st/15th titles in `src/modules/reminders/lunar.ts`.
- Sign-in email: `src/modules/notifications/signin-email.ts`.
- Phone app: `apps/mobile/src/lib/i18n.tsx` (TypeScript fails if a key is missing).
- Desktop app: `apps/desktop/src/launcher.js`, `desktop-notify.js` and the tray menu in `src-tauri/src/lib.rs`.

### Environment variables

See `.env.example`. Main groups:

| Variable                                                                   | Used for                                                                         |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                             | Database (default SQLite `file:./dev.db`)                                        |
| `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST`                               | Sign-in                                                                          |
| `EMAIL_SERVER`, `EMAIL_FROM`                                               | Sign-in links and email reminders                                                |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`                   | Browser notifications (generate with `npx web-push generate-vapid-keys`)         |
| `EXPO_ACCESS_TOKEN`                                                        | iOS/Android app notifications (when Expo push security is on)                    |
| `ANTHROPIC_API_KEY`, `AI_MODEL`, `AI_LIMIT_HOUR`, `AI_LIMIT_DAY`           | AI with Claude                                                                   |
| `AI_PROVIDER=local`, `LOCAL_AI_URL`, `LOCAL_AI_MODEL`, `LOCAL_EMBED_MODEL` | AI and semantic search with a local model                                        |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`   | Telegram bot                                                                     |
| `PLACES_ONLINE`                                                            | Set to `0` to search birthplaces only in the offline list, without OpenStreetMap |
| `KNOWLEDGE_PACKS_DIR`, `DIVINATION_PACKS_DIR`                              | Extra knowledge / divination pack folders                                        |

### Main API

Requires sign-in (cookie, or `Authorization: Bearer kt_…` for apps), except `GET /api/holidays` and ICS links.

| Method               | Path                                             | Description                                      |
| -------------------- | ------------------------------------------------ | ------------------------------------------------ |
| GET / POST           | `/api/events`                                    | List / create events (with `reminders`, `sound`) |
| GET / PATCH / DELETE | `/api/events/:id`                                | Read / update / delete                           |
| GET                  | `/api/agenda?from=YYYY-MM-DD&days=30&holidays=1` | Upcoming events and holidays                     |
| GET                  | `/api/holidays?year=2026`                        | Holidays and their solar dates for a year        |
| PUT                  | `/api/holidays/prefs`                            | Turn a holiday on or off                         |
| GET / PUT            | `/api/me/notify`                                 | Default sound, 1st/15th lunar reminders          |
| POST                 | `/api/push/test`                                 | Send a test notification (with sound)            |
| GET                  | `/api/me` · POST/DELETE `/api/devices`           | User info, register a device for notifications   |
| GET                  | `/api/knowledge?q=…` · `/api/knowledge/:id`      | Search the knowledge base                        |
| GET                  | `/api/ics/<token>.ics`                           | ICS feed for calendar sync                       |

Permissions: personal events are visible only to their owner; group events follow the owner / can edit / view only roles.

### Phone and desktop apps

The repo is a pnpm workspace: the web app at the root, shared `packages/core`, and `apps/mobile` and `apps/desktop` with their own READMEs. The phone app follows the device language (changeable in Settings); the desktop app wraps the web app, and its tray menu follows the system language.

- The phone app also works without a server: `packages/core/src/local/book.ts` answers the same API paths the app calls, with data kept in a file on the phone. When the server is off, the app shows its saved copy.
- Apps sign in through the server's `/connect` page; the server issues a `kt_…` token (only its hash is stored), revocable in Settings → Connected apps.
- App notifications go through Expo push. iOS plays the sound named in the push; Android uses one channel per sound.
- GitHub Actions: **CI** (lint, typecheck, test, build, E2E, Docker, knowledge base rebuild), **Mobile (Expo)** (typecheck, bundle; EAS build on manual run), **Desktop (Tauri)** (Windows and macOS builds on manual run or a `v*` tag).

### Security

- **Headers:** a per-request nonce CSP (`src/proxy.ts`), clickjacking protection, `nosniff`, HSTS and a camera/microphone/location permissions policy (`next.config.ts`).
- **Sign-in:** single-use email links; each address can request 3 links per 10 minutes and 10 per day, each IP 10 per 10 minutes (`src/lib/rate-limit.ts`). App tokens are stored hashed.
- **Data:** owner and group-role permissions, Zod validation of all input, photos sent to AI are not stored.
- **Dependencies:** `pnpm audit --prod` is clean; patches for transitive packages live under `overrides` in `pnpm-workspace.yaml`.

### Switching to PostgreSQL

```bash
pnpm db:provider postgresql   # switch the schema provider
# set DATABASE_URL=postgresql://… then
pnpm exec prisma db push
```

The Docker setup in [DEPLOY.md](DEPLOY.md) uses PostgreSQL out of the box.

### Testing

- Lunar calendar: Tết dates, round trips for every day 1900–2100, independently checked against the `ephem` astronomy library.
- The moon phase computed in `packages/core` is within 0.5° of `astronomy-engine` over 10 years.
- Knowledge base: lookup tables against the code, an evaluation set with reference sources, prompt-injection checks, offline operation.
- E2E runs on both phone and desktop viewports, in Vietnamese and English.

## More documentation

- [DEPLOY.md](DEPLOY.md): deploy to a VPS with `Phat-hanh.bat` or Docker Compose, with HTTPS.
- [docs/INSTALL_IPHONE.md](docs/INSTALL_IPHONE.md): install on iPhone (web app, EAS, Expo Go).
- [docs/knowledge/](docs/knowledge/README.md): architecture, sources, licenses, coverage report and how to update the knowledge base.

These documents are in Vietnamese.

## Roadmap

Done: lunar calendar, events and recurrence, interface and PWA, reminders and worker, AI, family and family tree, import/export, Telegram, ICS, E2E, Docker, divination, iOS/Android and Windows/macOS apps, 5 languages across web, apps and reminders, offline knowledge base, moonlit-night theme, custom reminders, 1st/15th lunar reminders, notification sounds.

Next: integration into Kuniveser, expert review of the customs and divination content, English versions of the divination texts and knowledge base.
