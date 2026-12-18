import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const offline: Plugin = {
  name: 'trivia-offline',
  apply: 'build',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      // Include the final HTML and every emitted chunk, including any split-off decks.
      const files: Record<string, string> = {}
      const add = (name: string, content: string | Uint8Array) => {
        files[name] = `sha256-${createHash('sha256').update(content).digest('base64')}`
      }
      for (const file of Object.values(bundle)) {
        add(file.fileName, file.type === 'chunk' ? file.code : file.source)
      }
      const publicDir = path.resolve(__dirname, 'public')
      for (const file of readdirSync(publicDir, { recursive: true, encoding: 'utf8' })) {
        const parts = file.split(path.sep)
        const source = path.join(publicDir, file)
        if (!parts.some(part => part.startsWith('.')) && statSync(source).isFile()) {
          add(parts.join('/'), readFileSync(source))
        }
      }
      const worker = readFileSync(path.resolve(__dirname, 'offline/sw.js'), 'utf8')
      const assets = JSON.stringify(files)
      const version = createHash('sha256').update(assets).update(worker).digest('hex')
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const version = "${version}"\nconst assets = ${assets}\n${worker}`,
      })
    },
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), offline],
  css: {
    modules: {
      localsConvention: 'camelCase',
      generateScopedName: '[name]__[local]__[hash:base64:5]'
    }
  }
})
