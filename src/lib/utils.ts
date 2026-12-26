import type { Lang, ToothStatus } from "./types";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function fmtNumber(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return Math.round(safe)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function fmtMoney(value: number | string | null | undefined, lang: Lang = "fr"): string {
  return `${fmtNumber(value)} ${lang === "ar" ? "دج" : "DZD"}`;
}

export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

const MONTHS_FR = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

const MONTHS_AR = [
  "جانفي",
  "فيفري",
  "مارس",
  "أفريل",
  "ماي",
  "جوان",
  "جويلية",
  "أوت",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function fmtDate(value: string | null | undefined, lang: Lang = "fr"): string {
  if (!value) return "—";
  const d = new Date(value.length <= 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return "—";
  const months = lang === "ar" ? MONTHS_AR : MONTHS_FR;
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtDateTime(value: string | null | undefined, lang: Lang = "fr"): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const hh = `${d.getHours()}`.padStart(2, "0");
  const mm = `${d.getMinutes()}`.padStart(2, "0");
  return `${fmtDate(value, lang)} · ${hh}:${mm}`;
}

export function relativeTime(value: string, lang: Lang = "fr"): string {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "—";
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60_000);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  if (lang === "ar") {
    if (minutes < 1) return "الآن";
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    if (hours < 24) return `منذ ${hours} ساعة`;
    if (days < 30) return `منذ ${days} يوم`;
    return fmtDate(value, lang);
  }
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  if (hours < 24) return `il y a ${hours} h`;
  if (days < 30) return `il y a ${days} j`;
  return fmtDate(value, lang);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function onlyDigits(value: string): string {
  return value.replace(/\D+/g, "");
}

/** 05/06/07... → 213... (WhatsApp / wa.me format). */
export function sanitizePhoneDz(phone: string): string {
  const digits = onlyDigits(phone);
  if (digits.startsWith("213")) return digits;
  if (digits.startsWith("00213")) return `213${digits.slice(5)}`;
  if (digits.startsWith("0")) return `213${digits.slice(1)}`;
  if (digits.length === 9) return `213${digits}`;
  return digits;
}

export function waLink(phone: string, text: string): string {
  return `https://wa.me/${sanitizePhoneDz(phone)}?text=${encodeURIComponent(text)}`;
}

/* ------------------------------ Tooth chart ------------------------------ */

export const ADULT_ARCH = {
  upperRight: [18, 17, 16, 15, 14, 13, 12, 11],
  upperLeft: [21, 22, 23, 24, 25, 26, 27, 28],
  lowerRight: [48, 47, 46, 45, 44, 43, 42, 41],
  lowerLeft: [31, 32, 33, 34, 35, 36, 37, 38],
};

export const CHILD_ARCH = {
  upperRight: [55, 54, 53, 52, 51],
  upperLeft: [61, 62, 63, 64, 65],
  lowerRight: [85, 84, 83, 82, 81],
  lowerLeft: [71, 72, 73, 74, 75],
};

export type ToothStyle = {
  fill: string;
  color: string;
  border: string;
  dot: string;
};

export const TOOTH_STYLES: Record<ToothStatus, ToothStyle> = {
  saine: { fill: "#F8F5F0", color: "#8A8580", border: "#E6DFD4", dot: "#D8D1C6" },
  carie: { fill: "#DCE9FB", color: "#2F5AA8", border: "#C3D8F5", dot: "#7FA6E0" },
  detruite: { fill: "#E7DEFB", color: "#6B46C1", border: "#D6C8F5", dot: "#A78BEA" },
  devitalisee: { fill: "#FDE7C7", color: "#A9630D", border: "#F7D7A6", dot: "#F0B25C" },
  couronne: { fill: "#FBF3C4", color: "#8A7314", border: "#F2E49B", dot: "#DFC64A" },
  bridge: { fill: "#CDEDEA", color: "#0E7C73", border: "#B0E1DC", dot: "#4FBDB2" },
  implant: { fill: "#C9F2E3", color: "#0B7F63", border: "#A9E8D3", dot: "#34D399" },
  absente: { fill: "#2B2B2B", color: "#FFFFFF", border: "#2B2B2B", dot: "#2B2B2B" },
  a_extraire: { fill: "#FBD9D2", color: "#C0432C", border: "#F5C1B6", dot: "#EE8A6E" },
};

export function isTreated(status: ToothStatus | undefined): boolean {
  return Boolean(status) && status !== "saine";
}

/* --------------------------- Reminder templates --------------------------- */

export function buildReminderText(
  template: "appointment" | "balance" | "aftercare",
  language: Lang,
  vars: { name: string; amount?: number; time?: string },
): string {
  const name = vars.name;
  const time = vars.time && vars.time.length > 0 ? vars.time : language === "ar" ? "10:00" : "10:00";
  const amount = fmtNumber(vars.amount ?? 0);

  if (template === "appointment") {
    return language === "ar"
      ? `سلام ${name}، نفكروك بلي عندك موعد عند طبيب الأسنان غدوا على ${time}. نتمنى تأكدلنا حضورك.`
      : `Bonjour ${name}, rappel de votre rendez-vous dentaire demain à ${time} au cabinet. Merci de confirmer votre présence.`;
  }
  if (template === "balance") {
    return language === "ar"
      ? `سلام ${name}، تذكير لطيف بخصوص باقي حساب العلاج تاعك: ${amount} دج. بارك الله فيك.`
      : `Bonjour ${name}, un rappel concernant le solde restant de votre traitement: ${amount} DZD. Merci.`;
  }
  return language === "ar"
    ? `سلام ${name}، نصائح بعد العلاج: ماتشربش السخون، ماتكولش على جيهة الضرسة، ورتاح مليح.`
    : `Bonjour ${name}, conseils après votre extraction : mordez sur la compresse, évitez les boissons chaudes pendant 24 h, privilégiez une alimentation molle et reposez-vous.`;
}

export const PAYMENT_TYPES = ["Acompte", "Paiement", "Solde"];
