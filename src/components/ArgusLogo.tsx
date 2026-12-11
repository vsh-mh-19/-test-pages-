export function ArgusLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="var(--ds-brand)" fillOpacity="0.14" />
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="11"
        stroke="var(--ds-brand-bright)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <path
        d="M9 24C13.2 16 18.4 12.2 24 12.2C29.6 12.2 34.8 16 39 24C34.8 32 29.6 35.8 24 35.8C18.4 35.8 13.2 32 9 24Z"
        stroke="var(--ds-accent-cyan)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <polygon
        points="24,16.5 31,24 24,31.5 17,24"
        fill="var(--ds-brand)"
        stroke="var(--ds-accent-cyan)"
        strokeWidth="1.5"
      />
      <circle cx="24" cy="24" r="3" fill="var(--ds-accent-emerald)" />
    </svg>
  )
}
