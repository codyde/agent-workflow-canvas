import { useState } from 'react'
import {
  Play,
  Square,
  Trash2,
  Download,
  Pencil,
  Check,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import { useWorkflowStore } from '../../store/workflowStore'

export default function WorkflowHeader() {
  const workflowName = useWorkflowStore((s) => s.workflowName)
  const setWorkflowName = useWorkflowStore((s) => s.setWorkflowName)
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const clearWorkflow = useWorkflowStore((s) => s.clearWorkflow)
  const isExecuting = useWorkflowStore((s) => s.isExecuting)
  const executionError = useWorkflowStore((s) => s.executionError)
  const executeWorkflow = useWorkflowStore((s) => s.executeWorkflow)
  const resetExecution = useWorkflowStore((s) => s.resetExecution)

  const [isEditing, setIsEditing] = useState(false)
  const [tempName, setTempName] = useState(workflowName)

  const handleSaveName = () => {
    setWorkflowName(tempName)
    setIsEditing(false)
  }

  const handleExport = () => {
    const workflow = {
      name: workflowName,
      nodes,
      edges,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(workflow, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${workflowName.toLowerCase().replace(/\s+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleRun = async () => {
    if (isExecuting) return
    const result = await executeWorkflow()
    if (!result.success) {
      console.error('Workflow execution failed:', result.error)
    } else {
      console.log('Workflow completed successfully:', result)
    }
  }

  const handleReset = () => {
    resetExecution()
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-700 bg-slate-900 px-6 py-3">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
            <svg
              className="h-4 w-4 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-200">
            Agent Workflow
          </span>
        </div>

        <div className="h-6 w-px bg-slate-700" />

        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <input
                type="text"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                autoFocus
              />
              <button
                onClick={handleSaveName}
                className="rounded-md p-1 text-emerald-400 hover:bg-slate-800"
              >
                <Check className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <h1 className="text-sm font-medium text-slate-100">
                {workflowName}
              </h1>
              <button
                onClick={() => {
                  setTempName(workflowName)
                  setIsEditing(true)
                }}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>

        <span className="text-xs text-slate-500">
          {nodes.length} nodes · {edges.length} connections
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700"
        >
          <Download className="h-4 w-4" />
          Export
        </button>

        <button
          onClick={handleReset}
          className="flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700"
          title="Reset execution status"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>

        <button
          onClick={clearWorkflow}
          className="flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700"
        >
          <Trash2 className="h-4 w-4" />
          Clear
        </button>

        <button
          onClick={handleRun}
          disabled={nodes.length === 0 || isExecuting}
          className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-1.5 text-sm font-medium text-white shadow-lg shadow-indigo-500/25 transition-all hover:shadow-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isExecuting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Run Workflow
            </>
          )}
        </button>
      </div>
    </header>
  )
}
