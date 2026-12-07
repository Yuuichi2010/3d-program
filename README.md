# 3D Program — Interactive 3D Web Experience

An interactive 3D web experience built with Next.js, TypeScript, React and Three.js, styled with Tailwind CSS. The scene is a Three.js flood simulation with animated water, houses, trees, mountains, clouds, rain and lightning effects, including a custom `LightningStrike` geometry.

## Tech stack

- Next.js 16 (App Router)
- React 19 + TypeScript
- Three.js
- Tailwind CSS 4
- simplex-noise (procedural noise)

## Project structure

```
app/                # Next.js App Router pages
public/             # Static assets
next.config.ts      # Next.js config
tsconfig.json       # TypeScript config
postcss.config.mjs  # Tailwind/PostCSS config
eslint.config.mjs   # ESLint config
```

## How to run

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

```bash
npm run build   # production build
npm start       # start the production server
npm run lint    # lint the code
```



















