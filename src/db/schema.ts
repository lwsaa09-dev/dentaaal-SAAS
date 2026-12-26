import { query } from "./index";

/* -------------------------------------------------------------------------- */
/*  Seed data                                                                 */
/* -------------------------------------------------------------------------- */

export type SeedStock = {
  name: string;
  category: string;
  unit: string;
  quantity: number;
  threshold: number;
};

/** Default clinic catalog: 14 items across 5 categories. */
export const SEED_STOCK: SeedStock[] = [
  { name: "Septanest 1/100 000", category: "Anesthésiques", unit: "carpules", quantity: 120, threshold: 40 },
  { name: "Lidocaïne 2%", category: "Anesthésiques", unit: "carpules", quantity: 60, threshold: 30 },

  { name: "Composite A1", category: "Composites", unit: "seringues", quantity: 20, threshold: 8 },
  { name: "Composite A2", category: "Composites", unit: "seringues", quantity: 18, threshold: 8 },
  { name: "Composite A3", category: "Composites", unit: "seringues", quantity: 15, threshold: 8 },

  { name: "Alginate", category: "Empreintes", unit: "sachets", quantity: 25, threshold: 10 },
  { name: "Silicone d'empreinte", category: "Empreintes", unit: "cartouches", quantity: 12, threshold: 5 },

  { name: "Canules d'aspiration", category: "Consommables", unit: "unités", quantity: 200, threshold: 50 },
  { name: "Gants nitrile", category: "Consommables", unit: "boîtes", quantity: 30, threshold: 10 },
  { name: "Compresses stériles", category: "Consommables", unit: "unités", quantity: 40, threshold: 15 },
  { name: "Sachets de stérilisation", category: "Consommables", unit: "unités", quantity: 150, threshold: 40 },

  { name: "Fils de suture", category: "Chirurgie & Ortho", unit: "unités", quantity: 20, threshold: 5 },
  { name: "Lames de bistouri", category: "Chirurgie & Ortho", unit: "unités", quantity: 30, threshold: 10 },
  { name: "Brackets orthodontie", category: "Chirurgie & Ortho", unit: "boîtes", quantity: 10, threshold: 3 },
];

/** Canonical list of procedures handled by the consumption engine. */
export const PROCEDURES: string[] = [
  "Détartrage",
  "Composite",
  "Extraction",
  "Dévitalisation",
  "Orthodontie",
  "Implants",
  "Couronne",
  "Bridge",
  "Implant",
];

/** [procedure, stock item name, quantity] — default auto-deduction rules. */
export const SEED_CONSUMPTION: [string, string, number][] = [
  ["Détartrage", "Gants nitrile", 1],
  ["Détartrage", "Compresses stériles", 2],
  ["Détartrage", "Sachets de stérilisation", 3],
  ["Détartrage", "Canules d'aspiration", 1],

  ["Composite", "Composite A2", 1],
  ["Composite", "Septanest 1/100 000", 1],
  ["Composite", "Canules d'aspiration", 1],
  ["Composite", "Gants nitrile", 1],
  ["Composite", "Sachets de stérilisation", 1],

  ["Extraction", "Septanest 1/100 000", 2],
  ["Extraction", "Gants nitrile", 1],
  ["Extraction", "Compresses stériles", 3],
  ["Extraction", "Sachets de stérilisation", 1],
  ["Extraction", "Lames de bistouri", 1],
  ["Extraction", "Fils de suture", 1],

  ["Dévitalisation", "Septanest 1/100 000", 2],
  ["Dévitalisation", "Gants nitrile", 1],
  ["Dévitalisation", "Compresses stériles", 2],
  ["Dévitalisation", "Sachets de stérilisation", 3],

  ["Orthodontie", "Brackets orthodontie", 1],
  ["Orthodontie", "Gants nitrile", 1],

  ["Implants", "Septanest 1/100 000", 2],
  ["Implants", "Fils de suture", 1],
  ["Implants", "Gants nitrile", 2],
  ["Implants", "Sachets de stérilisation", 3],
];

/* -------------------------------------------------------------------------- */
/*  Idempotent schema bootstrap                                               */
/* -------------------------------------------------------------------------- */

