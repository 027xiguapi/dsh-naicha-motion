// Build the DSH sidebar client from source fragments into the single file the
// host loads. DSH's ModuleLoader only loads `client.js`, so the sources under
// `src/client/` are concatenated verbatim into one classic-script factory.
//
//   node scripts/build-client.mjs            # build once
//   node scripts/build-client.mjs --watch    # rebuild on source changes
//
// The fragments are merged with a single '\n' between them; their boundaries
// were chosen (see scripts/_bootstrap-split.mjs) so the result is byte-for-byte
// equivalent to the hand-maintained file before the split.
import { readFileSync, writeFileSync, readdirSync, watch } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src', 'client');
const OUT = path.join(ROOT, 'client.js');

const HEADER = `// Client half of dsh-naicha-motion. Classic-script module loaded by DSH's ModuleLoader.
// GENERATED FILE — do not edit. Edit src/client/*.js then run \`npm run build:client\`.
window.__ModuleLoader__.load({
  id: 'dsh-naicha-motion',
  factory(require) {
`;
const FOOTER = `  },
});
`;

/** Concatenate the ordered fragments and wrap them in the loader shell. */
export function buildClientSource() {
  const names = readdirSync(SRC).filter((n) => /^\d\d-.*\.js$/.test(n)).sort();
  if (!names.length) throw new Error('no src/client/*.js fragments found');
  const body = names
    .map((name) => readFileSync(path.join(SRC, name), 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, ''))
    .join('\n');
  return HEADER + body + '\n' + FOOTER;
}

function build() {
  const source = buildClientSource();
  writeFileSync(OUT, source);
  console.log(`built client.js from ${readdirSync(SRC).filter((n) => /^\d\d-.*\.js$/.test(n)).length} fragments (${source.split('\n').length} lines)`);
}

// Only auto-run when invoked as a CLI, so check-client.mjs can import the
// pure buildClientSource() for a freshness assertion without side effects.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build();
  if (process.argv.includes('--watch')) {
    let timer = null;
    watch(SRC, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try { build(); } catch (e) { console.error('build failed:', e.message); }
      }, 50);
    });
    console.log('watching src/client/ for changes…');
  }
}
