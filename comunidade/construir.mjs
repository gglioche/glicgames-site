// Gera fontes/comunidade/app.js (o gerar_site.py copia para docs/comunidade/app.js).
import { build } from 'esbuild';

await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  target: ['es2020'],
  legalComments: 'eof',
  outfile: '../fontes/comunidade/app.js',
  logLevel: 'info',
});
