import { SettingsIcon } from "./icons";

interface SiteHeaderProps {
  onOpenSettings: () => void;
}

export function SiteHeader({ onOpenSettings }: SiteHeaderProps) {
  return (
    <header>
      <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-end justify-center overflow-hidden rounded-[8px] bg-cobalt pb-[5px]"
          >
            <span className="h-3 w-3 rounded-full bg-marigold" />
          </span>
          <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
            Dailo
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
