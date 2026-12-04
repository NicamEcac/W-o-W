# Whispers of War — Tournament Platform
### Official Esports Platform for Infinity LK Esports

**Whispers of War** is a professional Mobile Legends: Bang Bang (MLBB) esports tournament platform designed for **Infinity LK Esports**. It provides automated team registration, Google Drive asset uploading, Google Sheets database synchronization, transactional emails dispatched from `infinitylanka.lk@gmail.com`, live match scheduling, dynamic standings computation with auditable tiebreakers, an interactive double-elimination playoff bracket, and a role-based Administration Portal.

---

## 1. Architecture Overview

- **Frontend**: React 18 + Vite + TypeScript + Tailwind CSS
- **Design Archetype**: Crimson and Obsidian Esports Theme (`#C1121F`, `#E63946`, `#780000`, `#050505`)
- **Typography**: Oxanium (Esports display headings) paired with Plus Jakarta Sans (UI body)
- **Backend & APIs**:
  - Full-stack Express server (`server.ts`) with RBAC session tokens, audit logging, and atomic result validation.
  - Serverless Google Apps Script backend (`scripts/apps-script/Code.gs`) bound to Google Sheets, Google Drive, and GmailApp.
- **Client Persistence**: React Store + LocalStorage caching with dynamic fallback when running offline or in preview mode.

---

## 2. Installation & Development

### Prerequisites
- Node.js 18.x or higher
- npm 9.x or higher

### Local Setup
```bash
# 1. Clone or download repository
git clone <repository-url>
cd whispers-of-war

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env

# 4. Start development server (Port 3000)
npm run dev
```

The application will be accessible at `http://localhost:3000`.

---

## 3. Environment Variables

Create a `.env` file in the root directory (modeled after `.env.example`):

```env
# Google Apps Script Web App Endpoint
VITE_GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec
NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec

# Optional: Host URL for self-referential links
APP_URL=https://whispersofwar.infinitylk.com
```

> **Security Note:** Never commit `.env` or `.env.local` to version control. All `.env*` files (except `.env.example`) are ignored in `.gitignore`.

---

## 4. Google Apps Script, Sheets & Drive Backend Setup

The entire cloud persistence layer runs directly on your official Google Workspace / Gmail account (`infinitylanka.lk@gmail.com`) at zero server cost.

