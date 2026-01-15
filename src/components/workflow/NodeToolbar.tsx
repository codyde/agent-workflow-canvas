import {
  FileInput,
  Database,
  LineChart,
  FileText,
  Bot,
  GripVertical,
} from 'lucide-react'
import type { AgentNodeType } from '../../types/workflow'
import { NODE_TYPE_CONFIGS } from '../../types/workflow'

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  FileInput,
  Database,
  LineChart,
  FileText,
  Bot,
}

interface NodeToolbarProps {
  onDragStart: (type: AgentNodeType) => void
}

export default function NodeToolbar({ onDragStart }: NodeToolbarProps) {
  const nodeTypes = Object.entries(NODE_TYPE_CONFIGS) as [
    AgentNodeType,
    (typeof NODE_TYPE_CONFIGS)[AgentNodeType]
  ][]

  return (
    <div className="flex flex-col gap-2">
      <h3 className="px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
        Agent Nodes
      </h3>
      <div className="flex flex-col gap-1.5">
        {nodeTypes.map(([type, config]) => {
          const Icon = iconMap[config.icon]
          return (
            <div
              key={type}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/agentnode', type)
                e.dataTransfer.effectAllowed = 'move'
                onDragStart(type)
              }}
              className="group flex cursor-grab items-center gap-3 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2.5 transition-all hover:border-slate-600 hover:bg-slate-800 active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4 text-slate-600 transition-colors group-hover:text-slate-400" />
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                style={{ backgroundColor: `${config.color}20` }}
              >
                <Icon className="h-4 w-4" style={{ color: config.color }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-200">
                  {config.label}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {config.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
