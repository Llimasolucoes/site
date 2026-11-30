// Gera o simulador como um único HTML (abre com dois cliques, sem internet).
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const DEPS = path.join(process.env.HOME, '.claude/skills/teardown/node_modules');
const esbuild = createRequire(path.join(DEPS, 'x.js'))('esbuild');
const out = process.argv[2] || 'dist/simulador-celula-solda-mig-mag.html';
const res = await esbuild.build({
  entryPoints: [process.argv[3] || 'celula-solda/main.js'], bundle: true, nodePaths: [DEPS], format: 'esm', minify: true, write: false, target: 'es2020',
  legalComments: 'none', loader: {'.gz': 'base64', '.woff2': 'base64', '.webp': 'dataurl'}, logLevel: 'warning',
});
const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,viewport-fit=cover">
<title>Célula robotizada de solda MIG/MAG · L.LIMA</title>
<style>html,body{margin:0;background:#eef2f6;overflow:hidden;width:100%;height:100%;overscroll-behavior:none}</style>
</head>
<body>
<div id="app"></div>
<script type="module">
${js}
</script>
</body>
</html>
`;
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.writeFileSync(out, html);
console.log(out, (html.length / 1048576).toFixed(1) + ' MB');
