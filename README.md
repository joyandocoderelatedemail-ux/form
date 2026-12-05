# IQ Survey

Mobile-friendly IQ survey. Collects **name, last name and Gmail** (validated in the browser and again on the server), then asks 10 IQ-style questions and shows an informal score.

## Deploy to Vercel
1. Go to https://vercel.com/new and import this GitHub repo.
2. Framework preset: **Other**. No build command needed.
3. Click **Deploy**.

## Admin panel (`/admin`)
1. Vercel → your project → **Storage** → **Create Database** → **Upstash for Redis** (free) → connect it to this project.
2. Vercel → **Settings → Environment Variables** → add `ADMIN_PASSWORD` (your own strong password).
3. **Deployments → Redeploy**.
4. Open `https://YOUR-SITE.vercel.app/admin` and sign in.

You can search, delete and export all responses to CSV (opens in Excel).

## Saving responses to Google Sheets (optional)
Without setup, responses appear in **Vercel → Project → Logs** (`SURVEY_RESPONSE`).
To save them to a sheet:

1. Create a Google Sheet → **Extensions → Apps Script**, paste:

```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sh.getLastRow() === 0) sh.appendRow(["Timestamp","Name","Last name","Gmail","Correct","IQ","Answers"]);
  sh.appendRow([d.timestamp, d.firstName, d.lastName, d.email, d.correct, d.iq, d.answers]);
  return ContentService.createTextOutput("ok");
}
```

2. **Deploy → New deployment → Web app**, execute as *Me*, access *Anyone*. Copy the URL.
3. In Vercel: **Settings → Environment Variables** → add `SHEET_WEBHOOK_URL` = that URL, then redeploy.

## Gmail validation
Must end in `@gmail.com`, username 6–30 characters, letters/numbers/dots only, no double dots, can't start or end with a dot.
