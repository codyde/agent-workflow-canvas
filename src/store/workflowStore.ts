import { create } from 'zustand'
import {
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type NodeChange,
  type EdgeChange,
  type Connection,
} from '@xyflow/react'
import { v4 as uuidv4 } from 'uuid'
import type {
  AgentNode,
  WorkflowEdge,
  AgentNodeType,
  AgentNodeData,
  NodeStatus,
  WorkflowExecutionRequest,
  WorkflowExecutionResponse,
  NodeExecutionResult,
  StreamingLog,
  StreamingLogType,
} from '../types/workflow'
import { NODE_TYPE_CONFIGS } from '../types/workflow'
import { executeWorkflowServer } from '../services/executeWorkflowServer'

interface WorkflowState {
  nodes: AgentNode[]
  edges: WorkflowEdge[]
  selectedNodeId: string | null
  workflowName: string
  isExecuting: boolean
  currentlyExecutingNodeId: string | null
  executionResults: NodeExecutionResult[]
  executionError: string | null
  lastRunId: string | null
  lastRunPath: string | null
  streamingLogs: StreamingLog[]
  finalNodeId: string | null
  executionJustCompleted: boolean

  onNodesChange: (changes: NodeChange<AgentNode>[]) => void
  onEdgesChange: (changes: EdgeChange<WorkflowEdge>[]) => void
  onConnect: (connection: Connection) => void

  addNode: (type: AgentNodeType, position: { x: number; y: number }) => void
  updateNodeData: (nodeId: string, data: Partial<AgentNodeData>) => void
  updateNodeStatus: (nodeId: string, status: NodeStatus, output?: string, error?: string) => void
  deleteNode: (nodeId: string) => void
  selectNode: (nodeId: string | null) => void
  setWorkflowName: (name: string) => void
  addStreamingLog: (nodeId: string, nodeName: string, type: StreamingLogType, message: string) => void
  clearStreamingLogs: () => void

  clearWorkflow: () => void
  getExecutionOrder: () => string[]
  executeWorkflow: () => Promise<WorkflowExecutionResponse>
  resetExecution: () => void
  clearExecutionJustCompleted: () => void
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  workflowName: 'Untitled Workflow',
  isExecuting: false,
  currentlyExecutingNodeId: null,
  executionResults: [],
  executionError: null,
  lastRunId: null,
  lastRunPath: null,
  streamingLogs: [],
  finalNodeId: null,
  executionJustCompleted: false,

