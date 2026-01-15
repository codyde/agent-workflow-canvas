import type { AgentConfig, ClaudeModel } from '../../types/workflow'
import { sendMessage, getModelId } from '../anthropicClient'

export interface CustomAgentResult {
  response: string
  model: string
  prompt: string
  inputProvided: boolean
}

export async function executeCustomAgent(
  config: AgentConfig,
  input: unknown,
  previousOutputs: Map<string, unknown>
): Promise<CustomAgentResult> {
  const { prompt, model = 'claude-sonnet-4-5' } = config

  if (!prompt) {
    throw new Error('Custom agent requires a prompt to be configured')
  }

  let contextData = ''
  if (input) {
    const inputData = typeof input === 'string' ? input : JSON.stringify(input, null, 2)
    contextData = `\n\nInput from previous node:\n---\n${inputData.substring(0, 50000)}\n---`
  }

  if (previousOutputs.size > 0) {
    const allOutputs = Array.from(previousOutputs.entries())
      .map(([id, output]) => {
        const outputStr = typeof output === 'string' ? output : JSON.stringify(output, null, 2)
        return `Node ${id}:\n${outputStr.substring(0, 10000)}`
      })
      .join('\n\n')
    contextData += `\n\nAll previous outputs:\n---\n${allOutputs}\n---`
  }

  const response = await sendMessage(
    `${prompt}${contextData}`,
    'You are a helpful AI assistant executing a custom task within an agent workflow. Complete the requested task thoroughly and return useful results.',
    model as ClaudeModel
  )

  return {
    response,
    model: getModelId(model as ClaudeModel),
    prompt,
    inputProvided: !!input
  }
}
