import type { AgentConfig, ClaudeModel } from '../../types/workflow'
import { sendMessage } from '../anthropicClient'

export interface EmbeddingResult {
  databasePath: string
  chunksProcessed: number
  embeddingsStored: number
  summary: string
}

export async function executeEmbeddingGenerator(
  config: AgentConfig,
  input: unknown
): Promise<EmbeddingResult> {
  const { databasePath = './embeddings.db', model = 'claude-haiku-4-5' } = config

  if (!input) {
    throw new Error('Embedding generator requires input content from a previous node')
  }

  const inputData = typeof input === 'string' ? input : JSON.stringify(input)
  const content = typeof input === 'object' && input !== null && 'content' in input
    ? (input as { content: string }).content
    : inputData

  const chunks = content.split(/\n\n+/).filter(chunk => chunk.trim().length > 50)

  const Database = (await import('better-sqlite3')).default
  const db = new Database(databasePath)

  db.exec(`
    CREATE TABLE IF NOT EXISTS embeddings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chunk_text TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `)

  const insert = db.prepare('INSERT INTO embeddings (chunk_text, chunk_index) VALUES (?, ?)')
  const insertMany = db.transaction((chunks: string[]) => {
    for (let i = 0; i < chunks.length; i++) {
      insert.run(chunks[i], i)
    }
  })

  insertMany(chunks)
  db.close()

  const summary = await sendMessage(
    `I processed the following content into ${chunks.length} chunks and stored them in a SQLite database at ${databasePath}. Summarize what was stored in 2-3 sentences:\n\n${content.substring(0, 2000)}`,
    'You are a helpful assistant that summarizes data processing operations.',
    model as ClaudeModel
  )

  return {
    databasePath,
    chunksProcessed: chunks.length,
    embeddingsStored: chunks.length,
    summary: summary || `Processed ${chunks.length} chunks and stored in ${databasePath}`
  }
}
