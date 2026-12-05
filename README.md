# Hassan Zia — Software Engineering Portfolio

An interactive 3D portfolio with a drivable rover, an About section, and browser demos for the projects documented in the portfolio.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. Use WASD or the arrow keys to drive on a keyboard and the on-screen controls on a touch device. The navigation opens each portfolio section directly.

## Build

```sh
npm run build
npm run preview
```

Deploy the generated `dist/` directory to a static host, such as GitHub Pages. The build uses relative asset paths so it can run at a repository subpath.

Edit portfolio text and project links in `src/portfolio.js`. The project demos in `src/project-demos.js` are browser examples with sample data. The Three.js world and rover controls are in `src/world.js`.

The drive-to-explore concept was inspired by [Bruno Simon’s portfolio](https://bruno-simon.com/).
