import type {
  WorkflowExecutionRequest,
  WorkflowExecutionResponse,
  NodeExecutionResult,
  AgentNode,
  AgentNodeData,
  WorkflowRun,
} from '../types/workflow'
import { executeContentSource } from './agents/contentSource'
import { executeEmbeddingGenerator } from './agents/embeddingGenerator'
import { executeDataAnalyzer } from './agents/dataAnalyzer'
import { executeReporter } from './agents/reporter'
import { executeCustomAgent } from './agents/customAgent'

const RUNS_DIR = './runs'

async function ensureRunsDir(): Promise<void> {
  const fs = await import('fs/promises')
  const path = await import('path')
  try {
    await fs.mkdir(path.resolve(RUNS_DIR), { recursive: true })
  } catch {
    // Directory may already exist
  }
}

async function saveRun(run: WorkflowRun): Promise<string> {
  const fs = await import('fs/promises')
  const path = await import('path')
  await ensureRunsDir()
  const filename = `run-${run.id}.json`
  const filepath = path.resolve(RUNS_DIR, filename)
  await fs.writeFile(filepath, JSON.stringify(run, null, 2))
  return filepath
}

function generateRunId(): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const random = Math.random().toString(36).substring(2, 8)
  return `${timestamp}-${random}`
}

export async function executeWorkflow(
  request: WorkflowExecutionRequest
): Promise<WorkflowExecutionResponse> {
  const startTime = Date.now()
  const runId = generateRunId()
  const results: NodeExecutionResult[] = []
  const nodeOutputs = new Map<string, unknown>()
  const nodeMap = new Map<string, AgentNode>()

  const run: WorkflowRun = {
    id: runId,
    workflowName: request.workflowName,
    startedAt: new Date().toISOString(),
    status: 'running',
    results: [],
  }

  for (const node of request.nodes) {
    nodeMap.set(node.id, node)
  }

  const edgeMap = new Map<string, string[]>()
  for (const edge of request.edges) {
    const existing = edgeMap.get(edge.target) || []
    existing.push(edge.source)
    edgeMap.set(edge.target, existing)
  }

  try {
    for (const nodeId of request.executionOrder) {
      const node = nodeMap.get(nodeId)
      if (!node) {
        results.push({
          nodeId,
          success: false,
          error: `Node ${nodeId} not found`,
          executionTimeMs: 0
        })
        continue
      }

      const inputNodeIds = edgeMap.get(nodeId) || []
      const inputs: Record<string, unknown> = {}
      for (const inputId of inputNodeIds) {
        if (nodeOutputs.has(inputId)) {
          inputs[inputId] = nodeOutputs.get(inputId)
        }
      }

      const nodeStartTime = Date.now()
      try {
        const output = await executeNode(node.data, inputs, nodeOutputs)
        nodeOutputs.set(nodeId, output)

        results.push({
          nodeId,
          success: true,
          output,
          executionTimeMs: Date.now() - nodeStartTime
        })
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        results.push({
          nodeId,
          success: false,
          error: errorMessage,
          executionTimeMs: Date.now() - nodeStartTime
        })

        run.status = 'failed'
        run.completedAt = new Date().toISOString()
        run.results = results
        run.totalTimeMs = Date.now() - startTime
        run.error = `Node ${node.data.label} failed: ${errorMessage}`
        const runPath = await saveRun(run)

        return {
          success: false,
          results,
          totalTimeMs: Date.now() - startTime,
          error: `Node ${node.data.label} failed: ${errorMessage}`,
          runId,
          runPath,
        }
      }
    }

    run.status = 'completed'
    run.completedAt = new Date().toISOString()
    run.results = results
    run.totalTimeMs = Date.now() - startTime
    const runPath = await saveRun(run)

    return {
      success: true,
      results,
      totalTimeMs: Date.now() - startTime,
      runId,
      runPath,
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    run.status = 'failed'
    run.completedAt = new Date().toISOString()
    run.results = results
    run.totalTimeMs = Date.now() - startTime
    run.error = errorMessage
    const runPath = await saveRun(run)

    return {
      success: false,
      results,
      totalTimeMs: Date.now() - startTime,
      error: errorMessage,
      runId,
      runPath,
    }
  }
}

async function executeNode(
  data: AgentNodeData,
  inputs: Record<string, unknown>,
  previousOutputs: Map<string, unknown>
): Promise<unknown> {
  const inputValues = Object.values(inputs)
  const primaryInput = inputValues.length > 0 ? inputValues[0] : undefined

  switch (data.type) {
    case 'content-source':
      return executeContentSource(data.config)

    case 'embedding-generator':
      return executeEmbeddingGenerator(data.config, primaryInput)

    case 'data-analyzer':
      return executeDataAnalyzer(data.config, primaryInput)

    case 'reporter':
      return executeReporter(data.config, primaryInput)

    case 'custom-agent':
      return executeCustomAgent(data.config, primaryInput, previousOutputs)

    default:
      throw new Error(`Unknown node type: ${data.type}`)
  }
}
