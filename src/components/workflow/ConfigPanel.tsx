import { useRef } from 'react'
import { X, Trash2, Upload, Link, MessageSquare } from 'lucide-react'
import { useWorkflowStore } from '../../store/workflowStore'
import type { AgentNodeData, AgentConfig, ContentSourceMode } from '../../types/workflow'

export default function ConfigPanel() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const nodes = useWorkflowStore((s) => s.nodes)
  const selectedNodeId = useWorkflowStore((s) => s.selectedNodeId)
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const deleteNode = useWorkflowStore((s) => s.deleteNode)
  const selectNode = useWorkflowStore((s) => s.selectNode)

  const selectedNode = nodes.find((n) => n.id === selectedNodeId)

  if (!selectedNode) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="rounded-full bg-slate-800 p-4">
          <svg
            className="h-8 w-8 text-slate-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
        </div>
        <p className="mt-4 text-sm text-slate-400">
          Select a node to configure
        </p>
      </div>
    )
  }

  const data = selectedNode.data as AgentNodeData

  const updateConfig = (key: keyof AgentConfig, value: unknown) => {
    updateNodeData(selectedNodeId!, {
      config: { ...data.config, [key]: value },
    })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-100">Configuration</h3>
        <button
          onClick={() => selectNode(null)}
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-700 hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Node Label
            </label>
            <input
              type="text"
              value={data.label}
              onChange={(e) =>
                updateNodeData(selectedNodeId!, { label: e.target.value })
              }
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              value={data.description}
              onChange={(e) =>
                updateNodeData(selectedNodeId!, { description: e.target.value })
              }
              rows={2}
              className="w-full resize-none rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {(data.type === 'content-source') && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Content Source Mode
                </label>
                <div className="flex gap-2">
                  {[
                    { mode: 'url' as ContentSourceMode, icon: Link, label: 'URL' },
                    { mode: 'file' as ContentSourceMode, icon: Upload, label: 'File' },
                    { mode: 'prompt' as ContentSourceMode, icon: MessageSquare, label: 'Prompt' },
                  ].map(({ mode, icon: Icon, label }) => (
                    <button
                      key={mode}
                      onClick={() => updateConfig('contentSourceMode', mode)}
                      className={`flex flex-1 flex-col items-center gap-1 rounded-lg border px-3 py-2 text-xs transition-colors ${
                        data.config.contentSourceMode === mode
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-400'
                          : 'border-slate-600 bg-slate-800 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {data.config.contentSourceMode === 'url' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    URL
                  </label>
                  <input
                    type="text"
                    value={data.config.sourceUrl || ''}
                    onChange={(e) => updateConfig('sourceUrl', e.target.value)}
                    placeholder="https://example.com/content"
                    className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              )}

              {data.config.contentSourceMode === 'file' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Upload File
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.json,.csv,.html,.xml"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        const reader = new FileReader()
                        reader.onload = (event) => {
                          const content = event.target?.result as string
                          updateConfig('fileContent', content)
                          updateConfig('fileName', file.name)
                        }
                        reader.readAsText(file)
                      }
                    }}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-600 bg-slate-800/50 px-4 py-3 text-sm text-slate-400 transition-colors hover:border-indigo-500 hover:text-indigo-400"
                  >
                    <Upload className="h-4 w-4" />
                    {data.config.fileName || 'Choose file...'}
                  </button>
                  {data.config.fileContent && (
                    <p className="mt-2 text-xs text-emerald-400">
                      File loaded: {data.config.fileContent.length} characters
                    </p>
                  )}
                </div>
              )}

              {data.config.contentSourceMode === 'prompt' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Content Prompt
                    </label>
                    <textarea
                      value={data.config.contentPrompt || ''}
                      onChange={(e) => updateConfig('contentPrompt', e.target.value)}
                      rows={4}
                      placeholder="Get all the installation guides from Sentry's getting started docs for SDKs..."
                      className="w-full resize-none rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <p className="mt-1.5 text-xs text-slate-500">
                      Describe what content the AI should fetch or generate
                    </p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Model
                    </label>
                    <select
                      value={data.config.model || 'claude-sonnet-4-5'}
                      onChange={(e) => updateConfig('model', e.target.value)}
                      className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="claude-opus-4-5">Claude Opus 4.5</option>
                      <option value="claude-sonnet-4-5">Claude Sonnet 4.5</option>
                      <option value="claude-haiku-4-5">Claude Haiku 4.5</option>
                    </select>
                  </div>
                </>
              )}
            </>
          )}

          {(data.type === 'embedding-generator') && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Database Path
              </label>
              <input
                type="text"
                value={data.config.databasePath || ''}
                onChange={(e) => updateConfig('databasePath', e.target.value)}
                placeholder="./embeddings.db"
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          )}

          {(data.type === 'data-analyzer') && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Analysis Type
              </label>
              <select
                value={data.config.analysisType || 'trends'}
                onChange={(e) => updateConfig('analysisType', e.target.value)}
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="trends">Trend Analysis</option>
                <option value="summary">Summarization</option>
                <option value="insights">Key Insights</option>
              </select>
            </div>
          )}

          {(data.type === 'reporter') && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Output Format
              </label>
              <select
                value={data.config.outputFormat || 'markdown'}
                onChange={(e) => updateConfig('outputFormat', e.target.value)}
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="markdown">Markdown</option>
                <option value="text">Plain Text</option>
                <option value="json">JSON</option>
              </select>
            </div>
          )}

          {(data.type === 'custom-agent' || data.type === 'data-analyzer') && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Agent Prompt
              </label>
              <textarea
                value={data.config.prompt || ''}
                onChange={(e) => updateConfig('prompt', e.target.value)}
                rows={4}
                placeholder="Describe what this agent should do..."
                className="w-full resize-none rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          )}

          {(data.type === 'custom-agent' ||
            data.type === 'data-analyzer' ||
            data.type === 'embedding-generator') && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Model
              </label>
              <select
                value={data.config.model || 'claude-sonnet-4-5'}
                onChange={(e) => updateConfig('model', e.target.value)}
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="claude-opus-4-5">Claude Opus 4.5</option>
                <option value="claude-sonnet-4-5">Claude Sonnet 4.5</option>
                <option value="claude-haiku-4-5">Claude Haiku 4.5</option>
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-700 p-4">
        <button
          onClick={() => {
            deleteNode(selectedNodeId!)
            selectNode(null)
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/20"
        >
          <Trash2 className="h-4 w-4" />
          Delete Node
        </button>
      </div>
    </div>
  )
}
