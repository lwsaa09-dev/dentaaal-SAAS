"use client";

import { useEffect, type ReactNode } from "react";
import { cn, initials } from "@/lib/utils";

/* --------------------------------- icons --------------------------------- */

const ICON_PATHS: Record<string, ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    </>
  ),
  box: (
    <>
      <path d="M21 8 12 3 3 8l9 5 9-5Z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-7" />
      <path d="M22 20H2" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
      <path d="M19 17l.9 2.1L22 20l-2.1.9L19 23l-.9-2.1L16 20l2.1-.9L19 17Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  chat: (
    <>
      <path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.2A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.4 4.3" />
      <path d="M6.5 7.7A16.6 16.6 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 3.4-.6" />
    </>
  ),
  check: (
    <>
      <path d="m5 13 4 4L19 7" />
    </>
  ),
  warning: (
    <>
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4" />
      <path d="M12 17.5h.01" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M6 6l1 14h10l1-14" />
    </>
  ),
  logout: (
    <>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <path d="M10 17l-5-5 5-5" />
      <path d="M5 12h11" />
    </>
  ),
  tooth: (
    <>
      <path d="M12 4c-2.2-1.4-5.4-1.7-7 .6C3.4 7.2 4 10.5 4.6 13c.5 2.3.7 6 2.6 6 1.7 0 1.7-3.4 2.5-4.7.5-.8 1.3-.8 1.8 0 .8 1.3.8 4.7 2.5 4.7 1.9 0 2.1-3.7 2.6-6 .6-2.5 1.2-5.8-.4-8.4C18.8 2.3 15.6 2.6 12 4Z" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="3" />
      <path d="M3 10h18" />
      <path d="M16 15h2" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </>
  ),
  arrowDown: (
    <>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20h4L20 8l-4-4L4 16v4Z" />
      <path d="m14 6 4 4" />
    </>
  ),
};

export function Icon({
  name,
  className,
  strokeWidth = 1.7,
}: {
  name: keyof typeof ICON_PATHS | string;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-5 w-5", className)}
      aria-hidden="true"
    >
      {ICON_PATHS[name] ?? ICON_PATHS.grid}
    </svg>
  );
}

/* --------------------------------- cards --------------------------------- */

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-line/70 bg-white p-5 card-shadow sm:p-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  children,
  right,
}: {
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold tracking-tight text-ink">{children}</h2>
      {right}
    </div>
  );
}

/* -------------------------------- buttons -------------------------------- */

type BtnVariant = "dark" | "mint" | "ghost" | "outline" | "soft" | "danger";

