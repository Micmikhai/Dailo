import { SettingsIcon } from "./icons";

interface SiteHeaderProps {
  onOpenSettings: () => void;
}

export function SiteHeader({ onOpenSettings }: SiteHeaderProps) {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-5 w-5 items-center justify-center border border-ink/30"
          >
            <span className="h-[7px] w-[7px] bg-sage" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
            Daily ledger
          </span>
        </div>

        <button
          type="button"
          className="btn btn-quiet -mr-2 gap-2 text-[13px]"
          onClick={onOpenSettings}
          aria-haspopup="dialog"
        >
          <SettingsIcon className="h-4 w-4" />
          Settings
        </button>
      </div>
    </header>
  );
}
