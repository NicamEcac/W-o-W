# Whispers of War — Google Apps Script Backend Setup Instructions

This document provides step-by-step instructions to deploy the Google Apps Script Web App for **Whispers of War**, organized by **Infinity LK Esports**.

---

### Prerequisites
1. **Organization Google Account**: Authorized account: `infinitylanka.lk@gmail.com`.
2. **Google Spreadsheet ID**: `15IxsD90BDV4xAYrHUDRPTHkAINdkp2tt0NPqR06lm4E`
3. **Google Drive Root Folder ID**: `1uplgF_eqHEfMhR6RXdnAhi7ldmIjuS19`
4. **Current Active Web App URL**:
   `https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec`

---

### Step 1: Open Google Apps Script
1. Navigate to [https://script.google.com/home](https://script.google.com/home).
2. Click **New project** (or open the script bound to Spreadsheet `15IxsD90BDV4xAYrHUDRPTHkAINdkp2tt0NPqR06lm4E` via **Extensions > Apps Script**).
3. Name the project: `Whispers of War — Tournament Backend`.

---

### Step 2: Copy Code
1. Open `Code.gs` in the Apps Script editor.
2. Delete any boilerplate code and paste the exact contents of `scripts/apps-script/Code.gs` from this repository.
3. Click **Save** (disk icon or `Ctrl+S` / `Cmd+S`).

---

### Step 3: Run Initialization (One-Time)
1. In the Apps Script toolbar function selector, select `doGet`.
2. Or you can run `initializeDatabaseSchema` directly.
3. Click **Run**.
4. Grant the necessary permissions when prompted:
   - Google Sheets (read/write)
   - Google Drive (file upload & sharing)
   - Gmail (send email notifications)
5. This automatically initializes the 6 required sheets (`Teams`, `Players`, `Matches`, `Standings`, `Settings`, `Admins`) and Drive subfolders (`Team Logos`, `Player Photos`, `Tournament Assets`).

---

### Step 4: Deploy as a Web App
1. Click **Deploy > New deployment** in the top-right corner.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Fill in the deployment details:
   - **Description**: `Whispers of War Production API v1`
   - **Execute as**: `Me` (your Google account)
   - **Who has access**: `Anyone` *(Crucial: allows team captains to submit registrations without requiring Google login)*.
4. Click **Deploy**.
5. Copy the **Web App URL** (it will look like `https://script.google.com/macros/s/AKfycb.../exec`).

---

### Step 5: Configure Frontend Environment Variable
In your project environment settings or `.env` file, set:
```env
VITE_GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec
NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbyBNKUGMZK2EEzuphOJE74ntBlkkCTiFxl0AOvwvq10luO6GpAvsu5yakDjMdTjAx8u/exec
```

The frontend will automatically connect to your Google Apps Script backend and process team registrations directly into Google Sheets and Drive.
