'use client'

import { useCallback, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type ReactFlowInstance,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import AgentNode from './AgentNode'
import NodeToolbar from './NodeToolbar'
import ConfigPanel from './ConfigPanel'
import WorkflowHeader from './WorkflowHeader'
import ExecutionPanel from './ExecutionPanel'
import { useWorkflowStore } from '../../store/workflowStore'
import type { AgentNodeType, AgentNode as AgentNodeT } from '../../types/workflow'

const nodeTypes = {
  agent: AgentNode,
}

export default function WorkflowCanvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const [reactFlowInstance, setReactFlowInstance] =
    useState<ReactFlowInstance<AgentNodeT> | null>(null)

  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const selectedNodeId = useWorkflowStore((s) => s.selectedNodeId)
  const isExecuting = useWorkflowStore((s) => s.isExecuting)
  const executionResults = useWorkflowStore((s) => s.executionResults)
  const streamingLogs = useWorkflowStore((s) => s.streamingLogs)
  const onNodesChange = useWorkflowStore((s) => s.onNodesChange)
  const onEdgesChange = useWorkflowStore((s) => s.onEdgesChange)
  const onConnect = useWorkflowStore((s) => s.onConnect)
  const addNode = useWorkflowStore((s) => s.addNode)
  const selectNode = useWorkflowStore((s) => s.selectNode)

  const showExecutionPanel = isExecuting || executionResults.length > 0 || streamingLogs.length > 0

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  // Node dimensions for centering on drop
  const NODE_WIDTH = 280
  const NODE_HEIGHT = 180

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()

      const type = event.dataTransfer.getData(
        'application/agentnode'
      ) as AgentNodeType
      if (!type || !reactFlowInstance) return

      // screenToFlowPosition handles the conversion from screen to flow coordinates
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })

      // Offset by half the node dimensions to center the node on the cursor
      const centeredPosition = {
        x: position.x - NODE_WIDTH / 2,
        y: position.y - NODE_HEIGHT / 2,
      }

      addNode(type, centeredPosition)
    },
    [reactFlowInstance, addNode]
  )

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      selectNode(node.id)
    },
    [selectNode]
  )

  const onPaneClick = useCallback(() => {
    selectNode(null)
  }, [selectNode])

  const configPanelOpen = selectedNodeId !== null

  return (
    <div className="flex h-screen flex-col bg-slate-900">
      <WorkflowHeader />

      <div className="flex flex-1 overflow-hidden relative">
        <aside className="w-72 shrink-0 overflow-y-auto border-r border-slate-700 bg-slate-900 p-4">
          <NodeToolbar onDragStart={() => {}} />
        </aside>

        <div
          ref={reactFlowWrapper}
          className="flex-1 h-full transition-all duration-300 ease-in-out"
          style={{
            marginRight: configPanelOpen ? '320px' : '0px',
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            nodeTypes={nodeTypes}
            fitView={false}
            minZoom={0.3}
            maxZoom={1.5}
            defaultViewport={{ x: 100, y: 100, zoom: 0.8 }}
            proOptions={{ hideAttribution: true }}
            className="bg-slate-900 h-full w-full"
            defaultEdgeOptions={{
              type: 'smoothstep',
              animated: true,
              style: { stroke: '#6366F1', strokeWidth: 2 },
            }}
          >
            <Background
              color="#334155"
              gap={20}
              size={1}
            />
            <Controls
              className="!bg-slate-800 !border-slate-700 !rounded-lg !shadow-lg [&>button]:!bg-slate-800 [&>button]:!border-slate-700 [&>button]:!text-slate-300 [&>button:hover]:!bg-slate-700"
            />
            <MiniMap
              nodeColor={(node) => {
                const data = node.data as { type: AgentNodeType }
                const colors: Record<AgentNodeType, string> = {
                  'content-source': '#10B981',
                  'embedding-generator': '#6366F1',
                  'data-analyzer': '#F59E0B',
                  'reporter': '#EC4899',
                  'custom-agent': '#8B5CF6',
                }
                return colors[data.type] || '#64748B'
              }}
              maskColor="rgba(15, 23, 42, 0.8)"
              className="!bg-slate-800 !border-slate-700 !rounded-lg"
            />
          </ReactFlow>
        </div>

        <aside
          className={`
            fixed top-[57px] right-0 bottom-0 w-80 border-l border-slate-700 bg-slate-900
            transition-transform duration-300 ease-in-out z-20
            ${configPanelOpen ? 'translate-x-0' : 'translate-x-full'}
          `}
        >
          <ConfigPanel />
        </aside>

        {showExecutionPanel && (
          <aside className="w-96 shrink-0 border-l border-slate-700 bg-slate-900 overflow-y-auto">
            <ExecutionPanel />
          </aside>
        )}
      </div>
    </div>
  )
}
