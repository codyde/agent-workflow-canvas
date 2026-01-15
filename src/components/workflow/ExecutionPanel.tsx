import {
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Activity,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Info,
  AlertCircle,
  Terminal,
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { useWorkflowStore } from '../../store/workflowStore'
import type { NodeExecutionResult, StreamingLog, StreamingLogType } from '../../types/workflow'

function formatTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${(ms / 60000).toFixed(1)}m`
}

function formatTimestamp(ts: number): string {
  const date = new Date(ts)
  return date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

const logTypeStyles: Record<StreamingLogType, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  info: { icon: Info, color: 'text-slate-400' },
  success: { icon: CheckCircle2, color: 'text-emerald-400' },
  error: { icon: XCircle, color: 'text-red-400' },
  progress: { icon: Loader2, color: 'text-indigo-400' },
}

function LogEntry({ log }: { log: StreamingLog }) {
  const style = logTypeStyles[log.type]
  const Icon = style.icon
  const isProgress = log.type === 'progress'

  return (
    <div className="flex items-start gap-2 py-1.5 px-2 hover:bg-slate-800/50 rounded text-xs">
      <span className="text-slate-600 shrink-0 w-16">{formatTimestamp(log.timestamp)}</span>
      <Icon className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${style.color} ${isProgress ? 'animate-spin' : ''}`} />
      <span className="text-indigo-400 shrink-0 font-medium">[{log.nodeName}]</span>
      <span className={`${style.color} break-words`}>{log.message}</span>
    </div>
  )
}

function ResultItem({ result, nodeName, defaultExpanded = false }: { result: NodeExecutionResult; nodeName: string; defaultExpanded?: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  // Update expanded state when defaultExpanded changes (e.g., after workflow completes)
  useEffect(() => {
    if (defaultExpanded) {
      setExpanded(true)
    }
  }, [defaultExpanded])

  const outputPreview = result.output
    ? typeof result.output === 'string'
      ? result.output.substring(0, 200)
      : JSON.stringify(result.output, null, 2).substring(0, 200)
    : null

  return (
    <div className="border border-slate-700 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-3 bg-slate-800 hover:bg-slate-750 transition-colors"
      >
        <div className="flex items-center gap-3">
          {result.success ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          ) : (
            <XCircle className="h-5 w-5 text-red-400" />
          )}
          <span className="text-sm font-medium text-slate-200">{nodeName}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{formatTime(result.executionTimeMs)}</span>
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="p-3 bg-slate-850 border-t border-slate-700">
          {result.error ? (
            <div className="text-sm text-red-400 font-mono bg-red-950/30 p-2 rounded">
              {result.error}
            </div>
          ) : outputPreview ? (
            <div className="text-sm text-slate-300 font-mono bg-slate-900 p-2 rounded max-h-64 overflow-auto whitespace-pre-wrap">
              {typeof result.output === 'string'
                ? result.output
                : JSON.stringify(result.output, null, 2)}
            </div>
          ) : (
            <div className="text-sm text-slate-500 italic">No output</div>
          )}
        </div>
      )}
    </div>
  )
}

