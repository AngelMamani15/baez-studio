import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { callGeminiChat } from './server/gemini-chat.ts'

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'src').replace(/\\/g, '/')

function localChatApiPlugin(apiKey: string): Plugin {
  return {
    name: 'local-chat-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        if (!apiKey) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Falta GEMINI_API_KEY en .env.local' }))
          return
        }
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
          }
          const raw = Buffer.concat(chunks).toString('utf8')
          const parsed = JSON.parse(raw || '{}') as {
            messages?: { role: 'user' | 'assistant'; text: string }[]
            catalogContext?: string
          }
          const reply = await callGeminiChat(apiKey, parsed.messages ?? [], parsed.catalogContext ?? '')
          res.statusCode = 200
          res.end(JSON.stringify({ reply }))
        } catch (error) {
          res.statusCode = 502
          res.end(
            JSON.stringify({
              error: error instanceof Error ? error.message : 'Error al consultar el asistente.',
            }),
          )
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), localChatApiPlugin(env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '')],
    resolve: {
      alias: [
        { find: /^@\//, replacement: `${srcDir}/` },
      ],
    },
  }
})