  onNodesChange: (changes) => {
    const currentNodes = get().nodes
    const NODE_WIDTH = 280
    const NODE_HEIGHT = 180
    const MIN_SEPARATION = 20

    // Get collision info for a position
    const getCollisionInfo = (
      movingNodeId: string,
      newPos: { x: number; y: number }
    ): { collides: boolean; collidingNode?: AgentNode; overlap?: { x: number; y: number } } => {
      for (const node of currentNodes) {
        if (node.id === movingNodeId) continue

        const nodeLeft = node.position.x - MIN_SEPARATION
        const nodeRight = node.position.x + NODE_WIDTH + MIN_SEPARATION
        const nodeTop = node.position.y - MIN_SEPARATION
        const nodeBottom = node.position.y + NODE_HEIGHT + MIN_SEPARATION

        const newLeft = newPos.x
        const newRight = newPos.x + NODE_WIDTH
        const newTop = newPos.y
        const newBottom = newPos.y + NODE_HEIGHT

        if (
          newLeft < nodeRight &&
          newRight > nodeLeft &&
          newTop < nodeBottom &&
          newBottom > nodeTop
        ) {
          // Calculate overlap amounts
          const overlapLeft = nodeRight - newLeft
          const overlapRight = newRight - nodeLeft
          const overlapTop = nodeBottom - newTop
          const overlapBottom = newBottom - nodeTop

          // Find smallest overlap direction
          const minOverlapX = Math.min(overlapLeft, overlapRight)
          const minOverlapY = Math.min(overlapTop, overlapBottom)

          return {
            collides: true,
            collidingNode: node,
            overlap: {
              x: overlapLeft < overlapRight ? -overlapLeft : overlapRight,
              y: overlapTop < overlapBottom ? -overlapTop : overlapBottom,
            },
          }
        }
      }
      return { collides: false }
    }

    // Find nearest valid position by sliding around obstacles
    const findNearestValidPosition = (
      movingNodeId: string,
      desiredPos: { x: number; y: number },
      currentPos: { x: number; y: number }
    ): { x: number; y: number } => {
      const collision = getCollisionInfo(movingNodeId, desiredPos)

      if (!collision.collides) {
        return desiredPos
      }

      // Calculate movement direction
      const moveDir = {
        x: desiredPos.x - currentPos.x,
        y: desiredPos.y - currentPos.y,
      }

      const collidingNode = collision.collidingNode!

      // Try sliding perpendicular to the collision
      // If moving mostly horizontally, try sliding vertically
      // If moving mostly vertically, try sliding horizontally
      const isHorizontalMove = Math.abs(moveDir.x) > Math.abs(moveDir.y)

      const candidates: { x: number; y: number }[] = []

      if (isHorizontalMove) {
        // Moving horizontally - try sliding up or down
        const slideAmount = NODE_HEIGHT + MIN_SEPARATION * 2

        // Slide above the obstacle
        candidates.push({
          x: desiredPos.x,
          y: collidingNode.position.y - NODE_HEIGHT - MIN_SEPARATION,
        })
        // Slide below the obstacle
        candidates.push({
          x: desiredPos.x,
          y: collidingNode.position.y + NODE_HEIGHT + MIN_SEPARATION,
        })
        // Stop at obstacle edge (horizontal)
        if (moveDir.x > 0) {
          candidates.push({
            x: collidingNode.position.x - NODE_WIDTH - MIN_SEPARATION,
            y: desiredPos.y,
          })
        } else {
          candidates.push({
            x: collidingNode.position.x + NODE_WIDTH + MIN_SEPARATION,
            y: desiredPos.y,
          })
        }
      } else {
        // Moving vertically - try sliding left or right
        // Slide left of obstacle
        candidates.push({
          x: collidingNode.position.x - NODE_WIDTH - MIN_SEPARATION,
          y: desiredPos.y,
        })
        // Slide right of obstacle
        candidates.push({
          x: collidingNode.position.x + NODE_WIDTH + MIN_SEPARATION,
          y: desiredPos.y,
        })
        // Stop at obstacle edge (vertical)
        if (moveDir.y > 0) {
          candidates.push({
            x: desiredPos.x,
            y: collidingNode.position.y - NODE_HEIGHT - MIN_SEPARATION,
          })
        } else {
          candidates.push({
            x: desiredPos.x,
            y: collidingNode.position.y + NODE_HEIGHT + MIN_SEPARATION,
          })
        }
      }

      // Find the closest valid candidate to the desired position
      let bestCandidate = currentPos
      let bestDistance = Infinity

      for (const candidate of candidates) {
        const candidateCollision = getCollisionInfo(movingNodeId, candidate)
        if (!candidateCollision.collides) {
          const dist = Math.sqrt(
            Math.pow(candidate.x - desiredPos.x, 2) +
            Math.pow(candidate.y - desiredPos.y, 2)
          )
          if (dist < bestDistance) {
            bestDistance = dist
            bestCandidate = candidate
          }
        }
      }

      // If no valid candidate, interpolate towards desired position until collision
      if (bestDistance === Infinity) {
        const steps = 10
        for (let i = steps; i >= 1; i--) {
          const t = i / steps
          const interpolated = {
            x: currentPos.x + (desiredPos.x - currentPos.x) * t,
            y: currentPos.y + (desiredPos.y - currentPos.y) * t,
          }
          if (!getCollisionInfo(movingNodeId, interpolated).collides) {
            return interpolated
          }
        }
        return currentPos
      }

      return bestCandidate
    }

    // Process position changes with smooth collision avoidance
    const filteredChanges = changes.map((change) => {
      if (change.type === 'position' && change.position) {
        const currentNode = currentNodes.find((n) => n.id === change.id)
        if (currentNode) {
          const validPosition = findNearestValidPosition(
            change.id,
            change.position,
            currentNode.position
          )
          return {
            ...change,
            position: validPosition,
          }
        }
      }
      return change
    })

    set({
      nodes: applyNodeChanges(filteredChanges, currentNodes),
    })
  },

  onEdgesChange: (changes) => {
    set({
      edges: applyEdgeChanges(changes, get().edges),
    })
  },

  onConnect: (connection) => {
    set({
      edges: addEdge(
        {
          ...connection,
          type: 'smoothstep',
          animated: true,
          style: { stroke: '#6366F1', strokeWidth: 2 },
        },
        get().edges
      ),
    })
  },

