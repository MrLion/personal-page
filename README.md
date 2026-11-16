# George Mishchenko / mishchenko.us

An editorial personal site with two visitor paths: play The Butterfly Effect to reveal the résumé, or read the professional summary and contact George directly.

## Preview

From this folder:

```sh
python3 -m http.server 4175
```

Open http://localhost:4175. Serve the files over HTTP; the embedded game and its same-origin result messages require a normal web origin. There is no install or build step.

## Content and design

- `index.html`: homepage copy, professional summary, selected work, experience, social links, and dialogs.
- `site.css`: responsive design, light/dark themes, motion preferences, and the game invitation illustration. Uses the existing `DESIGN.md` typography and palette.
- `site.config.js`: résumé asset and challenge difficulty/version.
- `assets/george-mishchenko-resume.pdf`: the rebuilt two-page product leadership résumé, copied without alteration.
- `site.js`: dialog lifecycle, theme, game handshake, reward persistence, and résumé reveal.
- `reward-protocol.js`: validates the current game frame, origin, challenge identifier, and result shape.
- `game/`: the working procedural game bundled locally. `portfolio.css` and `portfolio-bridge.js` adapt it to the page. The game UI emits a real result event; its physics and generator modules are unchanged.

X, Instagram, and Telegram all link to **@mintmrlion**. LinkedIn is retained in the footer from the previous site. The summary and selected work use facts from the original page.

## Visitor flow

1. The game loads only when a visitor chooses Play, filling the browser viewport. Each opening uses a fresh random seed for a newly composed, solution-verified machine; Reset preserves that machine for another attempt.
2. Scores belong to the current attempt and reset on retry; no saved best-score counter is shown. A single connected chain in the real game earns the reward. A placement hint is available; the visitor still positions the bumper and launches.
3. The parent page accepts a win only from its current, same-origin game frame and challenge. It saves the reward immediately and keeps the completed machine visible. After a 1.5-second celebration, a result panel shows the score and connections. The visitor chooses Get my résumé to open the download, or Play another machine for a fresh challenge.
4. The reward is remembered locally for return visits. The visitor can replay through the poster's play button or the invitation at the end of the page.
5. Skip-to-summary, social contact links, and the game's direct-route exit work without winning.
6. A soft halo highlights the movable bumper once, fading after the first move. Resets, retries, and returning visits do not replay it. Highlight bumper can replay it explicitly. Only a subtle neutral dotted movement boundary remains; there is no orange box, dimmed scene, or floating instructional label.
7. On phones, the camera starts at the bumper. Drag the bumper to place it; drag the background to pan, or pinch/use + and − to zoom. Overview shows the machine; Back to bumper returns to placement. Launch follows newly released mechanisms and zooms out when the attempt ends. Manual panning pauses following; Follow reaction resumes it. Reduced-motion settings use an overview during the reaction.

The résumé reveal is a playful client-side interaction, not access control: a PDF deployed as a static asset is publicly retrievable by its URL.

## Updating the résumé

Replace `assets/george-mishchenko-resume.pdf` and change the version in `resumeUrl` so returning visitors receive the new file. If the name or path changes, update `resumeUrl` and `resumeFilename` in `site.config.js`. A missing résumé configuration hides the download instead of creating a broken link.

## Checks

```sh
node tests/play-zone.test.cjs
node tests/victory-flow.test.cjs
node tests/mobile-camera.test.cjs
node tests/reward-protocol.test.cjs
node tests/site-smoke.test.cjs http://localhost:4175
```

Browser QA covers desktop/mobile layout, summary bypass, game loading and exit, hint controls, a real game win, reward persistence, light/dark themes, and the selected PDF link. No contact messages are sent during testing.

## Deployment

Deploy this folder as a static site, including `game/` and `assets/`. All local paths are relative. The existing repository remote and design documents are retained; no push or production deployment is performed by the local preview.

## Adding personal projects

Add an object to the `projects` list in `site.config.js` with `name`, `url`, and optional `category` and `description`. The page renders each entry in order, numbers it automatically, and opens external links in a new tab. Only HTTP/HTTPS links are accepted. No layout edits or build step are needed. FRED Economic Data is the first entry. A static first-project link remains available without JavaScript.
