# The Louvre Hunt

An independent, one-visit photo hunt. Open the [game](https://nd22dave.github.io/louvre-hunt/) on a phone. With empty configuration the site runs a single local practice game. Starting a fresh practice run replaces the previous score.

## Languages

Each browser chooses English, Spanish, French, Italian, Simplified Chinese or Arabic using the saved language first, then the browser preference. Use the header selector to switch during play. Arabic uses right-to-left reading order. Maps and pictures keep their original orientation. Narration depends on device voices. French gallery labels remain visible alongside the translated title after discovery and in the final hint.

The site serves [i18next](https://www.i18next.com/) 27.2.13 and [i18next-browser-languagedetector](https://github.com/i18next/i18next-browser-languageDetector) 8.3.1 locally with their licenses in vendor. No translation API is involved. English strings live in the game modules. The four shared JSON dictionaries use English keys with translations ordered es, fr, it, zh, ar. Each language’s 20 discovery records follow inventory order. Each row contains title, question, fact, two hints, joke setup and punchline, badge, optional model prompt, quiz question, correct answer and two distractors. Keep OCR aliases and inventory numbers independent of the display language.

## Enable shared games

1. Run schema.sql, scoring.sql and expedition.sql in order on a new installation. Apply each once. A site already using label scoring only needs expedition.sql. Leave the hunt schema outside the exposed schemas. The public louvre function is the sole game API.
2. Set url in config.js to the project URL (no trailing slash) and key to its **publishable** key. Never include a secret or service role key. Commit and push to main. GitHub Pages serves the root directly.
3. Create a game, send the code or link privately and keep the original browser to close the game. Clearing site data loses player and host access. The code still opens the scores after closing.

Each distinct artifact earns one point per player. Take the artwork photo, then frame just the title on the museum label. Scan the room name for the two apartment clues. [Tesseract.js](https://github.com/naptha/tesseract.js) loads on the first scan and runs in the browser with French recognition data. The matcher accepts French and English title variants, ignores punctuation, accents and case, and rejects multiple different matches. Retake unclear labels. Keep the aliases in labels.js and scoring.sql aligned.

Supabase checks the normalized matched phrase against the selected item before saving the artwork. The label image and remaining OCR text stay on the phone. This is a trust-based event. A modified client could supply a known phrase, and the scanner cannot establish attendance or authenticate the art photo. Existing finds remain unchanged.

Anyone with the code can view the artwork photos. Scores refresh every six seconds. Canvas re-encodes to JPEG at up to 800 pixels and about 110 KiB per photo. Photos are stored as base64 in Postgres, fetched separately when viewed. Closed games remain available until the project owner retires the data. There is no abuse throttling on game creation. Monitor usage and disable writes after the event.

Use only for personal visits. Follow [Louvre photography rules](https://contact.louvre.fr/hc/fr/articles/12707413739933-Ai-je-le-droit-de-prendre-des-photos) and signs. Check [gallery access](https://www.louvre.fr/en/visit) on the day. Eight themed trails cover selected galleries. Skip inaccessible works. Artwork references include the [Louvre catalogue](https://collections.louvre.fr/en/), [Egyptian galleries](https://www.louvre.fr/en/explore/the-palace/the-guardian-of-egyptian-art) and [Diana of Anet](https://collections.louvre.fr/ark:/53355/cl010091864). Cover image from [Wikimedia Commons, Leonardo da Vinci, Mona Lisa](https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg).

## Discovery rewards

Pierre’s expedition defaults to 20 finds. Hosts can choose any 5, 10, 15 or 20 from the full set. Map groups the [museum galleries](https://www.louvre.fr/en/visit/map-entrances-directions) into suggested routes. Its diagram is schematic. Confirm room changes on site. Each clue offers a riddle, an illustrated detail and a location with the title. Listen uses the browser’s speech engine. Chimes are optional.

Each find reveals one tile in Vault. Solve the last puzzle at the target to open the chest. Hints, jokes, quizzes and mini-games feed separate awards. One vote per player can move between other players’ photos. The photo with the most votes wins the photography award. Ties share honours. Once closed, open Scores in the original browser for the PNG certificate and optional favourite photo. Bonus play after closing does not change rankings.

Join while online. Once the service worker has cached the site, reopen the same game link for offline access. Keep the tab open to send queued finds and bonus actions after reconnecting. Storage limits apply. The scanner’s initial download, remote models, voting, reviews and certificates with remote photos need connectivity. When a scan fails, send the artwork for host review. The host checks it under Scores and can award the point or ask for a retry. Check that everyone has synced before closing. Late submissions cannot change a closed score. Use the same trusted browser throughout. It stores the player token, game snapshot and pending photos locally.

Every clue shows a historical fact before scoring. After verification, open **Reveal punchline** to finish the dad joke. Each player can revisit their own jokes from Bags, including after the host closes the game.

Each confirmed find adds an engraved badge to the player's own photo slot. Open the slot to see the badge and, for nine finds, choose **Explore in 3D**. Drag to rotate, pinch to zoom and expand **Look closer** for an observation prompt. Other players' photos remain shared. Unlocking is a gameplay rule in the interface. Public assets are accessible outside the game.

The locally hosted venus.glb is an adaptation of [Scan the World's Venus de Milo](https://commons.wikimedia.org/wiki/File:Scan_the_World_-_Venus_de_Milo.stl). The scan and this GLB are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The mesh was simplified to 55,000 triangles, centered, rescaled, rotated upright and converted from STL to GLB for [model-viewer](https://modelviewer.dev/).

Eight creator-hosted models load on demand via [Sketchfab embeds](https://sketchfab.com/developers/viewer). The viewer includes creator, source and license links. The models include reconstructions, a remix and a scan of a plaster cast. Some are for noncommercial use. Check licenses before any commercial use. External viewers require connectivity, WebGL and third-party content access. The badges work without the viewers.

## Verification

With Playwright and Chromium installed, use a disposable local PostgreSQL 17 container named louvre-test-pg with sudo Docker access, no network and roles anon and authenticated. Load all three SQL files in order then run node test.mjs. Playwright intercepts database requests and runs the function as anon. The browser downloads OCR dependencies from jsDelivr and tests rendered label images. The test creates local sample games and skips the optional Three.js decoration.

[Database functions](https://supabase.com/docs/guides/database/functions) · [Three.js geometry](https://threejs.org/docs/pages/IcosahedronGeometry.html) · [Pages publishing](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
