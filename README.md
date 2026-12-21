# Verified Comments

**Play:** [verified-comments.vercel.app](https://verified-comments.vercel.app)

Judge the comment section. Swipe right on chaos, left on boring, hold to pin the legends. Climb from Intern to Legend.

One Canvas 2D game core builds two targets:

- `dist/web`: static site for Vercel
- `dist/tiktok`: TikTok Mini Games native runtime package (TikTok stopped accepting HTML mini games on August 28, 2026)

## Modes

- **Career:** 10 levels. Each one adds a rule.
  1. Intern: boring vs chaotic, legends to pin
  2. Comment Moderator: twist comments and hype comments
  3. Senior Verifier: Comment Raids
  4. VP of Vibes: fake legends
  5. CEO of Verified Comments: CEO Review audits your old calls
  6. Chairman of Chaos: Mega Raids that last longer and hit sooner
  7. Director of the FYP: late twists that hide longer before they turn
  8. Board of Verified Comments: fake legend flood
  9. Emperor of Comments: rapid CEO Reviews
  10. Legend of the Comment Section: late twists, mega raids, fake legends, and rapid reviews
- **Daily Shift:** same 30 comments for everyone each day, with a shared leaderboard.
- **Endless:** promotions by score through every career rank, fan-submitted comments mixed in.

Snap power-up fills with good calls and slows time for 5 seconds.

## Build

```bash
npm install
npm run build
```

## Web (Vercel)

`vercel.json` runs `npm run build` and serves `dist/web`.

## TikTok Mini Games

You need a computer with Chrome and Node.js, a TikTok developer account in an organization, and a Mini Game app.

1. In the Developer Portal, create an app with App type **Mini game** and copy its **Client key** from Basic information > Credentials.
2. Add your phone's TikTok account as a test account with Debugging & testing authorization.
3. Build with your key, then start DevTool:

```bash
npm install -g @ttmg/cli --registry=https://registry.npmjs.org/
ttmg login
TTMG_CLIENT_KEY=your_client_key npm run build
cd dist/tiktok
ttmg dev --client-key your_client_key
```

4. Open the DevTool address, choose **Client preview**, and scan the QR code with the test account.
5. Run `ttmg check` before uploading.

Before review, TikTok requires the home screen shortcut and sidebar revisit (both wired in `src/tiktok.js` behind `canIUse` checks, and need testing on a real phone). The leaderboard is off in the TikTok build (`TIKTOK_LEADERBOARD` in `src/config.js`) because TikTok wants player login for leaderboards and the Supabase domain must be added to the game's trusted domains first.

## Leaderboard

The Daily Shift leaderboard runs on a Supabase project. The `daily_scores` table is public read-only. Scores go through the `submit_score` function, which cleans names and rejects impossible scores.

## Brand art

Checkmark Titan (`assets/titan-splash.jpg`) is the full-screen background on the home screen and on every other screen, using the same edge-to-edge crop. Other screens add a light dark scrim so text stays readable. The splash already says VERIFIED COMMENTS, so the home scene does not draw a second title. Privacy and terms use the same splash. App icons are the square portrait: `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, and `icon-1024.png`. The build copies those images into `dist/web` and `dist/tiktok/assets`.

Checkmark Titan is the only character. The old meat stick is not drawn on the level intro, the results screen, or during play.

## Tech stack

- Vanilla JavaScript and Canvas 2D for the game core
- esbuild bundles the game for the web and TikTok targets
- Supabase for the Daily Shift leaderboard (web build)
- Deployed on Vercel

## Run locally

```bash
git clone https://github.com/matpcul-tech/verified-comments.git
cd verified-comments
npm install
npm run build
```

Serve the `dist/web` folder with any static file server.
