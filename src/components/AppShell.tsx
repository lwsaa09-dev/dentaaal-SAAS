"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiGet, setPendingPatientSearch } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { PatientSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, Icon, Spinner } from "@/components/ui";

const AUTH_KEY = "denta3d.auth";
const DOCTOR_USER = "docteur";
const DOCTOR_PASSWORD = "admin1234";

/* ------------------------------------------------------------------ login */

function LangToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-line bg-porcelain p-1",
        compact ? "text-[11px]" : "text-xs",
      )}
    >
      {(["fr", "ar"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          className={cn(
            "rounded-full px-3 py-1.5 font-bold transition",
            lang === code ? "bg-ink text-white" : "text-ink-mute hover:text-ink",
          )}
        >
          {code === "fr" ? "FR" : "عربي"}
        </button>
      ))}
    </div>
  );
}

function LoginScreen({ onAuthenticated }: { onAuthenticated: () => void }) {
  const { t, dir } = useLang();
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = () => {
    setBusy(true);
    setError(null);
    const okUser = user.trim().toLowerCase() === DOCTOR_USER;
    const okPassword = password === DOCTOR_PASSWORD;
    if (!okUser || !okPassword) {
      setError(t("login.error"));
      setBusy(false);
      return;
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem(AUTH_KEY, "true");
    }
    setBusy(false);
    onAuthenticated();
  };

  return (
    <div
      dir={dir}
      className="relative grid min-h-screen place-items-center overflow-hidden bg-sand px-4 py-10"
    >
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-mint/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-coral/10 blur-3xl" />

      <div className="animate-fade-up relative w-full max-w-md rounded-3xl border border-line/80 bg-white p-7 card-shadow sm:p-9">
        <div className="absolute end-6 top-6">
          <LangToggle compact />
        </div>

        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-mint to-mint-strong text-white shadow-[0_10px_24px_-12px_rgba(45,212,191,0.9)]">
            <Icon name="tooth" className="h-6 w-6" strokeWidth={1.6} />
          </span>
          <div>
            <p className="text-base font-extrabold leading-tight tracking-tight text-ink">
              Denta3D <span className="text-mint-deep">DZ</span>
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
              {t("brand.tagline")}
            </p>
          </div>
        </div>

        <h1 className="mt-8 text-2xl font-extrabold tracking-tight text-ink">{t("login.title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-mute">{t("login.subtitle")}</p>

        <form
          className="mt-7 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
              {t("login.user")}
            </span>
            <input
              value={user}
              onChange={(event) => setUser(event.target.value)}
              autoComplete="username"
              placeholder="docteur"
              className="w-full rounded-2xl border border-line bg-porcelain px-4 py-3 text-sm text-ink outline-none transition focus:border-mint-strong focus:bg-white focus:ring-2 focus:ring-mint/25"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
              {t("login.password")}
            </span>
            <span className="relative block">
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full rounded-2xl border border-line bg-porcelain px-4 py-3 pe-12 text-sm text-ink outline-none transition focus:border-mint-strong focus:bg-white focus:ring-2 focus:ring-mint/25"
              />
              <button
                type="button"
                onClick={() => setVisible((value) => !value)}
                className="absolute end-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink-mute transition hover:bg-sand-deep/60 hover:text-ink"
                aria-label={t("login.password")}
              >
                <Icon name={visible ? "eyeOff" : "eye"} className="h-4.5 w-4.5" />
              </button>
            </span>
          </label>

          {error ? (
            <p className="rounded-2xl bg-coral-tint px-4 py-3 text-sm font-semibold text-coral-deep">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-bold text-white transition hover:bg-ink/90 active:scale-[0.99] disabled:opacity-60"
          >
            {busy ? <Spinner /> : null}
            {t("login.submit")}
          </button>
        </form>

        <p className="mt-7 text-center text-[11px] font-semibold text-ink-mute">
          {t("login.footnote")}
        </p>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- sidebar */

type NavItem = {
  href: string;
  labelKey: string;
  icon: string;
  badge?: number;
};

function SidebarContent({
  onLogout,
  badges,
  onNavigate,
}: {
  onLogout: () => void;
  badges: { low_stock: number; pending_reminders: number };
  onNavigate?: () => void;
}) {
  const { t } = useLang();
  const pathname = usePathname();
  const router = useRouter();

  const items: NavItem[] = [
    { href: "/", labelKey: "nav.dashboard", icon: "grid" },
    { href: "/patients", labelKey: "nav.patients", icon: "users" },
    { href: "/stock", labelKey: "nav.stock", icon: "box", badge: badges.low_stock },
    { href: "/revenus", labelKey: "nav.revenus", icon: "wallet" },
    { href: "/analytics", labelKey: "nav.analytics", icon: "chart" },
    { href: "/historique", labelKey: "nav.history", icon: "clock" },
    { href: "/whatsapp", labelKey: "nav.whatsapp", icon: "chat", badge: badges.pending_reminders },
  ];

  return (
    <div className="flex h-full flex-col overflow-y-auto rounded-[28px] border border-line/70 bg-white p-5 card-shadow no-scrollbar">
      <div className="flex items-center gap-3 px-1">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-mint to-mint-strong text-white shadow-[0_10px_24px_-14px_rgba(45,212,191,0.95)]">
          <Icon name="tooth" className="h-5.5 w-5.5" strokeWidth={1.6} />
        </span>
        <div>
          <p className="text-[15px] font-extrabold leading-tight tracking-tight text-ink">
            Denta3D <span className="text-mint-deep">DZ</span>
          </p>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-mute">
            {t("brand.tagline")}
          </p>
        </div>
      </div>

      <p className="mt-8 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-mute">
        {t("sidebar.section")}
      </p>

      <nav className="mt-3 flex flex-1 flex-col gap-1.5">
        {items.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => {
                router.push(item.href);
                onNavigate?.();
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-full px-4 py-3 text-start text-[13px] font-semibold transition-all duration-150",
                active
                  ? "bg-ink text-white shadow-[0_12px_24px_-16px_rgba(0,0,0,0.9)]"
                  : "text-ink-soft hover:bg-porcelain",
              )}
            >
              <Icon
                name={item.icon}
                className={cn("h-[18px] w-[18px] shrink-0", active ? "text-mint" : "text-ink-mute")}
              />
              <span className="flex-1 leading-snug">{t(item.labelKey)}</span>
              {item.badge && item.badge > 0 ? (
                <span
                  className={cn(
                    "grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11px] font-extrabold",
                    active ? "bg-white/15 text-white" : "bg-coral-tint text-coral-deep",
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 rounded-3xl bg-porcelain p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-mint to-mint-strong text-white">
            <Icon name="tooth" className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-extrabold text-ink">{t("header.doctor")}</p>
            <p className="truncate text-[11px] text-ink-mute">{t("sidebar.role")}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-[13px] font-bold text-white transition hover:bg-ink/90 active:scale-[0.99]"
        >
          <Icon name="logout" className="h-4 w-4" />
          {t("sidebar.logout")}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ header */

function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useLang();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PatientSummary[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      apiGet<{ patients: PatientSummary[] }>(`/api/patients?q=${encodeURIComponent(term)}`)
        .then((data) => {
          if (cancelled) return;
          setResults(data.patients.slice(0, 6));
          setOpen(true);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const goToPatient = (patient: PatientSummary) => {
    setPendingPatientSearch({ patientId: patient.id, query: patient.phone });
    setOpen(false);
    setQuery("");
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<number>("denta3d:open-patient", { detail: patient.id }),
      );
    }
    router.push("/patients");
  };

  return (
    <header className="sticky top-0 z-30 -mx-4 mb-1 bg-sand/85 px-4 py-3 backdrop-blur-md lg:-mx-6 lg:px-6">
      <div className="flex items-center gap-3 rounded-full border border-line/70 bg-white px-3 py-2 card-shadow sm:px-4">
        <button
          type="button"
          onClick={onOpenMenu}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-porcelain text-ink-soft transition hover:bg-sand-deep lg:hidden"
          aria-label="menu"
        >
          <Icon name="grid" className="h-4.5 w-4.5" />
        </button>

        <div className="relative flex-1">
          <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-mute">
            {searching ? <Spinner className="h-4 w-4" /> : <Icon name="search" className="h-4.5 w-4.5" />}
          </span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => query.trim().length >= 2 && setOpen(true)}
            onBlur={() => {
              blurTimer.current = setTimeout(() => setOpen(false), 160);
            }}
            placeholder={t("header.search")}
            className="w-full rounded-full bg-transparent px-10 py-2 text-sm text-ink outline-none placeholder:text-ink-mute/80"
          />
          {open ? (
            <div className="absolute inset-x-0 top-full z-40 mt-3 overflow-hidden rounded-3xl border border-line bg-white p-2 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.35)]">
              {results.length === 0 ? (
                <p className="px-4 py-3 text-sm text-ink-mute">{t("header.noResults")}</p>
              ) : (
                results.map((patient) => (
                  <button
                    key={patient.id}
                    type="button"
                    onMouseDown={() => {
                      if (blurTimer.current) clearTimeout(blurTimer.current);
                      goToPatient(patient);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition hover:bg-porcelain"
                  >
                    <Avatar name={patient.full_name} photo={patient.photo} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink">
                        {patient.full_name}
                      </span>
                      <span className="block truncate text-xs text-ink-mute">{patient.phone}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>

        <LangToggle />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ shell */

export default function AppShell({ children }: { children: ReactNode }) {
  const { dir } = useLang();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [badges, setBadges] = useState({ low_stock: 0, pending_reminders: 0 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    setAuthed(window.localStorage.getItem(AUTH_KEY) === "true");
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    if (typeof window !== "undefined") window.localStorage.removeItem(AUTH_KEY);
    setAuthed(false);
  }, []);

  useEffect(() => {
    if (!authed) return;
    let cancelled = false;
    const load = () => {
      apiGet<{ kpis: { low_stock: number; pending_reminders: number } }>(
        "/api/dashboard?period=month",
      )
        .then((data) => {
          if (cancelled) return;
          setBadges({
            low_stock: data.kpis.low_stock,
            pending_reminders: data.kpis.pending_reminders,
          });
        })
        .catch(() => undefined);
    };
    load();
    const timer = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [authed]);

  if (!ready) {
    return <div dir={dir} className="min-h-screen bg-sand" />;
  }

  if (!authed) {
    return <LoginScreen onAuthenticated={() => setAuthed(true)} />;
  }

  return (
    <div dir={dir} className="min-h-screen bg-sand">
      <div className="mx-auto flex w-full max-w-[1700px] gap-5 px-4 py-4 lg:gap-6 lg:px-6 lg:py-6">
        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-[266px] shrink-0 lg:block">
          <SidebarContent onLogout={logout} badges={badges} />
        </aside>

        {menuOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setMenuOpen(false)} />
            <div className="animate-pop absolute inset-y-4 start-4 w-[280px] max-w-[86vw]">
              <SidebarContent
                onLogout={logout}
                badges={badges}
                onNavigate={() => setMenuOpen(false)}
              />
            </div>
          </div>
        ) : null}

        <div className="min-w-0 flex-1 pb-10">
          <Header onOpenMenu={() => setMenuOpen(true)} />
          <main className="animate-fade-up">{children}</main>
        </div>
      </div>
    </div>
  );
}
