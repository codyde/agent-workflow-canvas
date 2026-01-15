import { memo, useId } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import {
  FileInput,
  Database,
  LineChart,
  FileText,
  Bot,
  Loader2,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import type { AgentNodeData, AgentNodeType } from '../../types/workflow'
import { NODE_TYPE_CONFIGS } from '../../types/workflow'
import { useWorkflowStore } from '../../store/workflowStore'

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  FileInput,
  Database,
  LineChart,
  FileText,
  Bot,
}

const NODE_WIDTH = 280
const NODE_HEIGHT = 180

function AgentNode({ id, data, selected }: NodeProps<AgentNodeData>) {
  const selectNode = useWorkflowStore((s) => s.selectNode)
  const currentlyExecutingNodeId = useWorkflowStore((s) => s.currentlyExecutingNodeId)
  const config = NODE_TYPE_CONFIGS[data.type]
  const Icon = iconMap[config.icon]
  const gradientId = useId()

  // Only show animation if this specific node is currently executing
  const isRunning = currentlyExecutingNodeId === id

  const statusStyles: Record<string, string> = {
    idle: 'border-slate-600',
    running: 'border-indigo-500',
    completed: 'border-emerald-500',
    error: 'border-red-500',
  }

  const StatusIcon = () => {
    switch (data.status) {
      case 'running':
        return <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
      case 'completed':
        return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
      case 'error':
        return <XCircle className="h-3.5 w-3.5 text-red-400" />
      default:
        return null
    }
  }

  const perimeter = 2 * (NODE_WIDTH + NODE_HEIGHT - 8)

  return (
    <div
      className="relative"
      style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
      onClick={() => selectNode(id)}
    >
      {isRunning && (
        <svg
          className="absolute pointer-events-none"
          style={{
            width: NODE_WIDTH + 8,
            height: NODE_HEIGHT + 8,
            left: -4,
            top: -4,
            zIndex: 10,
          }}
        >
          <defs>
            <linearGradient id={gradientId} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
              <stop offset="40%" stopColor="#818cf8" stopOpacity="1" />
              <stop offset="60%" stopColor="#a5b4fc" stopOpacity="1" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect
            x="4"
            y="4"
            width={NODE_WIDTH}
            height={NODE_HEIGHT}
            rx="12"
            ry="12"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="3"
            strokeDasharray={`${perimeter * 0.15} ${perimeter * 0.85}`}
            className="running-trail"
            style={{
              animation: 'trailAnimation 2s linear infinite',
            }}
          />
        </svg>
      )}

      <div
        className={`
          group relative rounded-xl border-2 bg-slate-800/90 backdrop-blur-sm
          transition-all duration-200 hover:bg-slate-800
          ${statusStyles[data.status]}
          ${selected ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-slate-900' : ''}
        `}
        style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
      >
        <Handle
          type="target"
          position={Position.Top}
          className="!h-3 !w-3 !border-2 !border-slate-600 !bg-slate-800 transition-colors hover:!border-indigo-400"
        />

        <div className="p-4 h-full flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${config.color}20` }}
            >
              <Icon className="h-5 w-5" style={{ color: config.color }} />
            </div>
            <StatusIcon />
          </div>

          <div className="mt-3 flex-1 min-h-0">
            <h3 className="text-sm font-semibold text-slate-100">{data.label}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400 line-clamp-2">
              {data.description}
            </p>
          </div>

          {data.status === 'error' && data.error && (
            <div className="mt-2 rounded-md bg-red-500/10 px-2 py-1.5 overflow-hidden">
              <p className="text-xs text-red-400 line-clamp-2 break-words">{data.error}</p>
            </div>
          )}

          {data.status === 'completed' && data.output && (
            <div className="mt-2 rounded-md bg-emerald-500/10 px-2 py-1.5 overflow-hidden">
              <p className="text-xs text-emerald-400 line-clamp-2 break-words">{data.output}</p>
            </div>
          )}
        </div>

        <Handle
          type="source"
          position={Position.Bottom}
          className="!h-3 !w-3 !border-2 !border-slate-600 !bg-slate-800 transition-colors hover:!border-indigo-400"
        />
      </div>
    </div>
  )
}

export default memo(AgentNode)
