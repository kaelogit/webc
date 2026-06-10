import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import pngToIco from 'png-to-ico'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const candidates = [
  join(root, 'assets/icons/icon.png'),
  join(root, 'assets/icons/icons/128x128.png')
]
const source = candidates.find((p) => existsSync(p))
if (!source) {
  console.error('No icon source found. Add assets/icons/icon.png or assets/icons/icons/128x128.png')
  process.exit(1)
}

const outDir = join(root, 'assets/icons')
mkdirSync(outDir, { recursive: true })
const outIco = join(outDir, 'icon.ico')

const buf = await pngToIco(source)
writeFileSync(outIco, buf)
console.log(`Generated ${outIco} from ${source}`)
