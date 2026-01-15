import Anthropic from '@anthropic-ai/sdk'
import type { ClaudeModel } from '../types/workflow'

// Use the alias versions which auto-resolve to the correct dated model
// These aliases point to the latest snapshot (e.g., claude-sonnet-4-5-20250929)
const MODEL_MAP: Record<ClaudeModel, string> = {
  'claude-opus-4-5': 'claude-opus-4-5',
  'claude-sonnet-4-5': 'claude-sonnet-4-5',
  'claude-haiku-4-5': 'claude-haiku-4-5'
}

export function getModelId(model?: ClaudeModel): string {
  return model ? MODEL_MAP[model] : MODEL_MAP['claude-sonnet-4-5']
}

let client: Anthropic | null = null

export function getAnthropicClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      throw new Error(
        'ANTHROPIC_API_KEY environment variable is not set. ' +
        'Create a .env file with ANTHROPIC_API_KEY=your_key_here'
      )
    }
    client = new Anthropic({ apiKey })
  }
  return client
}

export async function sendMessage(
  prompt: string,
  systemPrompt: string,
  model: ClaudeModel = 'claude-sonnet-4-5',
  maxTokens: number = 4096
): Promise<string> {
  const anthropic = getAnthropicClient()

  const response = await anthropic.messages.create({
    model: getModelId(model),
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [
      { role: 'user', content: prompt }
    ]
  })

  const textBlock = response.content.find(block => block.type === 'text')
  return textBlock?.type === 'text' ? textBlock.text : ''
}
