interface SiteHeaderProps {
  onOpenSettings: () => void;
}

export function SiteHeader({ onOpenSettings }: SiteHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <svg
          width="26"
          height="26"
          viewBox="0 0 32 32"
          aria-hidden="true"
          focusable="false"
          className="shrink-0"
        >
          <rect width="32" height="32" rx="9" fill="#1e4ea5" />
          <circle cx="16" cy="17" r="7" fill="#f5b83d" />
        </svg>
        <b className="text-[22px] leading-none font-bold text-ink">Dailo</b>
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        onClick={onOpenSettings}
        aria-haspopup="dialog"
      >
        Settings
      </button>
    </header>
  );
}
