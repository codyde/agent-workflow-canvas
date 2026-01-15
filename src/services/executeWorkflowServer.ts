import { createServerFn } from '@tanstack/react-start'
import { executeWorkflow } from './workflowExecutor'
import type { WorkflowExecutionRequest, WorkflowExecutionResponse } from '../types/workflow'

export const executeWorkflowServer = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => data as WorkflowExecutionRequest)
  .handler(async ({ data }): Promise<WorkflowExecutionResponse> => {
    try {
      if (!data.nodes || !data.executionOrder) {
        return {
          success: false,
          error: 'Missing required fields: nodes and executionOrder',
          results: [],
          totalTimeMs: 0
        }
      }

      const result = await executeWorkflow(data)
      return result
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      return {
        success: false,
        error: errorMessage,
        results: [],
        totalTimeMs: 0
      }
    }
  })
