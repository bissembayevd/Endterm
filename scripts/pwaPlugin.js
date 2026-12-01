import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const staticFiles = [
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'favicon.svg', 'images/player-placeholder.svg', 'images/team-placeholder.svg',
];

export default function pwaPlugin(apiBase) {
  return {
    name: 'arena-pwa',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const template = readFileSync(new URL('./service-worker.js', import.meta.url), 'utf8');
        const hash = createHash('sha256').update(template).update(apiBase);
        const files = Object.keys(bundle).sort();
        for (const file of files) {
          const asset = bundle[file];
          hash.update(file).update(asset.type === 'chunk' ? asset.code : asset.source);
        }
        for (const file of staticFiles) {
          hash.update(readFileSync(new URL('../public/' + file, import.meta.url)));
        }
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: 'const BUILD = ' + JSON.stringify({
            version: hash.digest('hex').slice(0, 16),
            apiBase,
            files: [...files, ...staticFiles],
          }) + ';\n' + template,
        });
      },
    },
  };
}
