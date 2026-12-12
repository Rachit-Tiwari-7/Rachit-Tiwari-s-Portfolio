# Portfolio versions

Each folder is a standalone Vite project with its own source, assets, package manifest and lockfile. You can copy either folder by itself. On a new machine, install Node.js and run `npm ci` inside the chosen folder. Google Fonts loads from the web.

| Folder | Version | Local URL |
| --- | --- | --- |
| portfolio-1 | Original Paper & Motion (a8558f9) | http://localhost:5174/ |
| portfolio-2 | Night Line city redesign (e579079) | http://localhost:5173/ |

## Run both from the repository root

Use separate terminals for these commands.

```sh
npm --prefix portfolio-1 run dev -- --port 5174 --strictPort
```

```sh
npm --prefix portfolio-2 run dev -- --port 5173 --strictPort
```

## Build

Run `npm run build` inside either folder. Its production files appear in its own `dist` directory. Both projects assume deployment at the root of their respective sites.
