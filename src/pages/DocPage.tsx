import { Link, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { getDocBySlug } from '@/lib/docs'
import { buildMeta, siteConfig } from '@/lib/site'
import { formatDateIso } from '@/lib/format'

export function DocPage() {
  const params = useParams()
  const slug = params['*']
  const doc = slug ? getDocBySlug(slug) : null

  if (!slug) {
    return null
  }

  if (doc === null) {
    return (
      <Card>
        <p className="text-sm text-muted">Doc not found.</p>
      </Card>
    )
  }

  const sourceUrl = `${siteConfig.repoUrl}/blob/${buildMeta.commit}/${doc.path}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge>{doc.section}</Badge>
        <div className="text-xs uppercase tracking-[0.3em] text-muted">{doc.slug}</div>
      </div>
      <div className="prose prose-neutral max-w-none dark:prose-invert">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeSlug, [rehypeAutolinkHeadings, { behavior: 'append' }], rehypeKatex, rehypeHighlight]}
          components={{
            a: ({ href, children, ...props }) => {
              const isExternal = href?.startsWith('http') || href?.startsWith('mailto:')
              if (href?.startsWith('#')) {
                return (
                  <a href={href} {...props}>
                    {children}
                  </a>
                )
              }
              if (!isExternal && href) {
                return (
                  <Link to={href} {...props}>
                    {children}
                  </Link>
                )
              }
              return (
                <a href={href} target="_blank" rel="noreferrer" {...props}>
                  {children}
                </a>
              )
            },
            img: ({ src, alt }) => (
              <figure className="my-6">
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <img src={src ?? ''} alt={alt ?? ''} className="rounded-lg border border-border/60" />
                {alt ? <figcaption className="mt-2 text-sm text-muted">{alt}</figcaption> : null}
              </figure>
            ),
            blockquote: ({ children }) => (
              <blockquote className="border-l-4 border-accent bg-panel/60 px-4 py-2 text-foreground">
                {children}
              </blockquote>
            ),
          }}
        >
          {doc.content}
        </ReactMarkdown>
      </div>
      <Card className="space-y-2 text-xs text-muted">
        <div className="flex flex-wrap items-center gap-2">
          <span>Source:</span>
          <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-foreground underline">
            View source on GitHub
          </a>
        </div>
        <div>Path: {doc.path}</div>
        <div>Commit: {buildMeta.commit} • {formatDateIso(buildMeta.commitDate)}</div>
        <div>License: {siteConfig.docsLicense}</div>
      </Card>
    </div>
  )
}