  addNode: (type, position) => {
    const config = NODE_TYPE_CONFIGS[type]
    const existingNodes = get().nodes

    // Node dimensions and minimum separation (1 grid cell = 20px)
    const NODE_WIDTH = 280
    const NODE_HEIGHT = 180
    const MIN_SEPARATION = 20

    // Check if a position collides with existing nodes
    const checkCollision = (pos: { x: number; y: number }) => {
      for (const node of existingNodes) {
        const nodeLeft = node.position.x - MIN_SEPARATION
        const nodeRight = node.position.x + NODE_WIDTH + MIN_SEPARATION
        const nodeTop = node.position.y - MIN_SEPARATION
        const nodeBottom = node.position.y + NODE_HEIGHT + MIN_SEPARATION

        const newLeft = pos.x
        const newRight = pos.x + NODE_WIDTH
        const newTop = pos.y
        const newBottom = pos.y + NODE_HEIGHT

        // Check for overlap
        if (
          newLeft < nodeRight &&
          newRight > nodeLeft &&
          newTop < nodeBottom &&
          newBottom > nodeTop
        ) {
          return true
        }
      }
      return false
    }

    // Find a valid position if there's a collision
    const findValidPosition = (startPos: { x: number; y: number }) => {
      if (!checkCollision(startPos)) {
        return startPos
      }

      // Try positions in a spiral pattern
      const step = NODE_WIDTH + MIN_SEPARATION
      const directions = [
        { x: 1, y: 0 },   // right
        { x: 0, y: 1 },   // down
        { x: -1, y: 0 },  // left
        { x: 0, y: -1 },  // up
      ]

      let currentPos = { ...startPos }
      let dirIndex = 0
      let stepsInDirection = 1
      let stepsTaken = 0
      let turnCount = 0

      for (let attempt = 0; attempt < 100; attempt++) {
        currentPos = {
          x: currentPos.x + directions[dirIndex].x * step,
          y: currentPos.y + directions[dirIndex].y * step,
        }
        stepsTaken++

        if (!checkCollision(currentPos)) {
          return currentPos
        }

        if (stepsTaken >= stepsInDirection) {
          stepsTaken = 0
          dirIndex = (dirIndex + 1) % 4
          turnCount++
          if (turnCount % 2 === 0) {
            stepsInDirection++
          }
        }
      }

      // Fallback: place to the right of the rightmost node
      const maxX = Math.max(...existingNodes.map(n => n.position.x), 0)
      return { x: maxX + NODE_WIDTH + MIN_SEPARATION * 2, y: startPos.y }
    }

    const validPosition = findValidPosition(position)

    const newNode: AgentNode = {
      id: uuidv4(),
      type: 'agent',
      position: validPosition,
      data: {
        label: config.label,
        type,
        status: 'idle',
        description: config.description,
        config: { ...config.defaultConfig },
      },
    }
    set({ nodes: [...get().nodes, newNode] })
  },

