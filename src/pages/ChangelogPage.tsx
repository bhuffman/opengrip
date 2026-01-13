import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Card } from '@/components/ui/card'
import changelog from '../../CHANGELOG.md?raw'

export function ChangelogPage() {
  return (
    <div className="py-10">
      <div className="mx-auto w-full max-w-4xl px-4 md:px-6">
        <Card className="prose prose-neutral max-w-none dark:prose-invert">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{changelog}</ReactMarkdown>
        </Card>
      </div>
    </div>
  )
}