export function Btn({
  children,
  onClick,
  variant = "dark",
  className,
  type = "button",
  disabled,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: BtnVariant;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  title?: string;
}) {
  const styles: Record<BtnVariant, string> = {
    dark: "bg-ink text-white hover:bg-ink/90",
    mint: "bg-mint-strong text-white hover:bg-mint-deep",
    ghost: "bg-transparent text-ink-soft hover:bg-porcelain",
    outline: "border border-line bg-white text-ink hover:bg-porcelain",
    soft: "bg-porcelain text-ink hover:bg-sand-deep/60",
    danger: "bg-coral text-white hover:bg-coral-deep",
  };
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45",
        styles[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "mint" | "coral" | "amber" | "ink" | "neutral" | "blue";
  className?: string;
}) {
  const tones: Record<string, string> = {
    mint: "bg-mint-tint text-mint-deep",
    coral: "bg-coral-tint text-coral-deep",
    amber: "bg-amber-tint text-amber-deep",
    ink: "bg-ink text-white",
    neutral: "bg-porcelain text-ink-mute",
    blue: "bg-[#E7EEFB] text-[#31569E]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* -------------------------------- inputs --------------------------------- */

const fieldBase =
  "w-full rounded-2xl border border-line bg-porcelain px-4 py-3 text-sm text-ink outline-none transition focus:border-mint-strong focus:bg-white focus:ring-2 focus:ring-mint/25 placeholder:text-ink-mute/70";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return <input {...rest} className={cn(fieldBase, className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea {...rest} className={cn(fieldBase, "min-h-[90px] resize-y", className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, children, ...rest } = props;
  return (
    <select {...rest} className={cn(fieldBase, "cursor-pointer", className)}>
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
        {label}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-ink-mute">{hint}</span> : null}
    </label>
  );
}

/* --------------------------------- modal --------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  const widths = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl" };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/35 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className={cn(
          "animate-pop my-auto w-full rounded-3xl border border-line bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)]",
          widths[size],
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-soft p-5 sm:p-6">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight text-ink">{title}</h3>
            {subtitle ? <p className="mt-1 text-sm text-ink-mute">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-porcelain text-ink-soft transition hover:bg-sand-deep"
            aria-label="close"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5 sm:p-6">{children}</div>
        {footer ? (
          <div className="border-t border-line-soft bg-cream/60 p-5 sm:px-6">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------- avatar -------------------------------- */

export function Avatar({
  name,
  photo,
  size = "md",
  className,
}: {
  name: string;
  photo?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "h-9 w-9 text-[11px]",
    md: "h-11 w-11 text-xs",
    lg: "h-[68px] w-[68px] text-lg",
  };
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-mint-tint font-extrabold uppercase text-mint-deep",
        sizes[size],
        className,
      )}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={name} className="h-full w-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/* -------------------------------- progress ------------------------------- */

export function Progress({
  value,
  tone = "mint",
  className,
}: {
  value: number;
  tone?: "mint" | "coral";
  className?: string;
}) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-sand-deep/70", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500",
          tone === "mint" ? "bg-mint-strong" : "bg-coral",
        )}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

/* --------------------------------- charts -------------------------------- */

export function Bars({
  data,
  height = 200,
  legend,
}: {
  data: { label: string; a: number; b?: number }[];
  height?: number;
  legend?: { a: string; b?: string };
}) {
  const max = Math.max(
    1,
    ...data.map((item) => Math.max(Math.abs(item.a), Math.abs(item.b ?? 0))),
  );
  const hasB = data.some((item) => item.b !== undefined);

  return (
    <div>
      {legend ? (
        <div className="mb-3 flex items-center gap-4 text-[11px] font-semibold text-ink-mute">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-mint-strong" />
            {legend.a}
          </span>
          {legend.b ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-ink" />
              {legend.b}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="flex items-end gap-2" style={{ height }}>
        {data.map((item, index) => {
          const aHeight = item.a > 0 ? Math.max(6, (item.a / max) * (height - 26)) : 4;
          const bHeight =
            item.b !== undefined && item.b > 0 ? Math.max(6, (item.b / max) * (height - 26)) : 4;
          return (
            <div key={`${item.label}-${index}`} className="flex flex-1 flex-col justify-end gap-1">
              <div className="flex h-full items-end justify-center gap-1">
                <div
                  title={`${item.label} · ${legend?.a ?? ""} ${item.a}`}
                  className="w-1/3 max-w-[14px] rounded-full bg-mint-strong transition-all duration-500"
                  style={{ height: aHeight }}
                />
                {hasB ? (
                  <div
                    title={`${item.label} · ${legend?.b ?? ""} ${item.b ?? 0}`}
                    className="w-1/3 max-w-[14px] rounded-full bg-ink transition-all duration-500"
                    style={{ height: bHeight }}
                  />
                ) : null}
              </div>
              <span className="truncate text-center text-[10px] font-semibold text-ink-mute">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const DONUT_COLORS = [
  "#2DD4BF",
  "#1E1E1E",
  "#F0B25C",
  "#EE8A6E",
  "#A78BEA",
  "#7FA6E0",
  "#4FBDB2",
  "#D8D1C6",
];

export function Donut({
  data,
  size = 168,
}: {
  data: { label: string; value: number }[];
  size?: number;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const segments = data.reduce<
    { label: string; value: number; dash: number; offset: number }[]
  >((accumulator, item) => {
    const dash = (item.value / total) * circumference;
    const previous = accumulator[accumulator.length - 1];
    accumulator.push({
      label: item.label,
      value: item.value,
      dash,
      offset: previous ? previous.offset + previous.dash : 0,
    });
    return accumulator;
  }, []);

  if (total === 0) {
    return (
      <div className="grid place-items-center" style={{ height: size }}>
        <div
          className="grid place-items-center rounded-full border-[14px] border-porcelain text-[11px] font-semibold text-ink-mute"
          style={{ width: size, height: size }}
        >
          —
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg width={size} height={size} viewBox="0 0 140 140" className="-rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#F1ECE4" strokeWidth="16" />
        {segments.map((segment, index) => (
          <circle
            key={segment.label}
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={DONUT_COLORS[index % DONUT_COLORS.length]}
            strokeWidth="16"
            strokeLinecap="butt"
            strokeDasharray={`${segment.dash} ${circumference - segment.dash}`}
            strokeDashoffset={-segment.offset}
          />
        ))}
      </svg>
      <ul className="space-y-1.5 text-xs">
        {data.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: DONUT_COLORS[index % DONUT_COLORS.length] }}
            />
            <span className="font-semibold text-ink-soft">{item.label}</span>
            <span className="text-ink-mute">
              {item.value} · {Math.round((item.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------- feedback -------------------------------- */

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className,
      )}
    />
  );
}

export function EmptyState({
  title,
  subtitle,
  action,
  icon = "tooth",
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-line bg-cream/70 px-6 py-12 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-mint-deep card-shadow">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {subtitle ? <p className="max-w-md text-sm text-ink-mute">{subtitle}</p> : null}
      {action}
    </div>
  );
}
