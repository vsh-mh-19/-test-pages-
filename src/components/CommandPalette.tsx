import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Cpu, FileCode2, Search, ShieldAlert, Terminal, X } from 'lucide-react'
import { GLOSSARY_ENTRIES } from '../data/repoKnowledge'

export type RouteId = 'home' | 'playground' | 'architecture' | 'benchmarks' | 'docs' | 'glossary'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onNavigate: (route: RouteId, sectionHint?: string) => void
}

interface SearchItem {
  id: string
  title: string
  subtitle: string
  category: string
  route: RouteId
  icon: 'route' | 'glossary' | 'security' | 'bench' | 'code'
}

export function CommandPalette({ open, onClose, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  const allItems = useMemo<SearchItem[]>(() => {
    const navItems: SearchItem[] = [
      {
        id: 'nav-home',
        title: 'Overview & Product Narrative',
        subtitle: 'Hero, capabilities, persona insights, and quickstart',
        category: 'Page',
        route: 'home',
        icon: 'route',
      },
      {
        id: 'nav-playground',
        title: 'Interactive Argus Sandbox & Topology Graph',
        subtitle: 'Live Secret/PII/Entropy scanner, Ring Buffer burst, OpenAPI 3.1 contract synthesis',
        category: 'Interactive',
        route: 'playground',
        icon: 'security',
      },
      {
        id: 'nav-architecture',
        title: 'In-Process Architecture & Bytecode Seams',
        subtitle: 'ADR 0001, Java 21 ByteBuddy DispatcherServlet, Python ASGI 3.0 & 14-field Wire Schema',
        category: 'Architecture',
        route: 'architecture',
        icon: 'code',
      },
      {
        id: 'nav-benchmarks',
        title: 'Measured Benchmarks & V1 Freeze Report',
        subtitle: '< 0.3 ms ASGI p99 latency, 229k ops/s buffer, 10-min 80,477 req sustained validation',
        category: 'Performance',
        route: 'benchmarks',
        icon: 'bench',
      },
      {
        id: 'nav-docs',
        title: 'Quickstart Docs, Team & 12-Month Roadmap',
        subtitle: 'Maven -javaagent, FastAPI middleware, Himanshu / Vansh / Koustav, PIEDC & SSIP 2.0',
        category: 'Docs',
        route: 'docs',
        icon: 'code',
      },
    ]

    const glossaryItems: SearchItem[] = GLOSSARY_ENTRIES.map((g) => ({
      id: `gloss-${g.term}`,
      title: g.term,
      subtitle: g.definition,
      category: `Glossary · ${g.category}`,
      route: 'glossary',
      icon: 'glossary',
    }))

    return [...navItems, ...glossaryItems]
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allItems.slice(0, 10)
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    )
  }, [allItems, query])

  if (!open) return null

  const renderIcon = (kind: SearchItem['icon']) => {
    switch (kind) {
      case 'security':
        return <ShieldAlert className="h-4 w-4 text-[var(--ds-accent-red)]" />
      case 'bench':
        return <Cpu className="h-4 w-4 text-[var(--ds-accent-emerald)]" />
      case 'code':
        return <FileCode2 className="h-4 w-4 text-[var(--ds-accent-cyan)]" />
      case 'glossary':
        return <BookOpen className="h-4 w-4 text-[var(--ds-accent-purple)]" />
      default:
        return <Terminal className="h-4 w-4 text-[var(--ds-brand-bright)]" />
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search Argus documentation and sandbox"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--ds-border-bold)] bg-[var(--ds-surface-overlay)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--ds-border)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--ds-text-muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Argus specs, glossary terms (Shadow Endpoint, Route Template), or sandbox..."
            className="w-full bg-transparent text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-muted)] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--ds-text-muted)] hover:bg-[var(--ds-surface-hover)] hover:text-[var(--ds-text)]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[var(--ds-text-muted)]">
              No matching documentation, benchmark, or glossary term for "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.route, item.title)
                    onClose()
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition hover:bg-[var(--ds-surface-hover)]"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 shrink-0 rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface)] p-1.5">
                      {renderIcon(item.icon)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[var(--ds-text)]">
                          {item.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-[var(--ds-surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ds-text-subtle)]">
                          {item.category}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--ds-text-subtle)]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ds-text-muted)]" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ds-border)] bg-[var(--ds-surface)] px-4 py-2 text-[11px] text-[var(--ds-text-muted)]">
          <span>Client-side instant index · Zero network requests</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  )
}
