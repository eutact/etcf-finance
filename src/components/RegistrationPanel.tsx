import { InlineHelp } from "./Help";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type {
  MassPeriod,
  Registration,
  RegistrationDraft,
} from "../domain/models";
import { registrationSchema } from "../domain/validation";
import { useFinance, errorMessage } from "../app/context";
import { Drawer, Field, Button, ErrorNotice } from "./ui";
export function RegistrationPanel({
  mass,
  registration,
  onClose,
  onSaved,
}: {
  mass: MassPeriod;
  registration: Registration | null;
  onClose: () => void;
  onSaved?: (registration: Registration) => void;
}) {
  const { state, execute, busy, notify } = useFinance(),
    [error, setError] = useState(""),
    [reason, setReason] = useState("");
  const form = useForm<RegistrationDraft>({
    resolver: zodResolver(registrationSchema),
    defaultValues: registration || {
      name: "",
      email: "",
      phone: "",
      adults: 2,
      children: 0,
      interest: "",
      intention: "",
      notes: "",
    },
  });
  const submit = form.handleSubmit(async (data) => {
    try {
      const updated = await execute({
        type: "saveRegistration",
        id: registration?.id,
        massId: mass.id,
        data,
        reason,
      });
      notify(
        registration
          ? "Registration corrected. The original import is unchanged."
          : "Registration added.",
      );
      const saved = registration
        ? updated.registrations.find((r) => r.id === registration.id)
        : updated.registrations.find(
            (r) =>
              r.massId === mass.id &&
              r.name === data.name &&
              !state.registrations.some((old) => old.id === r.id),
          );
      if (saved && onSaved) onSaved(saved);
      else onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  });
  const raw = state.importRows.find((row) => row.id === registration?.rawRowId);
  return (
    <Drawer
      title={registration ? "Edit family" : "Add Walk-In Family"}
      onClose={onClose}
    >
      <InlineHelp
        help="family-counts"
        label="Help with this family registration"
      />
      <form className="stack-form" onSubmit={submit}>
        {error && <ErrorNotice message={error} />}
        <Field label="Name" error={form.formState.errors.name?.message}>
          <input autoFocus {...form.register("name")} />
        </Field>
        <div className="form-grid">
          <Field label="Email" error={form.formState.errors.email?.message}>
            <input type="email" {...form.register("email")} />
          </Field>
          <Field label="Phone">
            <input type="tel" {...form.register("phone")} />
          </Field>
          <Field label="Adults" error={form.formState.errors.adults?.message}>
            <input
              type="number"
              min={0}
              {...form.register("adults", { valueAsNumber: true })}
            />
          </Field>
          <Field
            label="Children above 5"
            help="family-counts"
            error={form.formState.errors.children?.message}
          >
            <input
              type="number"
              min={0}
              {...form.register("children", { valueAsNumber: true })}
            />
          </Field>
        </div>
        <Field label="Mass intention (optional)" help="mass-intention">
          <textarea rows={2} {...form.register("intention")} />
        </Field>
        {registration && (
          <Field label="Reason for correction" help="correct-registration">
            <input
              required
              minLength={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        )}
        {raw && (
          <details className="raw-snapshot">
            <summary>Original imported values (read-only)</summary>
            <pre>{JSON.stringify(raw.raw, null, 2)}</pre>
          </details>
        )}
        <Button type="submit" disabled={busy}>
          {registration ? "Save changes" : "Add family & record payment"}
        </Button>
      </form>
    </Drawer>
  );
}
