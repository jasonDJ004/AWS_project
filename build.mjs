import { copyFile, mkdir } from 'node:fs/promises'

const dist = new URL('./dist/', import.meta.url)
await mkdir(dist, { recursive: true })

for (const name of ['index.html', 'styles.css', 'app.mjs', 'model.mjs']) {
  await copyFile(new URL(name, import.meta.url), new URL(name, dist))
}
