import type { AgentConfig, ClaudeModel } from '../../types/workflow'
import { sendMessage } from '../anthropicClient'

export interface ContentSourceResult {
  content: string
  sourceType: string
  source: string
  fetchedAt: string
  contentLength: number
}

export async function executeContentSource(
  config: AgentConfig
): Promise<ContentSourceResult> {
  const { contentSourceMode = 'url', sourceUrl, fileContent, fileName, contentPrompt, model = 'claude-sonnet-4-5' } = config

  if (contentSourceMode === 'url') {
    if (!sourceUrl) {
      throw new Error('URL is required when using URL mode')
    }

    const response = await fetch(sourceUrl)
    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`)
    }

    const contentType = response.headers.get('content-type') || ''
    let content: string

    if (contentType.includes('application/json')) {
      const data = await response.json()
      content = JSON.stringify(data, null, 2)
    } else {
      content = await response.text()
    }

    return {
      content,
      sourceType: 'url',
      source: sourceUrl,
      fetchedAt: new Date().toISOString(),
      contentLength: content.length
    }
  }

  if (contentSourceMode === 'file') {
    if (!fileContent) {
      throw new Error('No file content available. Please upload a file.')
    }

    return {
      content: fileContent,
      sourceType: 'file',
      source: fileName || 'uploaded-file',
      fetchedAt: new Date().toISOString(),
      contentLength: fileContent.length
    }
  }

  if (contentSourceMode === 'prompt') {
    if (!contentPrompt) {
      throw new Error('Content prompt is required when using prompt mode')
    }

    const systemPrompt = `You are a content research assistant. Your task is to generate or retrieve the content described by the user.
Provide detailed, comprehensive information based on the request. Format the output in a clear, structured way.
If the request is about documentation or guides, provide step-by-step information.
If the request is about data, provide it in a structured format.
Be thorough and include relevant details.`

    const content = await sendMessage(
      contentPrompt,
      systemPrompt,
      model as ClaudeModel
    )

    if (!content) {
      throw new Error('Failed to generate content from prompt')
    }

    return {
      content,
      sourceType: 'prompt',
      source: contentPrompt.substring(0, 100) + (contentPrompt.length > 100 ? '...' : ''),
      fetchedAt: new Date().toISOString(),
      contentLength: content.length
    }
  }

  throw new Error(`Unsupported content source mode: ${contentSourceMode}`)
}
