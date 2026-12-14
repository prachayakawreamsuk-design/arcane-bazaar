import { build } from 'vite'
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
const arts = Object.fromEntries(
  readdirSync('public/art').map((name) => [
    name.split('.')[0],
    'data:image/webp;base64,' +
      readFileSync('public/art/' + name).toString('base64'),
  ]),
)
const bundle = await build({
  configFile: false,
  mode: 'portable',
  build: {
    write: false,
    assetsInlineLimit: 100000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const css = bundle.output
  .find((x) => x.fileName.endsWith('.css'))
  .source.replaceAll('/art/market.webp', arts.market)
const js = bundle.output
  .find((x) => x.type === 'chunk' && x.isEntry)
  .code.replaceAll('</script', '<\\/script')
const licenses = readdirSync('public/licenses')
  .map((name) => readFileSync('public/licenses/' + name, 'utf8'))
  .join('\n')
const doc =
  readFileSync('index.html', 'utf8')
    .replace(/<link[^>]+>/g, '')
    .replace('</head>', () => '<style>' + css + '</style></head>')
    .replace(
      /<script.*<\/script>/,
      () =>
        '<script>globalThis.embeddedArt=' +
        JSON.stringify(arts) +
        '</script><script type="module">' +
        js +
        '</script>',
    ) +
  '\n<!-- ' +
  licenses.replaceAll('--', ' ') +
  ' -->'
mkdirSync('.artifacts', { recursive: true })
writeFileSync('.artifacts/Arcane-Bazaar.html', doc)
