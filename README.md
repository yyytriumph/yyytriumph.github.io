# yyytriumph.github.io

Anonymous static hub for derived sound. Astro builds a single-page catalog plus lab-note routes. No CMS, no client framework. The production URL is `https://yyytriumph.github.io`.

## Develop

```sh
npm install
npm run dev
```

```sh
npm run build
npm run preview
```

## Add a track

Create `src/content/tracks/your-track.md`:

```md
---
title: Closed–Open Bore
duration: "3:48"
model: "Digital waveguide of a cylindrical tube with an inverting termination."
order: 5
date: 2026-12-21
synthesis: waveguide
freq: 146.83
# soundcloudUrl: "https://soundcloud.com/your-account/your-track"
---
```

`synthesis` is one of `waveguide`, `bowed`, `modal`, or `nonlinear`. It selects the Web Audio preview used when `soundcloudUrl` is omitted. After you paste a real SoundCloud track URL, the expanded row renders the official embed instead of the preview.

The home-page Play button uses the track with the latest `date`.

## Add a lab note

Create `src/content/notes/your-note.md`:

```md
---
title: Note title
date: 2026-12-21
excerpt: Two sentences that appear on the home-page index.
---

Markdown body. Inline math uses `$...$`; display math uses `$$...$$`.
```

The note is published at `/notes/your-note/`. The index is reverse-chronological.

## Add a repo card

Edit `src/data/repos.json`. Each object needs `name`, `description`, `language`, and `url`.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds the site and publishes it on every push to `main`.

1. Create the repository `yyytriumph/yyytriumph.github.io` and push this source to `main`.
2. In the repository settings, set Pages source to **GitHub Actions**.
3. Push to `main`. The site is served at `https://yyytriumph.github.io`.

`astro.config.mjs` sets `site` to that root URL. No `base` prefix is required for a user site.
