import type { FinanceState, Rate, Role, Registration } from "../domain/models";
import { executeCommand } from "../domain/engine";
import { reconciliationTotals, suggestedAmount } from "../domain/selectors";
export const demoUsers: Record<Role, string> = {
  admin: "00000000-0000-4000-8000-000000000001",
  manager: "00000000-0000-4000-8000-000000000002",
  viewer: "00000000-0000-4000-8000-000000000003",
};
const uuid = () => crypto.randomUUID();
export function createSeed(): FinanceState {
  const baseRates: Rate[] = [
    { categoryId: "mass-offering", unitCents: 1500, basis: "person" },
    { categoryId: "mass-intention", unitCents: 2000, basis: "flat" },
    ...["donation", "special", "event", "other-revenue"].map((categoryId) => ({
      categoryId,
      unitCents: 0,
      basis: "manual" as const,
    })),
  ];
  const scheduleId = uuid(),
    stamp = "2026-08-01T18:00:00.000Z";
  let state: FinanceState = {
    version: 1,
    revision: 0,
    users: [
      {
        id: demoUsers.admin,
        name: "Demo Administrator",
        email: "admin.demo@edmontontamilcatholics.ca",
        role: "admin",
        active: true,
        canReopen: true,
        lastLogin: null,
      },
      {
        id: demoUsers.manager,
        name: "Demo Treasurer",
        email: "treasurer.demo@edmontontamilcatholics.ca",
        role: "manager",
        active: true,
        canReopen: false,
        lastLogin: null,
      },
      {
        id: demoUsers.viewer,
        name: "Demo Committee Viewer",
        email: "viewer.demo@edmontontamilcatholics.ca",
        role: "viewer",
        active: true,
        canReopen: false,
        lastLogin: null,
      },
    ],
    categories: [
      ...[
        "Mass Offering",
        "Mass Intention",
        "Donation",
        "Special Collection",
        "Event Contribution",
        "Other",
      ].map((name, i) => ({
        id: [
          "mass-offering",
          "mass-intention",
          "donation",
          "special",
          "event",
          "other-revenue",
        ][i],
        name,
        type: "revenue" as const,
        active: true,
      })),
      ...[
        "Church / Parish",
        "Food",
        "Liturgical",
        "Event",
        "Equipment",
        "Printing",
        "Music",
        "Administration",
        "Charity",
        "Other",
      ].map((name, i) => ({
        id: [
          "parish",
          "food",
          "liturgical",
          "event-expense",
          "equipment",
          "printing",
          "music",
          "admin",
          "charity",
          "other-expense",
        ][i],
        name,
        type: "expense" as const,
        active: true,
      })),
    ],
    schedules: [
      {
        id: scheduleId,
        name: "2026 community collection rates",
        from: "2026-01-01",
        to: "2026-12-31",
        rates: baseRates,
        active: true,
      },
      {
        id: uuid(),
        name: "January–June 2027",
        from: "2027-01-01",
        to: "2027-06-30",
        rates: structuredClone(baseRates),
        active: true,
      },
      {
        id: uuid(),
        name: "July–December 2027",
        from: "2027-07-01",
        to: "2027-12-31",
        rates: baseRates.map((r) =>
          r.categoryId === "mass-offering"
            ? { ...r, unitCents: 2000 }
            : { ...r },
        ),
        active: true,
      },
    ],
    masses: [],
    registrations: [],
    imports: [],
    importRows: [],
    transactions: [],
    lines: [],
    payments: [],
    expenses: [],
    attachments: [],
    reconciliations: [],
    audit: [],
    settings: {
      organization: "Edmonton Tamil Catholic Family",
      currency: "CAD",
      timezone: "America/Edmonton",
      fiscalStartMonth: 1,
      defaultCategoryId: "mass-offering",
      materialDifferenceCents: 1000,
    },
  };
  const names = [
    "Maple",
    "Cedar",
    "Willow",
    "River",
    "Meadow",
    "Birch",
    "Aspen",
    "Spruce",
    "Orchard",
    "Brook",
    "Fern",
    "Prairie",
    "Elm",
    "Pine",
    "Hazel",
    "Alder",
    "Lake",
    "Grove",
  ];
  for (const [month, label, day] of [
    ["08", "August", "09"],
    ["09", "September", "13"],
    ["10", "October", "11"],
    ["11", "November", "14"],
  ]) {
    const massId = uuid(),
      date = `2026-${month}-${day}`;
    state.masses.push({
      id: massId,
      title: `${label} 2026 Tamil Mass`,
      date,
      location: "St. Theresa’s Catholic Church, Edmonton",
      status: "open",
      notes: "Fictional demonstration records only.",
      rates: structuredClone(baseRates),
      scheduleId,
      openingCashCents: 10000,
      createdBy: demoUsers.manager,
      createdAt: stamp,
      closedAt: null,
      closedBy: null,
    });
    names.slice(0, 12 + (Number(month) - 8) * 2).forEach((name, i) => {
      const adults = 1 + (i % 3),
        children = i % 3,
        id = uuid();
      const r: Registration = {
        id,
        massId,
        name: `${name} Family`,
        email: `${name.toLowerCase()}.family@example.invalid`,
        phone: `780-555-${String(100 + i).padStart(4, "0")}`,
        adults,
        children,
        intention: i % 4 === 0 ? "Thanksgiving for our family" : "",
        interest: i % 3 === 0 ? "Reading / prayers" : "",
        notes: "Fictional demo registration",
        expectedCents: suggestedAmount(baseRates, adults, children),
        rawRowId: null,
        waived: false,
        waiverReason: "",
        createdAt: stamp,
      };
      state.registrations.push(r);
      if (i < 10 + Number(month) - 8) {
        const txId = uuid(),
          amount =
            i < 6 + Number(month) - 8
              ? r.expectedCents
              : Math.max(500, Math.floor(r.expectedCents / 2));
        state.transactions.push({
          id: txId,
          number: `COL-2026-${String(state.transactions.length + 1).padStart(4, "0")}`,
          massId,
          registrationId: id,
          date,
          notes: "Fictional demo payment",
          status: "recorded",
          voidReason: "",
          createdAt: stamp,
          updatedAt: stamp,
          createdBy: demoUsers.manager,
        });
        state.lines.push({
          id: uuid(),
          transactionId: txId,
          categoryId: "mass-offering",
          quantity: adults + children,
          unitCents: 1500,
          amountCents: amount,
          expression: (amount / 100).toFixed(2),
          overrideReason:
            amount < r.expectedCents ? "Partial offering recorded" : "",
        });
        state.payments.push({
          id: uuid(),
          transactionId: txId,
          method:
            i % 3 === 0
              ? "Cash"
              : i % 3 === 1
                ? "Interac e-Transfer"
                : "Cheque",
          amountCents: amount,
          reference: i % 3 === 1 ? `DEMO-TRANSFER-${i}` : "",
        });
      }
      if (i === 0 || i === 4) {
        const txId = uuid();
        state.transactions.push({
          id: txId,
          number: `COL-2026-${String(state.transactions.length + 1).padStart(4, "0")}`,
          massId,
          registrationId: id,
          date,
          notes: "Fictional donation",
          status: "recorded",
          voidReason: "",
          createdAt: stamp,
          updatedAt: stamp,
          createdBy: demoUsers.manager,
        });
        state.lines.push({
          id: uuid(),
          transactionId: txId,
          categoryId: "donation",
          quantity: 1,
          unitCents: 0,
          amountCents: 2500,
          expression: "25",
          overrideReason: "",
        });
        state.payments.push({
          id: uuid(),
          transactionId: txId,
          method: "Interac e-Transfer",
          amountCents: 2500,
          reference: "DEMO-DONATION",
        });
      }
    });
    for (const [vendor, categoryId, amount] of [
      ["Demo Parish Services", "parish", 20000],
      ["Demo Community Kitchen", "food", 15000],
      ["Demo Print Studio", "printing", 3500],
    ] as const) {
      state.expenses.push({
        id: uuid(),
        number: `EXP-2026-${String(state.expenses.length + 1).padStart(4, "0")}`,
        massId,
        date,
        vendor,
        description:
          categoryId === "food"
            ? "Community refreshments"
            : categoryId === "parish"
              ? "Parish facility contribution"
              : "Community handouts",
        categoryId,
        amountCents: amount,
        taxCents: 0,
        method: "Interac e-Transfer",
        invoiceNumber: `DEMO-${month}-${categoryId}`,
        notes: "Fictional demo expense",
        status: "recorded",
        createdBy: demoUsers.manager,
        createdAt: stamp,
        updatedAt: stamp,
      });
    }
    if (month !== "11")
      state = executeCommand(state, demoUsers.manager, {
        type: "closeMass",
        massId,
        verified: reconciliationTotals(state, massId),
        notes: "Fictional demonstration reconciliation; all methods verified.",
      });
  }
  state.audit.unshift({
    id: uuid(),
    at: stamp,
    actorId: demoUsers.admin,
    actorName: "Demo Administrator",
    action: "Fictional demo data initialized",
    entity: "system",
    entityId: "demo",
    before: null,
    after: { months: 4 },
    reason: "Contains no real registration or financial records.",
  });
  return state;
}
