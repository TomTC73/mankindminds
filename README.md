# Mankind Minds

Mankind Minds is a React and Vite website for browsing verified creators,
exploring tattoo studios, and submitting creator applications.

## Project structure

```text
frontend/
  public/       Static images, map assets, and GitHub Pages fallback
  src/          React components, routes, and styles
  package.json  Frontend scripts and dependencies
.github/
  workflows/    GitHub Pages deployment
```

## Run locally

From the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` for the discovery feed. It shows portfolio work
from approved creator accounts, excluding items held for review. Creators can
add optional public search tags to each item before upload and edit them later.
Open **Discover** to filter by Art, Writing, Videos or Tattoos. The Tattoos
collection also includes the published galleries of existing tattoo artists.
Signed-in users can create private boards and choose one or more boards when
saving available works.
Colour filtering samples images in the browser and gives approximate matches;
videos and writing are excluded.
Visitors can register with their name, email and password to save boards.
Everyone can upload through their account; their first work starts the
existing creator review process before it can appear publicly. Gallery uploads
support JPEG, PNG and WebP images (5 MB), MP4, MOV and WebM videos (25 MB and
30 seconds), and TXT or DOCX writing (15,000 characters). Videos and writing
are not screened by the photo detector and are held for staff review.
For local photo access, the backend needs `ACCOUNT_MEDIA_BUCKET` and Google
Application Default Credentials with access to that bucket; see
[`staff_app/README.md`](staff_app/README.md). Restart the backend after setting
the variable. The documented shared bucket contains real account photos, so
local uploads and deletions also affect those photos.
The earlier creator-focused pages retain their existing routes, but are not
linked from the main browsing experience.
To preview the signed-in account editor without a backend, open
`http://localhost:5173/account` and choose **Open sample profile**. This
development-only preview is read-only and is not available in production.

To create a production build:

```powershell
cd frontend
npm run build
```

## Advertising setup

Discovery has optional responsive Google AdSense display-ad positions after
every 24 works. They are disabled by default, do not appear in private boards,
and are omitted when there are fewer than 24 matching works. No AdSense script
is loaded while ads are disabled.

1. Create an [AdSense account](https://adsense.google.com/start/), add the live
   website, complete Google's account and payment details, verify site
   ownership using Google's instructions, and request a review. The supplied
   ads.txt entry is in `frontend/public/ads.txt`; deploy it and select the
   ads.txt verification method in AdSense.
2. In **Privacy & messaging**, publish a Google-certified consent message for
   the UK, EEA and Switzerland and configure any other messages required for
   your audience. Review the privacy policy and verify consent and withdrawal
   work before enabling ads; this site does not implement its own CMP.
3. Create a **responsive display ad unit** in AdSense. Copy its publisher ID
   (`ca-pub-...`) and ad unit ID (`data-ad-slot`). Leave Auto ads off if only
   these feed placements are wanted.
4. For GitHub Pages, set repository Actions variables `VITE_ADSENSE_PUBLISHER_ID`
   and `VITE_ADSENSE_SLOT_ID`, and set `VITE_ADSENSE_ENABLED` to `true` only
   after approval and consent setup. Rebuild and deploy. These values are
   public in the built frontend, not secrets. To disable ads, remove or change
   `VITE_ADSENSE_ENABLED` and redeploy.
5. Check the `ads.txt` status in AdSense after deployment. Do not click your
   own live ads. Google determines whether an ad is filled and revenue is not
   guaranteed.

For local builds, the same Vite variables can be provided in the environment.
Changes require a rebuild; never enable live ads just for testing.

## Main routes

- `/` (discovery and private boards)
- `/tattoos`
- `/music`
- `/writing`
- `/art`
- `/process/tattoos`
- `/process/music`
- `/process/writing`
- `/process/art`
- `/about/`
- `/certificates`
- `/apply`

Creator data is loaded from the configured API in
`frontend/src/apiConfig.js`.

The About page's text and review-category panels are in
`frontend/src/about-content.html`; the same content is included in the static
page generated for search engines. Replace the "coming soon" text in each
category when its screening details are ready. The Dani and Thomas portrait
placeholders can be replaced with images stored in `frontend/public/` and
referenced from that file. Run `npm run build` followed by
`node --test scripts/check-about.mjs` from `frontend/` to check the static page.
