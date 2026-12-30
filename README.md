# AromaCalc

Essential oil recipe calculator with dilution tracking and per-oil limit warnings.

**Live:** https://myaromaclac.netlify.app/

## Features

- **Recipe workspace** - Mix base oils by parts for a target volume, and group essential oils into categories by drops
- **Dilution tracking** - Shows each oil, category and recipe total as a percentage of base oil volume (20 drops = 1 ml)
- **Limit warnings** - Flags an oil when it goes over the maximum percentage you set for it
- **Oil library** - Remembers the oils you use and suggests them as you type
- **Backup and export** - JSON backup and restore; CSV report for a single recipe
- **PWA** - Installable, and works offline after the first visit

## Safety

You enter the maximum percentages yourself. AromaCalc has no built-in safety data and does not check IFRA standards, age groups, allergies or product types. Check limits against a reliable source before using a blend.

## Tech Stack

React 19 · TypeScript · Vite · Tailwind CSS · Dexie (IndexedDB)

## Getting Started

```bash
npm install
npm run dev
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Type-check and build for production |
| `npm run verify-dist` | Check that the build contains every file it references |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests |

## Data Storage

Recipes and oils are stored only in this browser's IndexedDB. There is no account and no sync. Clearing site data deletes them, so export a backup from Settings. Backups do not yet include the base oil library.
