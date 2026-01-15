import { createFileRoute } from '@tanstack/react-router'
import { WorkflowCanvas } from '../components/workflow'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return <WorkflowCanvas />
}
