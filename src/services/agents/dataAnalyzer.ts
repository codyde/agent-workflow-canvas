import type { AgentConfig, ClaudeModel } from '../../types/workflow'
import { sendMessage, getModelId } from '../anthropicClient'

export interface AnalysisResult {
  analysisType: string
  findings: string
  keyPoints: string[]
  model: string
}

export async function executeDataAnalyzer(
  config: AgentConfig,
  input: unknown
): Promise<AnalysisResult> {
  const { analysisType = 'summary', model = 'claude-sonnet-4-5', prompt } = config

  if (!input) {
    throw new Error('Data analyzer requires input from a previous node')
  }

  const inputData = typeof input === 'string' ? input : JSON.stringify(input, null, 2)

  const analysisPrompts: Record<string, string> = {
    trends: `Analyze the following data for trends and patterns. Identify:
- Recurring themes or topics
- Changes over time (if applicable)
- Correlations between different elements
- Emerging patterns that might be significant`,
    summary: `Provide a comprehensive summary of the following data:
- Main topics and themes
- Key facts and figures
- Important relationships
- Notable conclusions`,
    insights: `Extract actionable insights from the following data:
- What does this data tell us?
- What decisions could be informed by this?
- What questions does this raise?
- What recommendations can be made?`
  }

  const userPrompt = `${prompt || analysisPrompts[analysisType] || analysisPrompts.summary}

Data to analyze:
---
${inputData.substring(0, 100000)}
---

Provide your analysis in a structured format with clear sections. End with a JSON array of key points like: ["point 1", "point 2", "point 3"]`

  const findings = await sendMessage(
    userPrompt,
    'You are an expert data analyst. Provide thorough, insightful analysis with actionable findings.',
    model as ClaudeModel
  )

  const keyPointsMatch = findings.match(/\[[\s\S]*?\]/g)
  let keyPoints: string[] = []
  if (keyPointsMatch) {
    try {
      keyPoints = JSON.parse(keyPointsMatch[keyPointsMatch.length - 1])
    } catch {
      keyPoints = findings
        .split('\n')
        .filter(line => line.trim().startsWith('-') || line.trim().startsWith('*'))
        .map(line => line.replace(/^[-*]\s*/, '').trim())
        .slice(0, 10)
    }
  }

  return {
    analysisType,
    findings,
    keyPoints,
    model: getModelId(model as ClaudeModel)
  }
}
