// Builds both targets from the same source:
//   dist/web     static site for Vercel
//   dist/tiktok  TikTok Mini Games native package (run `ttmg dev --client-key KEY` inside it)
import { build } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/web', { recursive: true });
mkdirSync('dist/tiktok/assets', { recursive: true });

const common = { bundle: true, minify: true, format: 'iife', target: ['es2018'], legalComments: 'none' };
await build({ ...common, entryPoints: ['src/web.js'], outfile: 'dist/web/game.js' });
await build({ ...common, entryPoints: ['src/tiktok.js'], outfile: 'dist/tiktok/game.js' });

// web
cpSync('web/index.html', 'dist/web/index.html');
for (const f of ['privacy.html', 'terms.html']) cpSync('web/' + f, 'dist/web/' + f);
cpSync('assets/sfx', 'dist/web/sfx', { recursive: true });
cpSync('assets/fonts', 'dist/web/fonts', { recursive: true });
const images = readdirSync('assets').filter(f => /\.(png|jpe?g|webp|gif|ico)$/i.test(f));
for (const f of images) {
  cpSync('assets/' + f, 'dist/web/' + f);
  cpSync('assets/' + f, 'dist/tiktok/assets/' + f);
}

// tiktok
cpSync('assets/sfx', 'dist/tiktok/assets/sfx', { recursive: true });
cpSync('assets/fonts', 'dist/tiktok/assets/fonts', { recursive: true });
writeFileSync('dist/tiktok/game.json', JSON.stringify({ deviceOrientation: 'portrait' }, null, 2) + '\n');
const key = process.env.TTMG_CLIENT_KEY || 'REPLACE_WITH_YOUR_CLIENT_KEY';
writeFileSync('dist/tiktok/project.config.json', JSON.stringify({ appid: key, projectname: 'verified-comments', douyinProjectType: 'native' }) + '\n');
console.log('built dist/web and dist/tiktok');
