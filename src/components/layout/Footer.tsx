import { Container } from '@/components/layout/Container'
import { buildMeta, siteConfig } from '@/lib/site'
import { formatDateIso, formatDateTimeIso } from '@/lib/format'

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-panel/60">
      <Container className="flex flex-col gap-4 py-8 text-xs text-muted md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <span>Docs: {siteConfig.docsLicense} • Code: {siteConfig.codeLicense}</span>
          <span>
            Version {buildMeta.commit} • {formatDateIso(buildMeta.commitDate)} • Built {formatDateTimeIso(buildMeta.buildTime)}
          </span>
        </div>
        <div className="flex flex-col gap-1 text-muted/80">
          <span>OpenGrip is community-governed in Git.</span>
          <span>No accounts. No tracking. Transparent change history.</span>
        </div>
      </Container>
    </footer>
  )
}