export default function ExecutionPanel() {
  const isExecuting = useWorkflowStore((s) => s.isExecuting)
  const executionResults = useWorkflowStore((s) => s.executionResults)
  const executionError = useWorkflowStore((s) => s.executionError)
  const streamingLogs = useWorkflowStore((s) => s.streamingLogs)
  const nodes = useWorkflowStore((s) => s.nodes)
  const lastRunId = useWorkflowStore((s) => s.lastRunId)
  const lastRunPath = useWorkflowStore((s) => s.lastRunPath)
  const finalNodeId = useWorkflowStore((s) => s.finalNodeId)
  const executionJustCompleted = useWorkflowStore((s) => s.executionJustCompleted)
  const clearExecutionJustCompleted = useWorkflowStore((s) => s.clearExecutionJustCompleted)

  const [activeTab, setActiveTab] = useState<'logs' | 'results'>('logs')
  const logsEndRef = useRef<HTMLDivElement>(null)

  const nodeMap = new Map(nodes.map((n) => [n.id, n.data.label]))

  const completedCount = executionResults.filter((r) => r.success).length
  const failedCount = executionResults.filter((r) => !r.success).length
  const totalTime = executionResults.reduce((sum, r) => sum + r.executionTimeMs, 0)

  // Switch to results tab when execution completes
  useEffect(() => {
    if (executionJustCompleted && executionResults.length > 0) {
      setActiveTab('results')
      clearExecutionJustCompleted()
    }
  }, [executionJustCompleted, executionResults.length, clearExecutionJustCompleted])

  useEffect(() => {
    if (activeTab === 'logs' && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [streamingLogs, activeTab])

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="h-5 w-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-slate-100">Execution</h2>
        </div>

        {isExecuting ? (
          <div className="flex items-center gap-2 text-indigo-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Running workflow...</span>
          </div>
        ) : executionResults.length > 0 ? (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-800 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-emerald-400">{completedCount}</div>
              <div className="text-xs text-slate-400">Completed</div>
            </div>
            <div className="bg-slate-800 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-red-400">{failedCount}</div>
              <div className="text-xs text-slate-400">Failed</div>
            </div>
            <div className="bg-slate-800 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-slate-200">{formatTime(totalTime)}</div>
              <div className="text-xs text-slate-400">Total Time</div>
            </div>
          </div>
        ) : null}

        {executionError && (
          <div className="mt-3 p-2 bg-red-950/30 border border-red-800 rounded-lg">
            <div className="flex items-center gap-2 text-red-400">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Execution Error</span>
            </div>
            <p className="text-xs text-red-300 mt-1">{executionError}</p>
          </div>
        )}

        {lastRunPath && (
          <div className="mt-3 p-2 bg-indigo-950/30 border border-indigo-800 rounded-lg">
            <div className="flex items-center gap-2 text-indigo-400">
              <FolderOpen className="h-4 w-4" />
              <span className="text-sm font-medium">Run Saved</span>
            </div>
            <p className="text-xs text-indigo-300 mt-1 font-mono break-all">{lastRunPath}</p>
            {lastRunId && (
              <p className="text-xs text-slate-500 mt-1">ID: {lastRunId}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex border-b border-slate-700">
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'logs'
              ? 'text-indigo-400 border-b-2 border-indigo-400 bg-indigo-500/5'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Terminal className="h-4 w-4" />
          Live Logs
          {streamingLogs.length > 0 && (
            <span className="px-1.5 py-0.5 text-xs bg-indigo-500/20 rounded">{streamingLogs.length}</span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('results')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'results'
              ? 'text-indigo-400 border-b-2 border-indigo-400 bg-indigo-500/5'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Results
          {executionResults.length > 0 && (
            <span className="px-1.5 py-0.5 text-xs bg-indigo-500/20 rounded">{executionResults.length}</span>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'logs' ? (
          <div className="p-2">
            {streamingLogs.length === 0 ? (
              <div className="text-center text-slate-500 py-8">
                <Terminal className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No logs yet</p>
                <p className="text-xs mt-1">Run the workflow to see live output</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {streamingLogs.map((log) => (
                  <LogEntry key={log.id} log={log} />
                ))}
                <div ref={logsEndRef} />
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-2">
            {executionResults.length === 0 ? (
              <div className="text-center text-slate-500 py-8">
                <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No execution results yet</p>
                <p className="text-xs mt-1">Run the workflow to see results here</p>
              </div>
            ) : (
              executionResults.map((result) => (
                <ResultItem
                  key={result.nodeId}
                  result={result}
                  nodeName={nodeMap.get(result.nodeId) || result.nodeId}
                  defaultExpanded={result.nodeId === finalNodeId}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
