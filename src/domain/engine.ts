import type {
  FinanceState,
  FinanceCommand,
  AuthorizedUser,
  MassPeriod,
} from "./models";
import { paymentMethods } from "./models";
import { requirePermission, validOrganizationEmail } from "./permissions";
import { assertCents, calculateCents, sumCents } from "./money";
import {
  massSchema,
  registrationSchema,
  expenseSchema,
  dateSchema,
} from "./validation";
import {
  selectSchedule,
  suggestedAmount,
  reconciliationTotals,
} from "./selectors";

export function executeCommand(
  current: FinanceState,
  actorId: string,
  command: FinanceCommand,
): FinanceState {
  const state = structuredClone(current),
    actor = state.users.find((u) => u.id === actorId),
    stamp = new Date().toISOString();
  requirePermission(
    actor,
    command.type === "login"
      ? "read"
      : command.type === "export"
        ? "export"
        : [
              "saveUser",
              "saveSettings",
              "saveSchedule",
              "changeRates",
              "saveCategory",
              "archiveMass",
            ].includes(command.type)
          ? "admin"
          : command.type === "reopenMass"
            ? "reopen"
            : "write",
  );
  const audit = (
    action: string,
    entity: string,
    id: string,
    before: unknown,
    after: unknown,
    reason = "",
  ) => {
    state.audit.push({
      id: crypto.randomUUID(),
      at: stamp,
      actorId: actor.id,
      actorName: actor.name,
      action,
      entity,
      entityId: id,
      before: structuredClone(before ?? null),
      after: structuredClone(after ?? null),
      reason,
    });
  };
  const editable = (id: string): MassPeriod => {
    const mass = state.masses.find((m) => m.id === id);
    if (!mass) throw new Error("This Mass period could not be found.");
    if (["closed", "archived"].includes(mass.status))
      throw new Error(
        "This Mass is closed. An authorized administrator must reopen it before editing.",
      );
    return mass;
  };
  const reason = (text: string) => {
    if (text.trim().length < 3)
      throw new Error("Add a short reason so the change is traceable.");
  };
  const category = (id: string, type: "revenue" | "expense") => {
    if (
      !state.categories.some((c) => c.id === id && c.type === type && c.active)
    )
      throw new Error("Choose an active category.");
  };
  switch (command.type) {
    case "login":
      actor.lastLogin = stamp;
      audit("Signed in", "user", actor.id, null, { role: actor.role });
      break;
    case "export":
      audit("Export generated", command.entity, command.entityId, null, {
        format: command.format,
      });
      break;
    case "createMass": {
      const data = massSchema.parse(command),
        schedule = selectSchedule(state.schedules, data.date);
      const mass: MassPeriod = {
        ...data,
        id: crypto.randomUUID(),
        status: "open",
        rates: structuredClone(schedule.rates),
        scheduleId: schedule.id,
        createdAt: stamp,
        createdBy: actor.id,
        closedAt: null,
        closedBy: null,
      };
      state.masses.push(mass);
      audit("Mass created", "mass", mass.id, null, mass);
      break;
    }
    case "updateMass": {
      const mass = editable(command.id),
        before = structuredClone(mass);
      massSchema.parse({ ...command, openingCashCents: mass.openingCashCents });
      if (command.date !== mass.date)
        throw new Error(
          "Create a new Mass period to change the date and rate snapshot.",
        );
      Object.assign(mass, {
        title: command.title,
        location: command.location,
        notes: command.notes,
        status: command.status,
      });
      audit("Mass updated", "mass", mass.id, before, mass);
      break;
    }
    case "import": {
      const mass = editable(command.massId);
      if (!command.rows.length || command.rows.length > 5000)
        throw new Error("Import between 1 and 5,000 rows.");
      const batch = {
        id: crypto.randomUUID(),
        massId: mass.id,
        source: command.source.slice(0, 1000),
        createdAt: stamp,
        createdBy: actor.id,
        imported: 0,
        skipped: 0,
        review: 0,
      };
      const existing = new Set(
        state.importRows
          .filter(
            (r) =>
              state.imports.some(
                (b) => b.id === r.batchId && b.massId === mass.id,
              ) && r.status === "imported",
          )
          .map((r) => r.fingerprint),
      );
      for (const row of command.rows) {
        if (!/^[a-f0-9]{64}$/.test(row.fingerprint))
          throw new Error(
            "The import preview is invalid. Read the file again.",
          );
        const skip = row.skip || existing.has(row.fingerprint);
        const id = crypto.randomUUID();
        if (!skip) {
          const data = registrationSchema.parse(row);
          state.registrations.push({
            ...data,
            id: crypto.randomUUID(),
            massId: mass.id,
            expectedCents: suggestedAmount(
              mass.rates,
              data.adults,
              data.children,
            ),
            rawRowId: id,
            waived: false,
            waiverReason: "",
            createdAt: stamp,
          });
          batch.imported++;
          existing.add(row.fingerprint);
        } else batch.skipped++;
        if (row.errors.length) batch.review++;
        state.importRows.push({
          id,
          batchId: batch.id,
          rowNumber: row.rowNumber,
          raw: structuredClone(row.raw),
          fingerprint: row.fingerprint,
          status: skip ? "skipped" : row.errors.length ? "review" : "imported",
        });
      }
      state.imports.push(batch);
      audit("Registrations imported", "import", batch.id, null, batch);
      break;
    }
    case "saveRegistration": {
      const mass = editable(command.massId),
        data = registrationSchema.parse(command.data),
        old = state.registrations.find((r) => r.id === command.id);
      if (command.id && !old)
        throw new Error("This registration could not be found.");
      if (old && old.massId !== mass.id)
        throw new Error("A registration cannot be moved between Mass periods.");
      const before = old ? structuredClone(old) : null;
      if (old) reason(command.reason);
      const registration = {
        ...data,
        id: old?.id || crypto.randomUUID(),
        massId: mass.id,
        expectedCents: suggestedAmount(mass.rates, data.adults, data.children),
        rawRowId: old?.rawRowId || null,
        waived: old?.waived || false,
        waiverReason: old?.waiverReason || "",
        createdAt: old?.createdAt || stamp,
      };
      if (old) Object.assign(old, registration);
      else state.registrations.push(registration);
      audit(
        old ? "Registration corrected" : "Registration added",
        "registration",
        registration.id,
        before,
        registration,
        command.reason,
      );
      break;
    }
    case "waive": {
      const r = state.registrations.find((r) => r.id === command.id);
      if (!r) throw new Error("Registration not found.");
      editable(r.massId);
      reason(command.reason);
      const before = structuredClone(r);
      r.waived = true;
      r.waiverReason = command.reason;
      audit("Offering waived", "registration", r.id, before, r, command.reason);
      break;
    }
    case "saveCollection": {
      const requestPayload = JSON.stringify({
        massId: command.massId,
        registrationId: command.registrationId,
        date: command.date,
        notes: command.notes,
        lines: command.lines,
        payments: command.payments,
      });
      const previousRequest =
        !command.id && command.requestId
          ? state.transactions.find((t) => t.id === command.requestId)
          : undefined;
      if (previousRequest) {
        if (
          previousRequest.createdBy !== actor.id ||
          previousRequest.requestPayload !== requestPayload
        )
          throw new Error(
            "This payment request was already used. Open a new collection for a different payment.",
          );
        return state;
      }
      const mass = editable(command.massId);
      dateSchema.parse(command.date);
      if (
        command.registrationId &&
        !state.registrations.some(
          (r) => r.id === command.registrationId && r.massId === mass.id,
        )
      )
        throw new Error("Choose a registrant from this Mass.");
      if (
        !command.lines.length ||
        command.lines.length > 20 ||
        !command.payments.length ||
        command.payments.length > 5
      )
        throw new Error("Add a collection line and a payment method.");
      for (const line of command.lines) {
        category(line.categoryId, "revenue");
        assertCents(line.amountCents);
        assertCents(line.unitCents, true);
        if (
          !Number.isInteger(line.quantity) ||
          line.quantity < 1 ||
          line.quantity > 1000
        )
          throw new Error("Enter a valid quantity.");
        if (calculateCents(line.expression) !== line.amountCents)
          throw new Error("The amount does not match the calculation.");
        const rate = mass.rates.find((r) => r.categoryId === line.categoryId);
        if (
          (rate &&
            rate.basis !== "manual" &&
            (rate.unitCents !== line.unitCents ||
              line.amountCents !== line.quantity * line.unitCents)) ||
          (!rate && line.amountCents !== line.quantity * line.unitCents)
        )
          reason(line.overrideReason);
      }
      for (const p of command.payments) {
        assertCents(p.amountCents);
        if (!paymentMethods.includes(p.method))
          throw new Error("Choose a payment method.");
        if (p.reference.length > 240)
          throw new Error("The payment reference is too long.");
      }
      if (
        sumCents(command.lines.map((l) => l.amountCents)) !==
        sumCents(command.payments.map((p) => p.amountCents))
      )
        throw new Error("Split payments must equal the collection total.");
      const old = state.transactions.find((t) => t.id === command.id);
      if (command.id && !old) throw new Error("Collection not found.");
      if (old && (old.massId !== mass.id || old.status === "void"))
        throw new Error("This collection cannot be edited.");
      if (old) reason(command.reason);
      const before = old
        ? {
            transaction: structuredClone(old),
            lines: state.lines.filter((l) => l.transactionId === old.id),
            payments: state.payments.filter((p) => p.transactionId === old.id),
          }
        : null;
      const tx = {
        id: old?.id || command.requestId || crypto.randomUUID(),
        requestPayload: old?.requestPayload || requestPayload,
        number:
          old?.number ||
          `COL-${command.date.slice(0, 4)}-${String(state.transactions.length + 1).padStart(4, "0")}`,
        massId: mass.id,
        registrationId: command.registrationId,
        date: command.date,
        notes: command.notes.slice(0, 2000),
        status: "recorded" as const,
        voidReason: "",
        createdAt: old?.createdAt || stamp,
        updatedAt: stamp,
        createdBy: old?.createdBy || actor.id,
      };
      if (old) Object.assign(old, tx);
      else state.transactions.push(tx);
      state.lines = state.lines.filter((l) => l.transactionId !== tx.id);
      state.payments = state.payments.filter((p) => p.transactionId !== tx.id);
      state.lines.push(
        ...command.lines.map((l) => ({
          ...l,
          id: crypto.randomUUID(),
          transactionId: tx.id,
        })),
      );
      state.payments.push(
        ...command.payments.map((p) => ({
          ...p,
          id: crypto.randomUUID(),
          transactionId: tx.id,
        })),
      );
      audit(
        old ? "Collection corrected" : "Payment recorded",
        "collection",
        tx.id,
        before,
        { transaction: tx, lines: command.lines, payments: command.payments },
        command.reason ||
          command.lines
            .map((l) => l.overrideReason)
            .filter(Boolean)
            .join("; "),
      );
      break;
    }
    case "voidCollection": {
      const tx = state.transactions.find((t) => t.id === command.id);
      if (!tx || tx.status === "void")
        throw new Error("This collection is already void or unavailable.");
      editable(tx.massId);
      reason(command.reason);
      const before = structuredClone(tx);
      tx.status = "void";
      tx.voidReason = command.reason;
      tx.updatedAt = stamp;
      audit(
        "Collection voided",
        "collection",
        tx.id,
        before,
        tx,
        command.reason,
      );
      break;
    }
    case "saveExpense": {
      const data = expenseSchema.parse(command.data);
      if (data.massId) editable(data.massId);
      category(data.categoryId, "expense");
      const old = state.expenses.find((e) => e.id === command.id);
      if (old) {
        if (old.massId) editable(old.massId);
        reason(command.reason);
        if (old.status === "void")
          throw new Error("A void expense cannot be edited.");
      }
      if (data.status === "void") reason(command.reason);
      const before = old ? structuredClone(old) : null;
      const expense = {
        ...data,
        id: command.id || crypto.randomUUID(),
        number:
          old?.number ||
          `EXP-${data.date.slice(0, 4)}-${String(state.expenses.length + 1).padStart(4, "0")}`,
        createdBy: old?.createdBy || actor.id,
        createdAt: old?.createdAt || stamp,
        updatedAt: stamp,
      };
      if (old) Object.assign(old, expense);
      else state.expenses.push(expense);
      audit(
        data.status === "void"
          ? "Expense voided"
          : old
            ? "Expense corrected"
            : "Expense recorded",
        "expense",
        expense.id,
        before,
        expense,
        command.reason,
      );
      if ((command.attachments?.length || 0) > 10)
        throw new Error("Attach at most 10 proof files.");
      for (const attachment of command.attachments || []) {
        if (attachment.expenseId !== expense.id)
          throw new Error("Receipt does not belong to this expense.");
        const existing = state.attachments.find((a) => a.id === attachment.id);
        if (existing) {
          if (
            existing.path !== attachment.path ||
            existing.expenseId !== expense.id
          )
            throw new Error("Receipt reference already used.");
          continue;
        }
        if (
          data.status === "void" ||
          ![
            "application/pdf",
            "image/png",
            "image/jpeg",
            "image/webp",
          ].includes(attachment.mime) ||
          attachment.size < 1 ||
          attachment.size > 10485760
        )
          throw new Error("Use JPG, PNG, WebP or PDF proof up to 10 MB.");
        const record = { ...attachment, createdBy: actor.id, createdAt: stamp };
        state.attachments.push(record);
        audit("Receipt attached", "attachment", record.id, null, record);
      }
      break;
    }
    case "attach": {
      const expense = state.expenses.find(
        (e) => e.id === command.data.expenseId,
      );
      if (!expense)
        throw new Error("Save the expense before adding a receipt.");
      if (expense.massId) editable(expense.massId);
      if (expense.status === "void")
        throw new Error("A void expense cannot receive new attachments.");
      if (state.attachments.some((a) => a.id === command.data.id))
        throw new Error("This file was already attached.");
      if (
        !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(
          command.data.mime,
        ) ||
        command.data.size > 10 * 1024 * 1024 ||
        command.data.size < 1
      )
        throw new Error("Upload a PDF, PNG, JPG or WebP up to 10 MB.");
      const attachment = {
        ...command.data,
        createdBy: actor.id,
        createdAt: stamp,
      };
      state.attachments.push(attachment);
      audit("Receipt attached", "attachment", attachment.id, null, attachment);
      break;
    }
    case "closeMass": {
      const mass = editable(command.massId);
      if (mass.status === "draft")
        throw new Error("Open the Mass before reconciling it.");
      const totals = reconciliationTotals(state, mass.id);
      for (const method of paymentMethods)
        assertCents(command.verified[method], true);
      const differenceCents = sumCents(
        paymentMethods.map((m) => command.verified[m] - totals[m]),
      );
      if (
        paymentMethods.some(
          (m) =>
            Math.abs(command.verified[m] - totals[m]) >=
              state.settings.materialDifferenceCents &&
            command.verified[m] !== totals[m],
        )
      )
        reason(command.notes);
      const reconciliation = {
        id: crypto.randomUUID(),
        massId: mass.id,
        totals,
        verified: structuredClone(command.verified),
        differenceCents,
        notes: command.notes,
        createdBy: actor.id,
        createdAt: stamp,
        reopenedAt: null,
      };
      state.reconciliations.push(reconciliation);
      const before = structuredClone(mass);
      mass.status = "closed";
      mass.closedAt = stamp;
      mass.closedBy = actor.id;
      audit(
        "Mass reconciled and closed",
        "mass",
        mass.id,
        before,
        { mass, reconciliation },
        command.notes,
      );
      break;
    }
    case "reopenMass": {
      const mass = state.masses.find((m) => m.id === command.massId);
      if (!mass || mass.status !== "closed")
        throw new Error("Only a closed Mass can be reopened.");
      reason(command.reason);
      const before = structuredClone(mass);
      mass.status = "open";
      mass.closedAt = null;
      mass.closedBy = null;
      const latest = state.reconciliations
        .filter((r) => r.massId === mass.id && !r.reopenedAt)
        .at(-1);
      if (latest) latest.reopenedAt = stamp;
      audit(
        "Closed Mass reopened",
        "mass",
        mass.id,
        before,
        mass,
        command.reason,
      );
      break;
    }
    case "archiveMass": {
      const mass = state.masses.find((m) => m.id === command.massId);
      if (!mass || mass.status !== "closed")
        throw new Error("Only closed Masses can be archived.");
      reason(command.reason);
      const before = structuredClone(mass);
      mass.status = "archived";
      audit("Mass archived", "mass", mass.id, before, mass, command.reason);
      break;
    }
    case "changeRates": {
      dateSchema.parse(command.effectiveFrom);
      assertCents(command.offeringCents, true);
      assertCents(command.intentionCents, true);
      const from = command.effectiveFrom,
        prior = state.schedules.find(
          (s) => s.active && s.from <= from && (!s.to || s.to >= from),
        );
      const before = (date: string) => {
        const d = new Date(date + "T12:00:00Z");
        d.setUTCDate(d.getUTCDate() - 1);
        return d.toISOString().slice(0, 10);
      };
      const rates = [...(prior?.rates || [])].filter(
        (r) => !["mass-offering", "mass-intention"].includes(r.categoryId),
      );
      rates.push(
        {
          categoryId: "mass-offering",
          unitCents: command.offeringCents,
          basis: "person",
        },
        {
          categoryId: "mass-intention",
          unitCents: command.intentionCents,
          basis: "flat",
        },
      );
      let updated = state;
      if (prior && prior.from < from)
        updated = executeCommand(updated, actorId, {
          type: "saveSchedule",
          data: { ...prior, to: before(from) },
        });
      const future = state.schedules
        .filter((s) => s.active && s.from > from)
        .sort((a, b) => a.from.localeCompare(b.from))[0];
      return executeCommand(updated, actorId, {
        type: "saveSchedule",
        data: {
          id: prior?.from === from ? prior.id : crypto.randomUUID(),
          name: "Rates from " + from,
          from,
          to: prior?.to || (future ? before(future.from) : null),
          active: true,
          rates,
        },
      });
    }
    case "saveSchedule": {
      const data = command.data;
      dateSchema.parse(data.from);
      if (data.to) {
        dateSchema.parse(data.to);
        if (data.to < data.from)
          throw new Error("The rate end date must follow its start date.");
      }
      if (!data.name.trim() || !data.rates.length)
        throw new Error("Name the schedule and add its rates.");
      for (const r of data.rates) {
        category(r.categoryId, "revenue");
        assertCents(r.unitCents, true);
        if (!["person", "family", "flat", "manual"].includes(r.basis))
          throw new Error("Choose a rate basis.");
      }
      if (
        new Set(data.rates.map((r) => r.categoryId)).size !== data.rates.length
      )
        throw new Error("Use each category once in a schedule.");
      if (
        data.active &&
        state.schedules.some(
          (s) =>
            s.id !== data.id &&
            s.active &&
            s.from <= (data.to || "9999-12-31") &&
            (s.to || "9999-12-31") >= data.from,
        )
      )
        throw new Error(
          "This effective date range overlaps another active schedule.",
        );
      const old = state.schedules.find((s) => s.id === data.id),
        before = old ? structuredClone(old) : null;
      if (old) Object.assign(old, structuredClone(data));
      else state.schedules.push(structuredClone(data));
      audit("Rate schedule saved", "schedule", data.id, before, data);
      break;
    }
    case "saveCategory": {
      const data = command.data;
      if (!data.name.trim() || !["revenue", "expense"].includes(data.type))
        throw new Error("Enter a category name and type.");
      const old = state.categories.find((c) => c.id === data.id);
      if (old && old.type !== data.type)
        throw new Error("A category type cannot change after creation.");
      const before = old ? structuredClone(old) : null;
      if (old) Object.assign(old, data);
      else state.categories.push(data);
      audit("Category saved", "category", data.id, before, data);
      break;
    }
    case "saveUser": {
      const data = {
        ...command.data,
        email: command.data.email.trim().toLowerCase(),
      };
      if (
        !validOrganizationEmail(data.email) ||
        !data.name.trim() ||
        !["admin", "manager", "viewer"].includes(data.role)
      )
        throw new Error("Use an authorized ETCF email, name and valid role.");
      const old = state.users.find((u) => u.id === data.id);
      if (
        state.users.some(
          (u) => u.id !== data.id && u.email.toLowerCase() === data.email,
        )
      )
        throw new Error("This email is already in the allowlist.");
      if (
        old?.role === "admin" &&
        old.active &&
        (!data.active || data.role !== "admin") &&
        state.users.filter((u) => u.role === "admin" && u.active).length <= 1
      )
        throw new Error("Keep at least one active administrator.");
      if (old?.id === actor.id && (!data.active || data.email !== actor.email))
        throw new Error(
          "Ask another administrator to deactivate your account or change its email.",
        );
      const before = old ? structuredClone(old) : null;
      if (old) Object.assign(old, data);
      else state.users.push(data);
      audit("User authorization changed", "user", data.id, before, data);
      break;
    }
    case "saveSettings": {
      const data = command.data;
      if (
        !data.organization.trim() ||
        data.currency !== "CAD" ||
        data.timezone !== "America/Edmonton" ||
        !Number.isInteger(data.fiscalStartMonth) ||
        data.fiscalStartMonth < 1 ||
        data.fiscalStartMonth > 12
      )
        throw new Error("Check the organization and financial-year settings.");
      category(data.defaultCategoryId, "revenue");
      assertCents(data.materialDifferenceCents, true);
      const before = state.settings;
      state.settings = { ...data };
      audit("Settings updated", "settings", "organization", before, data);
      break;
    }
  }
  state.revision++;
  return state;
}
export function redactState(
  state: FinanceState,
  user: AuthorizedUser,
): FinanceState {
  const copy = structuredClone(state);
  if (user.role !== "admin")
    copy.users = copy.users.filter((u) => u.id === user.id);
  if (user.role === "viewer") {
    copy.audit = [];
    copy.importRows = [];
  }
  return copy;
}
