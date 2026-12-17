# Vendored libraries — wm-portfolio

- **Name**: GSAP (core) + ScrollTrigger plugin (same distribution, one library)
- **Exact version**: 3.13.0
- **Source**: https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js and https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js
- **sha256**:
  - `gsap-3.13.0.min.js` → `96c01b81f44a3290e2b4532f55e2c9534b2adc43273a19f3756b2cb41f0fd0b6`
  - `ScrollTrigger-3.13.0.min.js` → `308219390e5e3b84cda0c481e70caa9820883ae10bda44e6e9a149a81aac4b3f`
- **License**: Copyright 2025, GreenSock. All rights reserved. Subject to the terms of the GreenSock License ("no charge" use, including commercial): https://gsap.com/dev-license/ . Full license text ships in each file banner.
- **Use**: served same-origin from `/vendor/` and loaded by the Contrapeso layout (`src/layouts/ContrapesoLayout.astro`). No npm install and no external CDN at runtime; the page degrades to a complete static layout when the files are absent or fail to load.
