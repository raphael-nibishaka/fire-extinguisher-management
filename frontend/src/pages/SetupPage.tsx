import { Card } from '@/components/ui/Card'

const dependencies = [
  'react, react-dom',
  'react-router-dom',
  '@tanstack/react-query',
  'axios',
  'lucide-react',
] as const

const adaptSteps = [
  'Set VITE_APP_NAME and VITE_API_BASE_URL in .env.local',
  'Copy src/styles/theme.example.css → theme.css and define your colors',
  'Edit src/config/navigation.ts for your routes',
  'Add API modules under src/api/ and hooks under src/hooks/',
] as const

export function SetupPage() {
  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">Setup</h1>
        <p className="page__description">Adapt this template to any project.</p>
      </header>

      <div className="page-grid page-grid--2">
        <Card title="Dependencies included" description="No styling library — add your own.">
          <ul className="list list--plain">
            {dependencies.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>

        <Card title="Per-project checklist">
          <ol className="list">
            {adaptSteps.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}
