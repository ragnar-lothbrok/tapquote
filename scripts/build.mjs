import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

await build({
  entryPoints: ['src/index.js'], outfile: 'dist/tapquote.min.js', bundle: true, minify: true,
  format: 'iife', globalName: 'TapQuote', target: 'es2020', charset: 'utf8', legalComments: 'none',
  banner: { js: '/*! tapquote 0.2.0 | MIT licence | github.com/ragnar-lothbrok/tapquote */' },
  plugins: [{
    // Store the finished stylesheet as one line of text.
    name: 'css', setup(b) {
      b.onLoad({ filter: /style\.js$/ }, async (a) => ({ contents: `export default ${JSON.stringify((await import(pathToFileURL(a.path))).default.replace(/\n+/g, ''))}` }));
    },
  }],
});
const out = readFileSync('dist/tapquote.min.js');
console.log(`dist/tapquote.min.js  ${(out.length / 1024).toFixed(1)} KB, ${(gzipSync(out).length / 1024).toFixed(1)} KB gzipped`);
