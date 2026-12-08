# TANK PARTY — architecture starter (v0.2)

A split deployment project:
- `server/`: authoritative Node.js + Socket.IO game server for Render.
- `website/`: static browser client for a separate static host.
- Phones open `website/controller.html` and act as controllers.
- The host screen opens `website/game.html`.

## Deploy the game server to Render
1. Push this folder to a GitHub repository.
2. Create a Render **Web Service** connected to that repository.
3. Set Root Directory to `server`.
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Add environment variable `SITE_ORIGIN` with the exact public website origin, e.g. `https://tankparty.pages.dev`.
7. Deploy and open `https://YOUR-SERVICE.onrender.com/health`. It should return JSON with `ok: true`.

A `server/render.yaml` blueprint is included as a deployment reference.

## Publish the website separately
1. Upload the contents of `website/` to a static host (Cloudflare Pages, Netlify, GitHub Pages, etc.).
2. Edit `website/config.js` and replace `https://YOUR-RENDER-SERVICE.onrender.com` with your actual Render service URL.
3. Publish/redeploy the website.
4. Open the website on a PC/Smart TV browser. Create a room.
5. Scan the QR or open the controller page on phones and enter the room code.

## Current implemented foundation
- Separate website and server deployments.
- Room creation and four-digit room codes.
- Up to four mobile controller connections.
- Server-side 20 Hz game simulation and 15 Hz snapshots.
- Server-authoritative movement, firing, hit detection, HP, respawns, enemy waves.
- Cooperative and PvP room modes.
- Destructible brick and indestructible steel tiles.
- Basic retro enhanced-pixel rendering.

## Current limitations / next milestones
This is a playable foundation, not a finished commercial game. Host room ownership can be resumed between the lobby and game pages using a temporary host token stored in sessionStorage. Next:
1. Add player reconnect tokens and robust room cleanup / expiry.
2. Improve tank collision, bullet collision and map generation.
3. Add the original-style base objective, lives, shields, upgrades, sound and effects.
4. Add dedicated level editor and JSON map packs.
5. Add interpolation/prediction to make network movement smoother.
6. Add server-side rate limits, input validation, room expiry, and production monitoring.

## Notes
Render free instances can sleep when idle; the first connection after sleep may take a while. For a continuously available arcade server, use an always-on instance. WebSocket clients reconnect automatically, but a dropped room/server process currently loses in-memory rooms.
