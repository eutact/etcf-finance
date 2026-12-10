import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import type { FinanceState, FinanceCommand } from "../../src/domain/models";
let db: PGlite;
const users = {
  admin: "11111111-1111-4111-8111-111111111111",
  manager: "22222222-2222-4222-8222-222222222222",
  viewer: "33333333-3333-4333-8333-333333333333",
};
async function role(name: keyof typeof users) {
  await db.exec(
    `reset role;set request.jwt.claim.sub='${users[name]}';set role authenticated;`,
  );
}
async function command(value: FinanceCommand): Promise<FinanceState> {
  return (
    await db.query<{ state: FinanceState }>(
      "select public.finance_command($1::jsonb) as state",
      [JSON.stringify(value)],
    )
  ).rows[0].state;
}
async function createMass() {
  await role("manager");
  const state = await command({
    type: "createMass",
    title: "SQL acceptance Mass",
    date: "2026-11-21",
    location: "Fictional parish",
    notes: "SQL test",
    openingCashCents: 0,
  });
  return state.masses.at(-1)!;
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(
    `create role anon;create role authenticated;create role supabase_auth_admin;create schema auth;create schema storage;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,last_sign_in_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert,delete on storage.objects to authenticated;`,
  );
  for (const name of (await readdir("supabase/migrations")).sort())
    await db.exec(await readFile("supabase/migrations/" + name, "utf8"));
  for (const [name, id] of Object.entries(users)) {
    await db.query(
      "insert into public.authorized_users(id,email,full_name,role,active) values($1,$2,$3,$4,true)",
      [id, `${name}@edmontontamilcatholics.ca`, `Fictional ${name}`, name],
    );
    await db.query(
      "insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())",
      [id, `${name}@edmontontamilcatholics.ca`],
    );
  }
  await role("admin");
  await command({
    type: "saveSchedule",
    data: {
      id: crypto.randomUUID(),
      name: "SQL example rates",
      from: "2026-01-01",
      to: "2026-12-31",
      active: true,
      rates: [
        { categoryId: "mass-offering", unitCents: 1500, basis: "person" },
        { categoryId: "donation", unitCents: 0, basis: "manual" },
      ],
    },
  });
}, 30000);
afterAll(async () => {
  await db?.close();
});
describe("PostgreSQL migrations and authorization", () => {
  it("enables RLS on every sensitive public table", async () => {
    await db.exec("reset role");
    const result = await db.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname,relrowsecurity from pg_class join pg_namespace n on n.oid=relnamespace where n.nspname='public' and relkind='r'",
    );
    expect(result.rows.length).toBeGreaterThan(15);
    expect(result.rows.every((r) => r.relrowsecurity)).toBe(true);
  });
  it("keeps invoice storage private and rejects unauthorized Auth users", async () => {
    await db.exec("reset role");
    expect(
      (
        await db.query<{ public: boolean }>(
          "select public from storage.buckets where id='finance-invoices'",
        )
      ).rows[0].public,
    ).toBe(false);
    await expect(
      db.query(
        "insert into auth.users(id,email,email_confirmed_at) values(gen_random_uuid(),'stranger@edmontontamilcatholics.ca',now())",
      ),
    ).rejects.toThrow(/authorized/);
  });
  it("denies anonymous snapshots and all viewer financial mutations", async () => {
    await db.exec("reset role;set request.jwt.claim.sub='';set role anon;");
    await expect(
      db.query("select public.finance_snapshot()"),
    ).rejects.toThrow();
    await role("viewer");
    const snapshot = (
      await db.query<{ state: FinanceState }>(
        "select public.finance_snapshot() as state",
      )
    ).rows[0].state;
    expect(snapshot.audit).toHaveLength(0);
    expect(snapshot.users).toHaveLength(1);
    await expect(
      command({
        type: "createMass",
        title: "Forbidden",
        date: "2026-11-21",
        location: "Fictional parish",
        notes: "",
        openingCashCents: 0,
      }),
    ).rejects.toThrow(/role/);
    await expect(
      db.exec("insert into public.expenses(vendor) values('Forbidden')"),
    ).rejects.toThrow(/permission denied/);
  });
  it("prevents managers from promoting themselves or changing system settings", async () => {
    await role("manager");
    await expect(
      command({
        type: "saveUser",
        data: {
          id: users.manager,
          name: "Fictional manager",
          email: "manager@edmontontamilcatholics.ca",
          role: "admin",
          active: true,
          canReopen: true,
          lastLogin: null,
        },
      }),
    ).rejects.toThrow(/role/);
  });
  it("uses exact rational math on the server, matching client currency rules", async () => {
    await db.exec("reset role");
    for (const [expression, cents] of [
      ["5*15", 7500],
      ["0.1+0.2", 30],
      ["1/3*0.015", 1],
      ["(3*15)+25", 7000],
      [".5+.25", 75],
    ] as const) {
      expect(
        Number(
          (
            await db.query<{ value: string }>(
              "select public.finance_calculate_cents($1) as value",
              [expression],
            )
          ).rows[0].value,
        ),
      ).toBe(cents);
    }
    await expect(
      db.query("select public.finance_calculate_cents($1)", [
        "1;drop table public.expenses",
      ]),
    ).rejects.toThrow();
  });
  it("runs the production collection/expense/reconciliation workflow and locks closed periods", async () => {
    const mass = await createMass();
    let state = await command({
      type: "saveRegistration",
      massId: mass.id,
      data: {
        name: "SQL Demo Family",
        email: "demo@example.invalid",
        phone: "780-555-0100",
        adults: 2,
        children: 3,
        interest: "Yes",
        intention: "Thanksgiving",
        notes: "",
      },
      reason: "",
    });
    const r = state.registrations.at(-1)!;
    expect(r.expectedCents).toBe(7500);
    state = await command({
      type: "saveCollection",
      massId: mass.id,
      registrationId: r.id,
      date: mass.date,
      notes: "",
      reason: "",
      lines: [
        {
          categoryId: "mass-offering",
          quantity: 5,
          unitCents: 1500,
          amountCents: 7500,
          expression: "5*15",
          overrideReason: "",
        },
      ],
      payments: [
        { method: "Cash", amountCents: 5000, reference: "" },
        {
          method: "Interac e-Transfer",
          amountCents: 2500,
          reference: "Demo transfer",
        },
      ],
    });
    expect(state.payments).toHaveLength(2);
    state = await command({
      type: "saveExpense",
      data: {
        massId: mass.id,
        date: mass.date,
        vendor: "SQL Demo Kitchen",
        description: "Refreshments",
        categoryId: "food",
        amountCents: 15000,
        taxCents: 0,
        method: "Interac e-Transfer",
        invoiceNumber: "DEMO",
        notes: "",
        status: "recorded",
      },
      reason: "",
    });
    expect(state.expenses.at(-1)?.amountCents).toBe(15000);
    state = await command({
      type: "closeMass",
      massId: mass.id,
      verified: {
        Cash: 5000,
        "Interac e-Transfer": 2500,
        Cheque: 0,
        Card: 0,
        Other: 0,
      },
      notes: "All collection methods checked",
    });
    expect(state.masses.find((m) => m.id === mass.id)?.status).toBe("closed");
    await expect(
      command({
        type: "saveRegistration",
        massId: mass.id,
        data: {
          name: "Another family",
          email: "",
          phone: "",
          adults: 1,
          children: 0,
          interest: "",
          intention: "",
          notes: "",
        },
        reason: "",
      }),
    ).rejects.toThrow(/closed/);
    await expect(
      command({
        type: "reopenMass",
        massId: mass.id,
        reason: "Need correction",
      }),
    ).rejects.toThrow(/role/);
    await role("admin");
    state = await command({
      type: "reopenMass",
      massId: mass.id,
      reason: "Approved correction",
    });
    expect(state.masses.find((m) => m.id === mass.id)?.status).toBe("open");
    expect(state.reconciliations.at(-1)?.reopenedAt).not.toBeNull();
  });
  it("rolls back an unbalanced payment and preserves the audit trail", async () => {
    const mass = await createMass();
    await expect(
      command({
        type: "saveCollection",
        massId: mass.id,
        registrationId: null,
        date: mass.date,
        notes: "",
        reason: "",
        lines: [
          {
            categoryId: "donation",
            quantity: 1,
            unitCents: 0,
            amountCents: 2000,
            expression: "20",
            overrideReason: "",
          },
        ],
        payments: [{ method: "Cash", amountCents: 1999, reference: "" }],
      }),
    ).rejects.toThrow(/equal/);
    const state = (
      await db.query<{ state: FinanceState }>(
        "select public.finance_snapshot() as state",
      )
    ).rows[0].state;
    expect(state.transactions.filter((t) => t.massId === mass.id)).toHaveLength(
      0,
    );
    await db.exec("reset role");
    await expect(db.exec("delete from public.audit_logs")).rejects.toThrow(
      /immutable/,
    );
  });
  it("protects the final active administrator", async () => {
    await role("admin");
    await expect(
      command({
        type: "saveUser",
        data: {
          id: users.admin,
          name: "Fictional admin",
          email: "admin@edmontontamilcatholics.ca",
          role: "viewer",
          active: true,
          canReopen: false,
          lastLogin: null,
        },
      }),
    ).rejects.toThrow(/administrator/);
  });
  it("does not duplicate a saved collection when its request is retried", async () => {
    const mass = await createMass();
    const cmd: FinanceCommand = {
      type: "saveCollection",
      requestId: crypto.randomUUID(),
      massId: mass.id,
      registrationId: null,
      date: mass.date,
      notes: "Idempotency test",
      reason: "",
      lines: [
        {
          categoryId: "donation",
          quantity: 1,
          unitCents: 0,
          amountCents: 2500,
          expression: "25",
          overrideReason: "",
        },
      ],
      payments: [{ method: "Cash", amountCents: 2500, reference: "" }],
    };
    await command(cmd);
    const state = await command(cmd);
    expect(state.transactions.filter((t) => t.massId === mass.id)).toHaveLength(
      1,
    );
  });
  it("commits an import once and preserves immutable source values", async () => {
    const mass = await createMass();
    const raw = { "Family name": "SQL imported family", Adults: "2" },
      fingerprint = "a".repeat(64);
    const rows = [
      {
        name: "SQL imported family",
        email: "import@example.invalid",
        phone: "780-555-0100",
        adults: 2,
        children: 3,
        interest: "",
        intention: "Thanksgiving",
        notes: "",
        rowNumber: 2,
        raw,
        fingerprint,
        errors: [],
        duplicate: false,
        skip: false,
      },
    ];
    let state = await command({
      type: "import",
      massId: mass.id,
      source: "Fictional SQL import",
      rows,
    });
    expect(state.imports.at(-1)?.imported).toBe(1);
    expect(
      state.registrations.find((r) => r.massId === mass.id)?.expectedCents,
    ).toBe(7500);
    state = await command({
      type: "import",
      massId: mass.id,
      source: "Same import",
      rows,
    });
    expect(state.imports.at(-1)?.skipped).toBe(1);
    expect(
      state.registrations.filter((r) => r.massId === mass.id),
    ).toHaveLength(1);
    await db.exec("reset role");
    await expect(
      db.exec("update public.import_rows set raw_values='{}'::jsonb"),
    ).rejects.toThrow(/immutable/);
  });
  it("checks the before-user-created allowlist hook", async () => {
    await db.exec("reset role");
    const permitted = (
      await db.query<{ result: unknown }>(
        "select public.finance_before_user_created($1::jsonb) as result",
        [
          JSON.stringify({
            user: { email: "manager@edmontontamilcatholics.ca" },
          }),
        ],
      )
    ).rows[0].result;
    expect(permitted).toEqual({});
    const rejected = (
      await db.query<{ result: { error: { http_code: number } } }>(
        "select public.finance_before_user_created($1::jsonb) as result",
        [JSON.stringify({ user: { email: "outsider@example.invalid" } })],
      )
    ).rows[0].result;
    expect(rejected.error.http_code).toBe(403);
  });
  it("remembers import mappings for managers and denies Viewer access", async () => {
    await role("manager");
    const headers = ["Family name", "Adults"],
      mapping = {
        name: "Family name",
        adults: "Adults",
        email: "",
        phone: "",
        children: "",
        interest: "",
        intention: "",
      };
    await db.query(
      "select public.finance_import_mapping($1::jsonb,$2::jsonb)",
      [JSON.stringify(headers), JSON.stringify(mapping)],
    );
    const saved = (
      await db.query<{ value: { mapping: unknown; hasSaved: boolean } }>(
        "select public.finance_import_mapping($1::jsonb,null) as value",
        [JSON.stringify(headers)],
      )
    ).rows[0].value;
    expect(saved.mapping).toEqual(mapping);
    expect(saved.hasSaved).toBe(true);
    await role("viewer");
    await expect(
      db.query("select public.finance_import_mapping($1::jsonb,null)", [
        JSON.stringify(headers),
      ]),
    ).rejects.toThrow(/role/);
  });
  it("saves an expense and supporting metadata in the same database transaction", async () => {
    await role("manager");
    const id = crypto.randomUUID(),
      proof = {
        id: crypto.randomUUID(),
        expenseId: id,
        path: `invoices/2026/11/${crypto.randomUUID()}-proof.png`,
        filename: "proof.png",
        mime: "image/png",
        size: 500,
        hash: "b".repeat(64),
      };
    const cmd: FinanceCommand = {
      type: "saveExpense",
      id,
      data: {
        massId: null,
        date: "2026-11-08",
        vendor: "SQL receipt vendor",
        description: "Fictional handwritten receipt",
        categoryId: "food",
        amountCents: 25000,
        taxCents: 0,
        method: "Other",
        invoiceNumber: "",
        notes: "",
        status: "recorded",
      },
      attachments: [proof],
      reason: "Expense entered in person",
    };
    await command(cmd);
    let state = await command(cmd);
    expect(state.expenses.filter((e) => e.id === id)).toHaveLength(1);
    expect(state.attachments.filter((a) => a.expenseId === id)).toHaveLength(1);
    const failedId = crypto.randomUUID();
    await expect(command({ ...cmd, id: failedId })).rejects.toThrow(/belong/);
    state = (
      await db.query<{ state: FinanceState }>(
        "select public.finance_snapshot() as state",
      )
    ).rows[0].state;
    expect(state.expenses.some((e) => e.id === failedId)).toBe(false);
  });
  it("changes rates atomically and preserves past Mass rate snapshots", async () => {
    const oldMass = await createMass();
    await role("admin");
    const state = await command({
      type: "changeRates",
      effectiveFrom: "2026-12-01",
      offeringCents: 1700,
      intentionCents: 2000,
    });
    expect(
      state.masses
        .find((m) => m.id === oldMass.id)!
        .rates.find((r) => r.categoryId === "mass-offering")!.unitCents,
    ).toBe(1500);
    expect(
      state.schedules
        .find((s) => s.from === "2026-12-01")!
        .rates.find((r) => r.categoryId === "mass-offering")!.unitCents,
    ).toBe(1700);
    await role("manager");
    await expect(
      command({
        type: "changeRates",
        effectiveFrom: "2027-01-01",
        offeringCents: 1800,
        intentionCents: 2000,
      }),
    ).rejects.toThrow(/role/);
  });
});