  updateNodeData: (nodeId, data) => {
    set({
      nodes: get().nodes.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, ...data } }
          : node
      ),
    })
  },

  updateNodeStatus: (nodeId, status, output, error) => {
    set({
      nodes: get().nodes.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, status, output, error } }
          : node
      ),
    })
  },

  deleteNode: (nodeId) => {
    set({
      nodes: get().nodes.filter((node) => node.id !== nodeId),
      edges: get().edges.filter(
        (edge) => edge.source !== nodeId && edge.target !== nodeId
      ),
      selectedNodeId:
        get().selectedNodeId === nodeId ? null : get().selectedNodeId,
    })
  },

  selectNode: (nodeId) => {
    set({ selectedNodeId: nodeId })
  },

  setWorkflowName: (name) => {
    set({ workflowName: name })
  },

  addStreamingLog: (nodeId, nodeName, type, message) => {
    const log: StreamingLog = {
      id: uuidv4(),
      nodeId,
      nodeName,
      type,
      message,
      timestamp: Date.now(),
    }
    set({ streamingLogs: [...get().streamingLogs, log] })
  },

  clearStreamingLogs: () => {
    set({ streamingLogs: [] })
  },

  clearWorkflow: () => {
    set({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      workflowName: 'Untitled Workflow',
    })
  },

  getExecutionOrder: () => {
    const { nodes, edges } = get()
    const nodeMap = new Map(nodes.map((n) => [n.id, n]))
    const inDegree = new Map<string, number>()
    const adjacency = new Map<string, string[]>()

    nodes.forEach((node) => {
      inDegree.set(node.id, 0)
      adjacency.set(node.id, [])
    })

    edges.forEach((edge) => {
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1)
      adjacency.get(edge.source)?.push(edge.target)
    })

    const queue: string[] = []
    inDegree.forEach((degree, nodeId) => {
      if (degree === 0) queue.push(nodeId)
    })

    const order: string[] = []
    while (queue.length > 0) {
      const nodeId = queue.shift()!
      order.push(nodeId)
      adjacency.get(nodeId)?.forEach((neighbor) => {
        const newDegree = (inDegree.get(neighbor) || 1) - 1
        inDegree.set(neighbor, newDegree)
        if (newDegree === 0) queue.push(neighbor)
      })
    }

    return order
  },

  executeWorkflow: async () => {
    const { nodes, edges, workflowName, getExecutionOrder, updateNodeStatus, addStreamingLog, clearStreamingLogs, selectNode } = get()
    const executionOrder = getExecutionOrder()

    if (executionOrder.length === 0) {
      const error = 'No nodes to execute'
      set({ executionError: error })
      return { success: false, results: [], totalTimeMs: 0, error }
    }

    // Close config panel when workflow starts
    selectNode(null)
    clearStreamingLogs()

    set({
      isExecuting: true,
      currentlyExecutingNodeId: null,
      executionResults: [],
      executionError: null,
    })

    const nodeMap = new Map(nodes.map(n => [n.id, n]))

    // Reset all nodes to idle
    nodes.forEach(node => {
      updateNodeStatus(node.id, 'idle', undefined, undefined)
    })

    addStreamingLog('system', 'Workflow', 'info', `Starting workflow execution with ${executionOrder.length} nodes`)

    executionOrder.forEach((nodeId, index) => {
      const node = nodeMap.get(nodeId)
      if (node) {
        addStreamingLog(nodeId, node.data.label, 'info', `Queued for execution (step ${index + 1}/${executionOrder.length})`)
      }
    })

    // Set first node as currently executing
    if (executionOrder.length > 0) {
      const firstNode = nodeMap.get(executionOrder[0])
      if (firstNode) {
        set({ currentlyExecutingNodeId: executionOrder[0] })
        updateNodeStatus(executionOrder[0], 'running', undefined, undefined)
        addStreamingLog(executionOrder[0], firstNode.data.label, 'progress', `Executing ${firstNode.data.type} agent...`)
      }
    }

    const request: WorkflowExecutionRequest = {
      workflowName,
      nodes,
      edges,
      executionOrder,
    }

    try {
      const result = await executeWorkflowServer({ data: request })

      // Process results and update node statuses
      result.results.forEach((nodeResult, index) => {
        const node = nodeMap.get(nodeResult.nodeId)
        const nodeName = node?.data.label || nodeResult.nodeId
        const status: NodeStatus = nodeResult.success ? 'completed' : 'error'
        const output = nodeResult.output
          ? typeof nodeResult.output === 'string'
            ? nodeResult.output
            : JSON.stringify(nodeResult.output, null, 2)
          : undefined

        if (nodeResult.success) {
          addStreamingLog(nodeResult.nodeId, nodeName, 'success', `Completed in ${nodeResult.executionTimeMs}ms`)
          if (output) {
            const preview = output.length > 200 ? output.substring(0, 200) + '...' : output
            addStreamingLog(nodeResult.nodeId, nodeName, 'info', `Output: ${preview}`)
          }
        } else {
          addStreamingLog(nodeResult.nodeId, nodeName, 'error', `Failed: ${nodeResult.error}`)
        }

        updateNodeStatus(nodeResult.nodeId, status, output, nodeResult.error)
      })

      const successCount = result.results.filter(r => r.success).length
      const failCount = result.results.filter(r => !r.success).length
      addStreamingLog('system', 'Workflow', result.success ? 'success' : 'error',
        `Execution complete: ${successCount} succeeded, ${failCount} failed (${result.totalTimeMs}ms total)`)

      // Get final node ID for expanding results
      const finalNode = executionOrder.length > 0 ? executionOrder[executionOrder.length - 1] : null

      set({
        isExecuting: false,
        currentlyExecutingNodeId: null,
        executionResults: result.results,
        executionError: result.error || null,
        lastRunId: result.runId || null,
        lastRunPath: result.runPath || null,
        finalNodeId: finalNode,
        executionJustCompleted: true,
      })

      return result
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      addStreamingLog('system', 'Workflow', 'error', `Execution failed: ${errorMessage}`)
      set({
        isExecuting: false,
        currentlyExecutingNodeId: null,
        executionError: errorMessage,
      })
      return { success: false, results: [], totalTimeMs: 0, error: errorMessage }
    }
  },

  resetExecution: () => {
    const { nodes, updateNodeStatus, clearStreamingLogs } = get()
    nodes.forEach(node => {
      updateNodeStatus(node.id, 'idle', undefined, undefined)
    })
    clearStreamingLogs()
    set({
      currentlyExecutingNodeId: null,
      executionResults: [],
      executionError: null,
      lastRunId: null,
      lastRunPath: null,
      finalNodeId: null,
      executionJustCompleted: false,
    })
  },

  clearExecutionJustCompleted: () => {
    set({ executionJustCompleted: false })
  },
}))
