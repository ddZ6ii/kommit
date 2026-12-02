# Running version comes from the image build, not package.json

`/api` reports `APP_VERSION`, injected as a Docker build arg with the same value as the image tag (`dev-<sha>` on staging, `vX.Y.Z` in prod, `dev` locally). semantic-release only bumps `package.json` on `main`, so on `dev` it would still show the last release while running newer code. The tag, `/api` and the git commit must always agree.