const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS patients (
    id serial PRIMARY KEY,
    full_name text NOT NULL,
    phone text NOT NULL UNIQUE,
    age integer,
    blood_group text,
    medical_notes text,
    photo text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS tooth_records (
    id serial PRIMARY KEY,
    patient_id integer NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    tooth_number integer NOT NULL,
    status text NOT NULL DEFAULT 'saine',
    notes text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (patient_id, tooth_number)
  )`,
  `CREATE TABLE IF NOT EXISTS tooth_treatments (
    id serial PRIMARY KEY,
    patient_id integer NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    tooth_number integer NOT NULL,
    procedure text NOT NULL,
    status_after text NOT NULL DEFAULT 'saine',
    notes text NOT NULL DEFAULT '',
    performed_at date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id serial PRIMARY KEY,
    patient_id integer NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    date date NOT NULL DEFAULT CURRENT_DATE,
    time text NOT NULL DEFAULT '',
    procedures jsonb NOT NULL DEFAULT '[]'::jsonb,
    notes text NOT NULL DEFAULT '',
    total_cost integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id serial PRIMARY KEY,
    patient_id integer NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    session_id integer REFERENCES sessions(id) ON DELETE SET NULL,
    amount integer NOT NULL DEFAULT 0,
    type text NOT NULL DEFAULT 'Paiement',
    note text NOT NULL DEFAULT '',
    date date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS stock_items (
    id serial PRIMARY KEY,
    name text NOT NULL UNIQUE,
    category text NOT NULL DEFAULT 'Divers',
    unit text NOT NULL DEFAULT 'unités',
    quantity integer NOT NULL DEFAULT 0,
    threshold integer NOT NULL DEFAULT 5,
    is_custom boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS stock_movements (
    id serial PRIMARY KEY,
    stock_item_id integer NOT NULL REFERENCES stock_items(id) ON DELETE CASCADE,
    delta integer NOT NULL,
    type text NOT NULL DEFAULT 'in',
    reason text NOT NULL DEFAULT '',
    patient_id integer,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS treatment_consumption (
    id serial PRIMARY KEY,
    procedure text NOT NULL,
    stock_item_id integer NOT NULL REFERENCES stock_items(id) ON DELETE CASCADE,
    quantity integer NOT NULL DEFAULT 1,
    UNIQUE (procedure, stock_item_id)
  )`,
  `CREATE TABLE IF NOT EXISTS reminders (
    id serial PRIMARY KEY,
    patient_id integer NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    template text NOT NULL,
    language text NOT NULL DEFAULT 'fr',
    status text NOT NULL DEFAULT 'pending',
    scheduled_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS activity_log (
    id serial PRIMARY KEY,
    type text NOT NULL,
    description text NOT NULL,
    patient_id integer,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_tooth_records_patient ON tooth_records (patient_id)`,
  `CREATE INDEX IF NOT EXISTS idx_tooth_treatments_patient ON tooth_treatments (patient_id, tooth_number)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_patient ON sessions (patient_id)`,
  `CREATE INDEX IF NOT EXISTS idx_payments_patient ON payments (patient_id)`,
  `CREATE INDEX IF NOT EXISTS idx_stock_movements_item ON stock_movements (stock_item_id)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_log_created ON activity_log (created_at DESC)`,
];

async function seedStock(): Promise<void> {
  const values: unknown[] = [];
  const tuples = SEED_STOCK.map((item, index) => {
    const base = index * 5;
    values.push(item.name, item.category, item.unit, item.quantity, item.threshold);
    return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, false)`;
  }).join(", ");

  await query(
    `INSERT INTO stock_items (name, category, unit, quantity, threshold, is_custom)
     VALUES ${tuples}
     ON CONFLICT (name) DO NOTHING`,
    values,
  );
}

/** Public so the "reset to defaults" action of the consumption mapping can reuse it. */
export async function seedConsumption(): Promise<void> {
  const values: unknown[] = [];
  const tuples = SEED_CONSUMPTION.map(([procedure, itemName, quantity], index) => {
    const base = index * 3;
    values.push(procedure, itemName, quantity);
    return `($${base + 1}::text, $${base + 2}::text, $${base + 3}::int)`;
  }).join(", ");

  await query(
    `INSERT INTO treatment_consumption (procedure, stock_item_id, quantity)
     SELECT v.procedure, s.id, v.quantity
     FROM (VALUES ${tuples}) AS v(procedure, item_name, quantity)
     JOIN stock_items s ON s.name = v.item_name
     WHERE true
     ON CONFLICT (procedure, stock_item_id) DO NOTHING`,
    values,
  );
}

async function runBootstrap(): Promise<void> {
  for (const statement of DDL) {
    try {
      await query(statement);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // Concurrent cold starts can race on CREATE TABLE IF NOT EXISTS.
      if (/already exists|duplicate key/i.test(message)) continue;
      throw error;
    }
  }
  await seedStock();
  await seedConsumption();
}

const globalForSchema = globalThis as typeof globalThis & {
  __denta3dSchema?: Promise<void>;
};

/**
 * Runs the idempotent CREATE TABLE IF NOT EXISTS + seed statements once per
 * server instance. No manual migration step is required.
 */
export function ensureSchema(): Promise<void> {
  if (!globalForSchema.__denta3dSchema) {
    globalForSchema.__denta3dSchema = runBootstrap().catch((error) => {
      globalForSchema.__denta3dSchema = undefined;
      throw error;
    });
  }
  return globalForSchema.__denta3dSchema;
}
