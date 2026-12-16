# The Louvre Hunt

An independent, one-visit photo hunt. Open the [game](https://nd22dave.github.io/louvre-hunt/) on a phone. With empty configuration the site runs a single local practice game. Starting a fresh practice run replaces the previous score.

## Enable shared games

1. In a dedicated Supabase project, run schema.sql once using the SQL editor. Leave the hunt schema outside the exposed schemas. The public louvre function is the sole game API.
2. Set url in config.js to the project URL (no trailing slash) and key to its **publishable** key. Never include a secret or service role key. Commit and push to main. GitHub Pages serves the root directly.
3. Create a game, send the code or link privately and keep the original browser to close the game. Clearing site data loses player and host access. The code still opens the scores after closing.

This is a small trust-based event. Anyone who knows the code can view all the photos. Each distinct artifact earns one point per player. No image recognition, speed bonuses or tiebreakers. Scores refresh every six seconds. Canvas re-encodes to JPEG at up to 800 pixels and about 110 KiB per photo. Photos are stored as base64 in Postgres, fetched separately when viewed. Closed games remain available until the project owner retires the data. There is no abuse throttling on game creation. Monitor usage and disable writes after the event.

Use only for personal visits. Follow [Louvre photography rules](https://contact.louvre.fr/hc/fr/articles/12707413739933-Ai-je-le-droit-de-prendre-des-photos) and signs. Check [gallery access](https://www.louvre.fr/en/visit) on the day. Eight themed trails cover selected galleries. Skip inaccessible works. Artwork references include the [Louvre catalogue](https://collections.louvre.fr/en/), [Egyptian galleries](https://www.louvre.fr/en/explore/the-palace/the-guardian-of-egyptian-art) and [Diana of Anet](https://collections.louvre.fr/ark:/53355/cl010091864). Cover image from [Wikimedia Commons, Leonardo da Vinci, Mona Lisa](https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg).

## Verification

With Playwright and Chromium installed, use a disposable local PostgreSQL 17 container named louvre-test-pg with sudo Docker access, no network and roles anon and authenticated. Load schema.sql then run node test.mjs. Playwright intercepts requests and runs the database function as anon. The test creates sample games and does not touch a hosted project. It skips the optional Three.js decoration.

[Database functions](https://supabase.com/docs/guides/database/functions) · [Three.js geometry](https://threejs.org/docs/pages/IcosahedronGeometry.html) · [Pages publishing](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
