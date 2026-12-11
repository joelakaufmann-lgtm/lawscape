// Assembles film.html from its parts (kept apart so the shared drawing helpers stay readable).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const dir = import.meta.dirname, part = (name) => readFileSync(path.join(dir, name), 'utf8');
writeFileSync(path.join(dir, 'film.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>LawScape 0.10 — 30-second demo master</title>
<style>html,body{margin:0;background:#0b1220;overflow:hidden}#film{width:100vw;height:100vh;object-fit:contain}.world{position:absolute;left:-9999px;top:0}</style>
<canvas id="film" width="1920" height="1080"></canvas>
<script type="module">
${part('film.head.js')}
${part('film.shared.js')}
${part('film.scenes.js')}
${part('film.scenes2.js')}
</script></html>
`);
