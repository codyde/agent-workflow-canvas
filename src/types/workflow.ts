import type { Node, Edge } from '@xyflow/react'

export type AgentNodeType =
  | 'content-source'
  | 'embedding-generator'
  | 'data-analyzer'
  | 'reporter'
  | 'custom-agent'

export type NodeStatus = 'idle' | 'running' | 'completed' | 'error'

export interface AgentNodeData {
  label: string
  type: AgentNodeType
  status: NodeStatus
  description: string
  config: AgentConfig
  output?: string
  error?: string
}

export type ClaudeModel = 'claude-opus-4-5' | 'claude-sonnet-4-5' | 'claude-haiku-4-5'

export type ContentSourceMode = 'url' | 'file' | 'prompt'

export interface AgentConfig {
  prompt?: string
  model?: ClaudeModel
  sourceUrl?: string
  sourceType?: 'url' | 'file' | 'api'
  contentSourceMode?: ContentSourceMode
  fileContent?: string
  fileName?: string
  contentPrompt?: string
  databasePath?: string
  analysisType?: 'trends' | 'summary' | 'insights'
  outputFormat?: 'text' | 'json' | 'markdown'
  customParams?: Record<string, unknown>
}

export type AgentNode = Node<AgentNodeData, 'agent'>

export type WorkflowEdge = Edge

export interface Workflow {
  id: string
  name: string
  description: string
  nodes: AgentNode[]
  edges: WorkflowEdge[]
  createdAt: Date
  updatedAt: Date
}

export interface WorkflowExecution {
  id: string
  workflowId: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  startedAt?: Date
  completedAt?: Date
  results: Record<string, unknown>
  errors: Record<string, string>
}

export const NODE_TYPE_CONFIGS: Record<AgentNodeType, {
  label: string
  description: string
  icon: string
  color: string
  defaultConfig: Partial<AgentConfig>
}> = {
  'content-source': {
    label: 'Content Source',
    description: 'Reads content from URLs, files, or AI prompts',
    icon: 'FileInput',
    color: '#10B981',
    defaultConfig: {
      contentSourceMode: 'url',
      sourceUrl: '',
    }
  },
  'embedding-generator': {
    label: 'Embedding Generator',
    description: 'Creates embeddings and stores in SQLite',
    icon: 'Database',
    color: '#6366F1',
    defaultConfig: {
      databasePath: './embeddings.db',
      model: 'claude-haiku-4-5',
    }
  },
  'data-analyzer': {
    label: 'Data Analyzer',
    description: 'Analyzes data for patterns and trends',
    icon: 'LineChart',
    color: '#F59E0B',
    defaultConfig: {
      analysisType: 'trends',
      model: 'claude-sonnet-4-5',
    }
  },
  'reporter': {
    label: 'Reporter',
    description: 'Generates reports from analysis results',
    icon: 'FileText',
    color: '#EC4899',
    defaultConfig: {
      outputFormat: 'markdown',
    }
  },
  'custom-agent': {
    label: 'Custom Agent',
    description: 'Run custom agent tasks with your prompt',
    icon: 'Bot',
    color: '#8B5CF6',
    defaultConfig: {
      prompt: '',
      model: 'claude-sonnet-4-5',
    }
  },
}

export interface ExecutionContext {
  nodeId: string
  inputs: Record<string, unknown>
  previousOutputs: Map<string, unknown>
}

export interface NodeExecutionResult {
  nodeId: string
  success: boolean
  output?: unknown
  error?: string
  executionTimeMs: number
}

export interface WorkflowExecutionRequest {
  workflowName: string
  nodes: AgentNode[]
  edges: WorkflowEdge[]
  executionOrder: string[]
}

export interface WorkflowExecutionResponse {
  success: boolean
  results: NodeExecutionResult[]
  totalTimeMs: number
  error?: string
  runId?: string
  runPath?: string
}

export interface WorkflowRun {
  id: string
  workflowName: string
  startedAt: string
  completedAt?: string
  status: 'running' | 'completed' | 'failed'
  results: NodeExecutionResult[]
  totalTimeMs?: number
  error?: string
}

export type StreamingLogType = 'info' | 'success' | 'error' | 'progress'

export interface StreamingLog {
  id: string
  nodeId: string
  nodeName: string
  type: StreamingLogType
  message: string
  timestamp: number
}
