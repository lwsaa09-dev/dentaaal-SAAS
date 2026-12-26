export type Lang = "fr" | "ar";

export type ToothStatus =
  | "saine"
  | "carie"
  | "detruite"
  | "devitalisee"
  | "couronne"
  | "bridge"
  | "implant"
  | "absente"
  | "a_extraire";

export const TOOTH_STATUSES: ToothStatus[] = [
  "saine",
  "carie",
  "detruite",
  "devitalisee",
  "couronne",
  "bridge",
  "implant",
  "absente",
  "a_extraire",
];

export type Patient = {
  id: number;
  full_name: string;
  phone: string;
  age: number | null;
  blood_group: string | null;
  medical_notes: string | null;
  photo: string | null;
  created_at: string;
};

export type PatientSummary = Patient & {
  total_cost: number;
  paid: number;
  balance: number;
  last_visit: string | null;
};

export type ToothRecord = {
  tooth_number: number;
  status: ToothStatus;
  notes: string;
};

export type ToothTreatment = {
  id: number;
  tooth_number: number;
  procedure: string;
  status_after: ToothStatus;
  notes: string;
  performed_at: string;
  created_at: string;
};

export type TeethPayload = {
  records: ToothRecord[];
  treatments: ToothTreatment[];
};

export type Session = {
  id: number;
  patient_id: number;
  date: string;
  time: string;
  procedures: string[];
  notes: string;
  total_cost: number;
  created_at: string;
};

export type Payment = {
  id: number;
  patient_id: number;
  patient_name?: string;
  session_id: number | null;
  amount: number;
  type: string;
  note: string;
  date: string;
  created_at: string;
};

export type PatientFile = {
  patient: PatientSummary;
  sessions: Session[];
  payments: Payment[];
  totals: { total: number; paid: number; balance: number };
  teeth: TeethPayload;
};

export type StockItem = {
  id: number;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  threshold: number;
  is_custom: boolean;
};

export type StockMovement = {
  id: number;
  stock_item_id: number;
  item_name: string;
  unit: string;
  delta: number;
  type: "in" | "out" | "auto";
  reason: string;
  created_at: string;
};

export type StockPayload = {
  items: StockItem[];
  categories: string[];
  kpis: {
    items: number;
    categories: number;
    ok: number;
    low: number;
    movements: number;
  };
  lowStock: StockItem[];
  movements: StockMovement[];
};

export type ConsumptionRow = {
  stock_item_id: number;
  quantity: number;
  name: string;
  unit: string;
};

export type ConsumptionPayload = {
  procedures: string[];
  items: StockItem[];
  mapping: Record<string, ConsumptionRow[]>;
};

export type ReminderTemplate = "appointment" | "balance" | "aftercare";

export type Reminder = {
  id: number;
  patient_id: number;
  patient_name: string;
  phone: string;
  template: ReminderTemplate;
  language: "fr" | "ar";
  status: "pending" | "sent";
  scheduled_at: string | null;
  created_at: string;
};

export type RemindersPayload = {
  reminders: Reminder[];
  patients: (Patient & { balance: number })[];
  pending: number;
};

export type ActivityType =
  | "patient"
  | "session"
  | "tooth"
  | "payment"
  | "stock"
  | "message";

export type ActivityLog = {
  id: number;
  type: ActivityType;
  description: string;
  patient_id: number | null;
  created_at: string;
};

export type DashboardPayload = {
  kpis: {
    outstanding: number;
    billed: number;
    collected: number;
    recovery: number;
    collected_30d: number;
    active_patients: number;
    records: number;
    pending_reminders: number;
    low_stock: number;
  };
  series: { label: string; collected: number; profit: number }[];
  recent: (ActivityLog & { status: string })[];
};

export type RevenuesPayload = {
  kpis: {
    collected: number;
    outstanding: number;
    recovery: number;
    payments_count: number;
    billed_period: number;
  };
  series: { label: string; value: number }[];
  ledger: Payment[];
  debts: PatientSummary[];
};

export type AnalyticsPayload = {
  kpis: {
    patients: number;
    new_patients_month: number;
    sessions_month: number;
    avg_revenue: number;
    stock_usage: number;
  };
  revenue_trend: { label: string; value: number }[];
  procedures: { label: string; count: number }[];
  stock_by_category: { label: string; value: number }[];
  sessions_by_month: { label: string; value: number }[];
  top_procedures: { label: string; count: number }[];
  top_materials: { label: string; value: number }[];
};
