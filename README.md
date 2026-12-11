# Argus Web — GitHub Pages Edition

Static, zero-backend product showcase, documentation portal, and interactive client-side Runtime Sensor sandbox for [Argus](https://github.com/HimanshuJha-2005/argus).

## Strict GitHub Pages Compatibility

- **Relative base (`base: './'`)**: Works seamlessly at `https://<user>.github.io/<repo>/` or any custom domain.
- **Hash Routing + `404.html` + `.nojekyll`**: Direct refreshes or deep links never trigger GitHub Pages 404 breaks.
- **100% Client-Side Engine**: Secret/PII/Shannon entropy scanning, Luhn card verification, Ring Buffer saturation simulation, CircuitBreaker states, and OpenAPI 3.1 contract synthesis all execute directly in browser TypeScript with zero backend calls.

## Local Development

```bash
npm install
npm run dev
npm run build
```

## Deploying to GitHub Pages

1. Push this repository to GitHub with `main` as the default branch.
2. Open **Settings -> Pages** and set **Source** to **GitHub Actions**.
3. The included workflow `.github/workflows/deploy.yml` builds `dist/` and deploys automatically.
