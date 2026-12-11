import { useCallback, useEffect, useState } from 'react'
import { ArchitecturePage } from './components/ArchitecturePage'
import { ArgusLogo } from './components/ArgusLogo'
import { BenchmarksPage } from './components/BenchmarksPage'
import { CommandPalette, type RouteId } from './components/CommandPalette'
import { DocsPage, GlossaryPage } from './components/DocsAndGlossaryPages'
import { LandingPage } from './components/LandingPage'
import { Navbar, type ThemePreference } from './components/Navbar'
import { PlaygroundPage } from './components/PlaygroundPage'

const VALID_ROUTES: RouteId[] = [
  'home',
  'playground',
  'architecture',
  'benchmarks',
  'docs',
  'glossary',
]

function parseRouteFromHash(): RouteId {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase()
  if (!raw) return 'home'
  return VALID_ROUTES.includes(raw as RouteId) ? (raw as RouteId) : 'home'
}

export function App() {
  const [route, setRoute] = useState<RouteId>(() => parseRouteFromHash())
  const [searchOpen, setSearchOpen] = useState(false)
  const [injectedPayload, setInjectedPayload] = useState<string | null>(null)
  const [themePref, setThemePref] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem('argus-theme')
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    } catch {
      // ignore storage failure
    }
    return 'dark'
  })

  const applyResolvedTheme = useCallback((pref: ThemePreference) => {
    const resolved =
      pref === 'system'
        ? window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : pref
    document.documentElement.setAttribute('data-theme', resolved)
    document.documentElement.classList.toggle('dark', resolved === 'dark')
  }, [])

  useEffect(() => {
    applyResolvedTheme(themePref)
    try {
      localStorage.setItem('argus-theme', themePref)
    } catch {
      // ignore storage failure
    }
    if (themePref !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const listener = () => applyResolvedTheme('system')
    mq.addEventListener('change', listener)
    return () => mq.removeEventListener('change', listener)
  }, [themePref, applyResolvedTheme])

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash())
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const navigate = useCallback((target: RouteId) => {
    const nextHash = target === 'home' ? '#/' : `#/${target}`
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    }
    setRoute(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const cycleTheme = useCallback(() => {
    setThemePref((prev) => (prev === 'dark' ? 'light' : prev === 'light' ? 'system' : 'dark'))
  }, [])

  const handleTestPayloadInSandbox = useCallback(
    (payload: string) => {
      setInjectedPayload(payload)
      navigate('playground')
    },
    [navigate],
  )

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ds-surface)] text-[var(--ds-text)]">
      <Navbar
        activeRoute={route}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        themePref={themePref}
        onCycleTheme={cycleTheme}
      />

      <main className="flex-1">
        {route === 'home' && (
          <LandingPage
            onNavigate={navigate}
            onTestPayloadInSandbox={handleTestPayloadInSandbox}
          />
        )}
        {route === 'playground' && (
          <PlaygroundPage
            injectedPayload={injectedPayload}
            onConsumeInjectedPayload={() => setInjectedPayload(null)}
          />
        )}
        {route === 'architecture' && <ArchitecturePage onNavigate={navigate} />}
        {route === 'benchmarks' && <BenchmarksPage />}
        {route === 'docs' && <DocsPage />}
        {route === 'glossary' && <GlossaryPage />}
      </main>

      <footer className="border-t border-[var(--ds-border)] bg-[var(--ds-surface-raised)]/60 py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-3">
            <ArgusLogo className="h-7 w-7" />
            <div>
              <div className="text-sm font-bold text-[var(--ds-text)]">
                Argus · In-Process Runtime Sentinel
              </div>
              <div className="text-xs text-[var(--ds-text-muted)]">
                Built strictly for static GitHub Pages · Apache-2.0 · Himanshu Jha, Vansh &amp;
                Koustav
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-medium text-[var(--ds-text-subtle)]">
            <button onClick={() => navigate('home')} className="hover:text-[var(--ds-text)]">
              Platform
            </button>
            <button onClick={() => navigate('playground')} className="hover:text-[var(--ds-text)]">
              Sandbox
            </button>
            <button onClick={() => navigate('architecture')} className="hover:text-[var(--ds-text)]">
              Architecture
            </button>
            <button onClick={() => navigate('benchmarks')} className="hover:text-[var(--ds-text)]">
              Benchmarks
            </button>
            <button onClick={() => navigate('docs')} className="hover:text-[var(--ds-text)]">
              Docs
            </button>
            <button onClick={() => navigate('glossary')} className="hover:text-[var(--ds-text)]">
              Glossary
            </button>
            <a
              href="https://github.com/HimanshuJha-2005/argus"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--ds-text)]"
            >
              Source Repo ↗
            </a>
          </div>
        </div>
      </footer>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={(r) => navigate(r)}
      />
    </div>
  )
}

export default App
