import { siteConfig } from '@/site.config';

/** The site mark: a pocket on a rounded tile. Original artwork. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect width="64" height="64" fill="#000" />
      <path d="M10 48V16h8l14 20 14-20h8v32h-8V30L32 50 18 30v18z" fill="#fff" />
      <rect x="50" y="50" width="6" height="6" fill="#e91d2a" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark className="size-6" />
      {/* Below 320 px (a phone at a large page zoom) the header has room for the mark alone. */}
      <span className="catalog-wordmark text-[15px] font-semibold tracking-tight text-ink max-[20rem]:hidden">
        {siteConfig.name}
      </span>
    </span>
  );
}
