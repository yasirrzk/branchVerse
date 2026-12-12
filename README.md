# BranchVerse

Retro 3D comic-book visualizer for your **1-year GitHub journey** or **local Git repository**.

Built with **React + TypeScript + Vite + Three.js** (cel-shaded 3D scenes, halftone comic panels, 3D page-flip book, and interactive foil collector card).

## Features
- **GitHub 1-Year Profile Reviewer**: Enter any GitHub username to generate a 4-page retro comic of the past 12 months (optional GitHub Personal Access Token unlocks full 365-day GraphQL calendar stats).
- **3D Cel-Shaded Commit City (Three.js)**: Interactive 12-month skyline with comic ink outlines — drag to orbit and hover buildings to inspect monthly commits.
- **3D Floating Cover Emblem & Pop-Out Parallax Panels**: Cursor-reactive 3D comic panels and hero crest.
- **3D Holographic Developer Archetype Card**: Tiltable collector card featuring your coding persona, power level, weakness, and signature move.
- **Local Git Repo Analyzer CLI**: Scan any local git repo directly into the comic book.

## Getting Started

```bash
npm install
npm run dev
```

### Analyze a Local Git Repo

```bash
npm run analyze -- /path/to/your/repo
```

Then click **LOCAL JSON** in the app header to load the generated `public/local-story.json`.
