# Greens Storage

Public website for Greens Storage, the self-storage arm of Greens Global. Five California
facilities: Escondido, Valley Center, Temecula, Murrieta and Fairfield.

The site is in [`web/`](web/README.md): Astro, React and Tailwind, with every page rendered
to plain HTML at build time so it can be served from any static host. Live units, prices
and online rental come from Cubby's web components. Content is edited in `web/src/data/`;
there is no admin screen.

```bash
cd web
npm install
npm run dev     # http://localhost:4321 with live reload
npm run check   # lint, build and test: run before pushing
```

Everything else (how the code fits together, conventions, the Cubby key, old addresses,
open items before launch) is in [`web/README.md`](web/README.md).

## History

- The site was first a Vite + React prototype: branch `archive/react-prototype`, tag
  `react-prototype-v1`.
- It was then a WordPress theme and plugin, because Cubby was thought to need WordPress.
  Cubby confirmed in December 2026 that its components need no WordPress, and the
  WordPress build was removed. Its last version is the tag `wordpress-final`.
