import { Lock, Monitor, Moon, Search, Sparkles, Sun } from 'lucide-react'
import { ArgusLogo } from './ArgusLogo'
import type { RouteId } from './CommandPalette'

export type ThemePreference = 'dark' | 'light' | 'system'

interface NavbarProps {
  activeRoute: RouteId
  onNavigate: (route: RouteId) => void
  onOpenSearch: () => void
  themePref: ThemePreference
  onCycleTheme: () => void
}

const NAV_LINKS: { id: RouteId; label: string }[] = [
  { id: 'home', label: 'Platform' },
  { id: 'playground', label: 'Sandbox' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'benchmarks', label: 'Benchmarks' },
  { id: 'docs', label: 'Docs' },
  { id: 'glossary', label: 'Glossary' },
]

export function Navbar({
  activeRoute,
  onNavigate,
  onOpenSearch,
  themePref,
  onCycleTheme,
}: NavbarProps) {
  const themeIcon =
    themePref === 'dark' ? (
      <Moon className="h-3.5 w-3.5" />
    ) : themePref === 'light' ? (
      <Sun className="h-3.5 w-3.5" />
    ) : (
      <Monitor className="h-3.5 w-3.5" />
    )

  return (
    <header className="sticky top-0 z-40">
      {/* Webflow-inspired electric cobalt top announcement banner */}
      <div className="bg-[#1868DB] px-4 py-2 text-center text-xs font-medium text-white">
        <button
          onClick={() => onNavigate('benchmarks')}
          className="inline-flex flex-wrap items-center justify-center gap-2 hover:underline"
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="h-3 w-3" /> V1 Freeze
          </span>
          <span>
            Python ASGI 3.0 Sensor & Java 21 ByteBuddy Agent — 80,477 sustained requests with zero
            request-thread blocking ↗
          </span>
        </button>
      </div>

      {/* Atlassian + Webflow sticky hairline header */}
      <div className="border-b border-[var(--ds-border)] bg-[var(--ds-surface)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-6">
            <button
              onClick={() => onNavigate('home')}
              className="group flex shrink-0 items-center gap-2.5 text-left"
            >
              <ArgusLogo className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-105" />
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span className="font-display text-base font-extrabold tracking-tight text-[var(--ds-text)]">
                  Argus
                </span>
                <span className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500 xl:inline-flex">
                  <Lock className="h-2.5 w-2.5 shrink-0" /> Local-First
                </span>
              </div>
            </button>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
              {NAV_LINKS.map((item) => {
                const active = activeRoute === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                      active
                        ? 'bg-[var(--ds-brand)]/15 text-[var(--ds-brand-bright)]'
                        : 'text-[var(--ds-text-subtle)] hover:bg-[var(--ds-surface-hover)] hover:text-[var(--ds-text)]'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={onOpenSearch}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface-raised)] px-2.5 py-1.5 text-xs font-medium text-[var(--ds-text-subtle)] transition hover:border-[var(--ds-border-bold)] hover:text-[var(--ds-text)]"
              title="Search documentation & glossary (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden whitespace-nowrap rounded border border-[var(--ds-border)] bg-[var(--ds-surface)] px-1.5 py-0.5 font-mono text-[10px] md:inline">
                Ctrl K
              </kbd>
            </button>

            <button
              onClick={onCycleTheme}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface-raised)] px-2.5 py-1.5 text-xs font-medium text-[var(--ds-text-subtle)] transition hover:border-[var(--ds-border-bold)] hover:text-[var(--ds-text)]"
              title={`Theme: ${themePref} (click to cycle Dark / Light / System)`}
            >
              {themeIcon}
              <span className="hidden capitalize sm:inline">{themePref}</span>
            </button>

            <a
              href="https://github.com/HimanshuJha-2005/argus"
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 whitespace-nowrap rounded-lg border border-[var(--ds-border)] px-3 py-1.5 text-xs font-semibold text-[var(--ds-text)] transition hover:bg-[var(--ds-surface-hover)] md:inline-flex"
            >
              GitHub
            </a>

            <button
              onClick={() => onNavigate('playground')}
              className="shrink-0 whitespace-nowrap rounded-lg bg-[#1868DB] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1558BC]"
            >
              Open Sandbox
            </button>
          </div>
        </div>

        {/* Mobile horizontal nav */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-[var(--ds-border)] px-4 py-2 lg:hidden">
          {NAV_LINKS.map((item) => {
            const active = activeRoute === item.id
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--ds-brand)]/15 text-[var(--ds-brand-bright)]'
                    : 'text-[var(--ds-text-subtle)] hover:bg-[var(--ds-surface-hover)]'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>
    </header>
  )
}
