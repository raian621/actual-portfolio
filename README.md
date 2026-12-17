# Portfolio

A personal portfolio website built with [Astro](https://astro.build/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), and TypeScript.

## Project Structure

```text
├── public/                 # Static assets (favicon, SVGs)
├── src/
│   ├── components/
│   │   ├── home/           # Portfolio page sections (Intro, Projects, Skills, Education, Certifications, Navigation)
│   │   ├── ui/             # Reusable UI primitives (Badge, Separator)
│   │   └── ParticleCanvas.tsx  # Interactive HTML5 canvas particle background (React island)
│   ├── layouts/
│   │   └── Layout.astro    # Base HTML layout, fonts, and global styles
│   ├── lib/                # Particle system, Web Worker, and utility helpers
│   ├── pages/              # File-based routes (index, blog, contact)
│   └── styles/
│       └── globals.css     # Tailwind base and theme variables
├── astro.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```

## Getting Started

Install dependencies and start the development server:

```bash
bun install
bun run dev
```

Open [http://localhost:4321](http://localhost:4321) in your browser to view the site.

## Commands

| Command           | Action                                         |
| :---------------- | :--------------------------------------------- |
| `bun run dev`     | Starts local dev server at `localhost:4321`    |
| `bun run build`   | Builds the static production site to `./dist/` |
| `bun run preview` | Previews the production build locally          |
| `bun run astro`   | Runs Astro CLI commands                        |

## Learn More

- [Astro Documentation](https://docs.astro.build)
