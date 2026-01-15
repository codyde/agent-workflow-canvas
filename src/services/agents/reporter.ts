import type { AgentConfig, ClaudeModel } from '../../types/workflow'
import { sendMessage } from '../anthropicClient'

export interface ReportResult {
  format: string
  report: string
  generatedAt: string
}

export async function executeReporter(
  config: AgentConfig,
  input: unknown
): Promise<ReportResult> {
  const { outputFormat = 'markdown', model = 'claude-sonnet-4-5' } = config

  if (!input) {
    throw new Error('Reporter requires input from a previous node')
  }

  const inputData = typeof input === 'string' ? input : JSON.stringify(input, null, 2)

  const formatInstructions: Record<string, string> = {
    markdown: `Generate a well-formatted Markdown report with:
- A clear title using # heading
- Executive summary section
- Detailed findings with ## subheadings
- Bullet points for key items
- Tables where appropriate
- A conclusion section`,
    json: `Generate a structured JSON report with the following schema:
{
  "title": "Report title",
  "executiveSummary": "Brief overview",
  "sections": [
    {
      "heading": "Section name",
      "content": "Section content",
      "keyPoints": ["point1", "point2"]
    }
  ],
  "conclusions": ["conclusion1", "conclusion2"],
  "generatedAt": "ISO timestamp"
}`,
    text: `Generate a plain text report with:
- A clear title
- Numbered sections
- Clear paragraph breaks
- A summary at the end`
  }

  const report = await sendMessage(
    `Based on the following analysis data, generate a comprehensive report.

${formatInstructions[outputFormat] || formatInstructions.markdown}

Analysis data:
---
${inputData.substring(0, 100000)}
---

Generate the report now.`,
    'You are a professional report writer. Create clear, well-organized reports that effectively communicate insights and findings.',
    model as ClaudeModel
  )

  return {
    format: outputFormat,
    report,
    generatedAt: new Date().toISOString()
  }
}
