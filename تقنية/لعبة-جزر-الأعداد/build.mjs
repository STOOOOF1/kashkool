// يبني index.html في ملف واحد يعمل دون إنترنت: npm install ثم node build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), req = createRequire(join(here, 'x.js'));
const fonts = join(dirname(req.resolve('@fontsource/baloo-bhaijaan-2/index.css')), 'files');
const face = (set, w, range) => `@font-face{font-family:"Baloo Bhaijaan 2";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(join(fonts, `baloo-bhaijaan-2-${set}-${w}-normal.woff2`)).toString('base64')}) format("woff2");unicode-range:${range}}`;
const css = [500, 800].flatMap(w => [face('arabic', w, 'U+0600-06FF,U+0750-077F,U+200C-200F,U+FB50-FDFF,U+FE70-FEFC'), face('latin', w, 'U+0000-00FF,U+2010-2027,U+2212,U+00D7')]).join('') + readFileSync(join(here, 'src/style.css'), 'utf8');
const js = (await build({ entryPoints: [join(here, 'src/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, legalComments: 'none' })).outputFiles[0].text;
const html = readFileSync(join(here, 'src/template.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'));
writeFileSync(join(here, 'index.html'), html); console.log('index.html', Math.round(html.length / 1024) + ' KB');
