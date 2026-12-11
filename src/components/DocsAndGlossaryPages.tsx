import { useMemo, useState } from 'react'
import {
  BookOpen,
  Check,
  Copy,
  GitBranch,
  Rocket,
  Search,
  Terminal,
  Users,
} from 'lucide-react'
import {
  GLOSSARY_ENTRIES,
  JAVA_QUICKSTART_SNIPPET,
  PYTHON_QUICKSTART_SNIPPET,
  ROADMAP_QUARTERS,
  TEAM_MEMBERS,
} from '../data/repoKnowledge'

function CopyCodeBlock({ title, code }: { title: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <div className="ds-card overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-[var(--ds-border)] px-4 py-2.5">
        <span className="font-mono text-xs font-semibold text-[var(--ds-text)]">{title}</span>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ds-border)] px-2.5 py-1 text-xs font-medium text-[var(--ds-text-subtle)] hover:bg-[var(--ds-surface-hover)] hover:text-[var(--ds-text)]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto bg-[var(--ds-code-bg)] p-4 font-mono text-xs leading-relaxed text-sky-300">
        {code}
      </pre>
    </div>
  )
}

export function DocsPage() {
  const [section, setSection] = useState<'quickstart' | 'team' | 'roadmap' | 'ghpages'>('quickstart')

  const navItems: { id: typeof section; label: string; icon: typeof Terminal }[] = [
    { id: 'quickstart', label: 'Quickstart (Java & Python)', icon: Terminal },
    { id: 'team', label: 'Founding Team & Ownership', icon: Users },
    { id: 'roadmap', label: '12-Month Roadmap & Grants', icon: Rocket },
    { id: 'ghpages', label: 'GitHub Pages Architecture', icon: GitBranch },
  ]

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Atlassian Design inspired sticky left sidebar */}
        <aside className="lg:col-span-3">
          <div className="ds-card sticky top-28 rounded-2xl p-4">
            <div className="mb-3 px-2 text-xs font-bold uppercase tracking-wider text-[var(--ds-text-muted)]">
              Argus Documentation
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = section === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => setSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'bg-[#1868DB]/15 text-[var(--ds-brand-bright)]'
                        : 'text-[var(--ds-text-subtle)] hover:bg-[var(--ds-surface-hover)] hover:text-[var(--ds-text)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                )
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 space-y-8 lg:col-span-9">
          {section === 'quickstart' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[var(--ds-text)]">
                  Quickstart Guides
                </h1>
                <p className="mt-2 text-sm text-[var(--ds-text-subtle)]">
                  Attach Argus inside Java 21 Spring Boot 3 or Python 3.11+ FastAPI applications in
                  under 5 minutes with zero cloud dependencies.
                </p>
              </div>
              <CopyCodeBlock title="Java 21 + Spring Boot 3 (-javaagent)" code={JAVA_QUICKSTART_SNIPPET} />
              <CopyCodeBlock title="Python 3.11+ FastAPI / ASGI 3.0" code={PYTHON_QUICKSTART_SNIPPET} />
            </div>
          )}

          {section === 'team' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[var(--ds-text)]">
                  Founding Team &amp; Module Ownership
                </h1>
                <p className="mt-2 text-sm text-[var(--ds-text-subtle)]">
                  Clear domain boundaries from AGENTS.md and MASTERPLAN.md: zero pass-through
                  boilerplate, deep modules only.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {TEAM_MEMBERS.map((member) => (
                  <div key={member.name} className="ds-card rounded-2xl p-5">
                    <div className="font-mono text-xs font-bold text-[var(--ds-brand-bright)]">
                      {member.handle}
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-[var(--ds-text)]">
                      {member.name}
                    </h2>
                    <div className="text-xs font-medium text-[var(--ds-text-subtle)]">
                      {member.role}
                    </div>
                    <ul className="mt-4 space-y-1.5 border-t border-[var(--ds-border)] pt-3 text-xs text-[var(--ds-text-subtle)]">
                      {member.ownership.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                    <div className="mt-4 rounded-xl bg-[var(--ds-surface)] p-3 text-[11px] leading-relaxed text-[var(--ds-text-muted)]">
                      {member.deliverable}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'roadmap' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[var(--ds-text)]">
                  12-Month Execution &amp; Funding Ladder
                </h1>
                <p className="mt-2 text-sm text-[var(--ds-text-subtle)]">
                  From Parul University PIEDC &amp; Gujarat SSIP 2.0 equity-free grants (₹2.5L–₹5L)
                  and i-Hub Gujarat to Apache-2.0 launch and Y Combinator.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {ROADMAP_QUARTERS.map((q) => (
                  <div key={q.quarter} className="ds-card rounded-2xl p-5">
                    <span className="rounded-full bg-[#1868DB]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--ds-brand-bright)]">
                      {q.quarter}
                    </span>
                    <h3 className="mt-2.5 font-display text-lg font-bold text-[var(--ds-text)]">
                      {q.title}
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs text-[var(--ds-text-subtle)]">
                      {q.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ds-accent-emerald)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'ghpages' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-[var(--ds-text)]">
                  Strict GitHub Pages Static Compliance
                </h1>
                <p className="mt-2 text-sm text-[var(--ds-text-subtle)]">
                  This entire website is engineered to run strictly on GitHub Pages with zero
                  server components, zero mixed-content localhost polling, and full subpath support.
                </p>
              </div>

              <div className="ds-card space-y-3 rounded-2xl p-6 text-sm text-[var(--ds-text-subtle)]">
                <div>
                  <strong className="text-[var(--ds-text)]">1. Relative Vite Base Path (`base: './'`):</strong>{' '}
                  Works equally on <code className="font-mono">username.github.io/argus/</code> and custom apex domains.
                </div>
                <div>
                  <strong className="text-[var(--ds-text)]">2. Hash Navigation + 404 Fallback:</strong>{' '}
                  Uses hash routes (<code className="font-mono">#/playground</code>) plus{' '}
                  <code className="font-mono">public/404.html</code> and{' '}
                  <code className="font-mono">public/.nojekyll</code> so refreshes never fail.
                </div>
                <div>
                  <strong className="text-[var(--ds-text)]">3. Automated GitHub Actions Workflow:</strong>{' '}
                  Includes <code className="font-mono">.github/workflows/deploy.yml</code> to build{' '}
                  <code className="font-mono">dist/</code> and deploy via{' '}
                  <code className="font-mono">actions/deploy-pages@v4</code> on every push to{' '}
                  <code className="font-mono">main</code>.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function GlossaryPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('ALL')

  const categories = ['ALL', 'Topology & Routing', 'Contracts & Drift', 'Security & Privacy', 'System Components']

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (category !== 'ALL' && entry.category !== category) return false
      if (!q) return true
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.avoid.toLowerCase().includes(q)
      )
    })
  }, [query, category])

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-400">
            <BookOpen className="h-3.5 w-3.5" /> GLOSSARY.md · Ubiquitous Domain Language
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[var(--ds-text)] sm:text-4xl">
            Canonical Argus Terminology
          </h1>
          <p className="mt-1 text-sm text-[var(--ds-text-subtle)]">
            Every contributor and AI coding assistant adheres strictly to these terms across Java,
            Python, and UI modules.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ds-text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter terms..."
            className="w-full rounded-xl border border-[var(--ds-border-bold)] bg-[var(--ds-surface-raised)] py-2 pl-9 pr-3 text-xs text-[var(--ds-text)] focus:border-[#1868DB] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? 'bg-[#1868DB] text-white'
                : 'border border-[var(--ds-border)] bg-[var(--ds-surface-raised)] text-[var(--ds-text-subtle)] hover:text-[var(--ds-text)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((entry) => (
          <div key={entry.term} className="ds-card rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--ds-text)]">{entry.term}</h2>
              <span className="rounded-full bg-[var(--ds-surface)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ds-text-muted)]">
                {entry.category}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ds-text-subtle)]">
              {entry.definition}
            </p>
            <div className="mt-3 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-1.5 text-xs text-red-400">
              <strong>Avoid:</strong> {entry.avoid}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
