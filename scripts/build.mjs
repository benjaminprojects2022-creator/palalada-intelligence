// Builds the app into dist/ with esbuild: one JS bundle, one CSS file, static files from public/.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const watch = process.argv.includes('--watch');
const out = 'dist';

rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/assets`, { recursive: true });
cpSync('public', out, { recursive: true });

const options = {
  entryPoints: { app: 'src/main.tsx' },
  bundle: true,
  minify: !watch,
  sourcemap: watch,
  format: 'esm',
  target: ['es2020'],
  outdir: `${out}/assets`,
  loader: { '.json': 'json' },
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': watch ? '"development"' : '"production"' },
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options);
  // Cache-busting: stamp the asset links in index.html with a content hash.
  const js = readFileSync(`${out}/assets/app.js`);
  const css = readFileSync(`${out}/assets/app.css`);
  const v = createHash('sha256').update(js).update(css).digest('hex').slice(0, 10);
  const html = readFileSync(`${out}/index.html`, 'utf8').replaceAll('__V__', v);
  writeFileSync(`${out}/index.html`, html);
}