### Step 1: Create a Google Spreadsheet
1. Sign in to `infinitylanka.lk@gmail.com` and open [Google Sheets](https://sheets.new).
2. Title the spreadsheet: `Whispers of War 2026 — Tournament Database`.
3. Copy the **Spreadsheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`

### Step 2: Create a Google Drive Folder
1. Open [Google Drive](https://drive.google.com).
2. Create a folder named `Whispers of War 2026 Assets`.
3. Copy the **Folder ID** from the URL:
   `https://drive.google.com/drive/folders/<FOLDER_ID>`

### Step 3: Deploy Google Apps Script
1. In your Google Sheet, click **Extensions > Apps Script**.
2. Replace the editor contents with the code located in `scripts/apps-script/Code.gs`.
3. In `Code.gs`, verify the configuration constants at the top:
   ```javascript
   SPREADSHEET_ID: '<YOUR_SPREADSHEET_ID>',
   DRIVE_FOLDER_ID: '<YOUR_FOLDER_ID>',
   ADMIN_EMAIL: 'infinitylanka.lk@gmail.com',
   ORGANIZATION_EMAIL: 'infinitylanka.lk@gmail.com',
   ```
4. Click **Deploy > New deployment**.
5. Select type **Web app**.
   - **Description**: `Whispers of War Production API`
   - **Execute as**: `Me (infinitylanka.lk@gmail.com)`
   - **Who has access**: `Anyone`
6. Click **Deploy** and grant the required permissions (Sheets, Drive, GmailApp).
7. Copy the generated **Web App URL** and set it in your `.env` as `VITE_GOOGLE_APPS_SCRIPT_URL`.

---

## 5. Official Email Authorization & Notification System

All correspondence is dispatched under the official branding of **Infinity LK Esports** from `infinitylanka.lk@gmail.com`:

1. **Submission Confirmation ("Under Review")**:
   Sent immediately to the team captain upon form submission. Contains their unique Registration ID (e.g. `WOW-2026-001`), full squad roster summary, and review timeline.
2. **Admin Notification**:
   Sent immediately to `infinitylanka.lk@gmail.com` with captain details, WhatsApp contact, roster breakdown, and a direct review link.
3. **Acceptance Email**:
   Triggered when a Super Admin approves a team. Informs the captain of their approved status, assigned tournament group (Group A, B, C, or D), and mandatory check-in steps.
4. **Respectful Rejection Email**:
   Triggered when a team is rejected. Outlines the specific review criteria (e.g., missing player info, invalid MLBB ID, duplicate registration) and encourages resubmission while slots remain.

---

## 6. Administration Portal & RBAC

Access the Administration Portal via `/admin/login` or the **Admin Portal** link in the footer.

### Administrator Accounts
| Role | Email | Permissions |
| :--- | :--- | :--- |
| **SUPER_ADMIN** | `infinitylanka.lk@gmail.com` | Full Authority: Registrations, Settings, CMS, Audit Logs, Match Scoring |
| **SUPER_ADMIN** | `superadmin@whispersofwar.lk` | Backup Tournament Director Account |
| **MATCH_ADMIN** | `referee@whispersofwar.lk` | Scoped to Match Results, In-game Kills, Durations, and Walkovers |

Passwords are **not** stored in the website. They are set on the Google Apps Script backend by running `setupAdminAccounts()` in `Sync.gs` (stored hashed in Script Properties), and every login is checked there.

### Shared Tournament Data
All tournament data (registrations, groups, matches, standings, brackets, settings) is stored by the Apps Script backend in `wow_shared_state.json` in the root Drive folder. Every visitor loads it on page load and re-checks every 30 seconds; logged-in admins' changes are saved automatically within a few seconds. Captain contact details and audit logs are only sent to logged-in admins. If two admins change the same data at once, the second save is rejected and that admin is asked to redo the change.

---

## 7. Tournament Operations Guide

### A. Triage & Team Registration Review
1. Navigate to `/admin/registrations`.
2. Inspect submitted rosters (5 starters + 2 substitutes, real names, IGNs, MLBB IDs, and photos).
3. Click **Approve** to assign the team to **Group A, B, C, or D**.
   - Status updates to `APPROVED`.
   - An acceptance email is dispatched from `infinitylanka.lk@gmail.com`.
4. If invalid, click **Reject**, choose the rejection reason from the preset criteria, and submit.
   - Status updates to `REJECTED`.
   - A courteous explanation is dispatched to the captain.

### B. Match Scoring & Walkovers
1. Navigate to `/admin/results`.
2. Filter by date, group, or search by team tag.
3. Click **Enter Result**:
   - Enter Best-of-3 game scores (`2-0`, `2-1`, `0-2`, `1-2`).
   - Log individual game durations and total kills.
   - For walkovers, toggle **Walkover**, select the winning team: winner receives 2-0 series score and 2 points, with **0 kills** added.
4. Click **Save Scorecard**:
   - Standings, game differentials, kills, and playoff brackets recalculate automatically.
   - Action is logged in `/admin/audit`.

### C. Group Standings & Tiebreakers
Standings are calculated in real time using the official tiebreaker hierarchy:
1. **Points** (2-0 Win: 3 pts, 2-1 Win: 2 pts, 1-2 Loss: 1 pt, Walkover Win: 2 pts)
2. **Game Differential** (Game Wins minus Game Losses)
3. **Total Game Wins**
4. **Total In-Game Kills**
5. **Auditable Random Draw** (Deterministic hash logged in the audit record)

### D. Double Elimination Bracket Progression
1. The top 2 teams from Groups A, B, C, and D advance to the Upper Bracket.
2. Upper Bracket winners advance towards the **Grand Final**.
3. Upper Bracket losers drop into the **Lower Bracket**.
4. Lower Bracket losers are eliminated; the Lower Bracket winner advances to the **Grand Final**.

---

## 8. Vercel Deployment

Whispers of War is pre-configured for deployment to **Vercel**:

### Automatic Deployment (GitHub / Git Integration)
1. Push your repository to GitHub.
2. Log in to [Vercel](https://vercel.com) and click **Add New > Project**.
3. Select your repository.
4. Framework Preset: **Vite**.
5. Build Command: `npm run build`.
6. Output Directory: `dist`.
7. In **Environment Variables**, add:
   - `VITE_GOOGLE_APPS_SCRIPT_URL`: `<your-apps-script-web-app-url>`
   - `NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL`: `<your-apps-script-web-app-url>`
8. Click **Deploy**.

### Production Routing Configuration
The included `vercel.json` ensures that client-side routes (`/register`, `/matches`, `/brackets`, `/standings`, `/rules`, `/admin/*`) rewrite correctly to `/index.html` without 404 errors.

---

## 9. Verification & Build Commands

```bash
# Run TypeScript compilation and linter
npm run lint

# Build production bundle
npm run build
```

---

## 10. Credits & Licensing

- **Organizer**: Infinity LK Esports
- **Official Contact**: `infinitylanka.lk@gmail.com`
- **Game Title**: Mobile Legends: Bang Bang (Moonton)
- **Tournament**: Whispers of War 2026
