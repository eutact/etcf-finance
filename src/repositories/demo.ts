import { openDB } from "idb";
import { mode } from "../app/config";
import type {
  AuthRepository,
  FinanceRepository,
  StorageRepository,
  ImportMappingRepository,
} from "./contracts";
import type {
  FinanceCommand,
  FinanceState,
  AuthorizedUser,
  Role,
  Attachment,
} from "../domain/models";
import { executeCommand, redactState } from "../domain/engine";
import { requirePermission } from "../domain/permissions";
import { createSeed, demoUsers } from "./seed";
import { validateAttachment, safeFilename, fileHash } from "../services/files";
const channel =
  mode === "demo" && typeof BroadcastChannel === "function"
    ? new BroadcastChannel("etcf-finance-demo")
    : null;
let dbPromise: ReturnType<typeof openDB> | null = null;
async function database() {
  if (mode !== "demo")
    throw new Error("Demo storage is disabled outside local demo mode.");
  dbPromise ??= openDB("etcf-finance-demo-v1", 1, {
    upgrade(db) {
      db.createObjectStore("state");
      db.createObjectStore("files");
    },
  });
  const db = await dbPromise;
  if (!(await db.get("state", "finance"))) {
    const seed = createSeed();
    let file: File | null = null;
    let path = "";
    try {
      const response = await fetch("/samples/demo-receipt.pdf");
      if (response.ok) {
        file = new File([await response.blob()], "Demo-Community-Kitchen.pdf", {
          type: "application/pdf",
        });
        const expense = seed.expenses.find(
          (e) =>
            e.categoryId === "food" &&
            seed.masses.some((m) => m.id === e.massId && m.status === "open"),
        )!;
        const id = crypto.randomUUID();
        path = `invoices/2026/11/${id}-Demo-Community-Kitchen.pdf`;
        seed.attachments.push({
          id,
          expenseId: expense.id,
          path,
          filename: file.name,
          mime: file.type,
          size: file.size,
          hash: await fileHash(file),
          createdBy: demoUsers.manager,
          createdAt: new Date().toISOString(),
        });
      }
    } catch {
      /* The seeded ledger still works if the optional local sample cannot load. */
    }
    const bytes = file ? await file.arrayBuffer() : null;
    const tx = db.transaction(["state", "files"], "readwrite");
    if (!(await tx.objectStore("state").get("finance"))) {
      await tx.objectStore("state").put(seed, "finance");
      if (bytes) await tx.objectStore("files").put(bytes, path);
    }
    await tx.done;
  }
  return db;
}
async function rawState(): Promise<FinanceState> {
  return (await database()).get("state", "finance");
}
export class DemoFinanceRepository implements FinanceRepository {
  async read(actorId: string) {
    const state = await rawState(),
      user = state.users.find((u) => u.id === actorId);
    requirePermission(user, "read");
    return redactState(state, user);
  }
  async execute(actorId: string, command: FinanceCommand) {
    const db = await database(),
      tx = db.transaction("state", "readwrite");
    const current: FinanceState = await tx.store.get("finance");
    let updated: FinanceState;
    try {
      updated = executeCommand(current, actorId, command);
    } catch (error) {
      tx.abort();
      await tx.done.catch(() => {});
      throw error;
    }
    await tx.store.put(updated, "finance");
    await tx.done;
    channel?.postMessage("changed");
    return redactState(
      updated,
      updated.users.find((u) => u.id === actorId) ||
        current.users.find((u) => u.id === actorId)!,
    );
  }
  subscribe(listener: () => void) {
    const update = () => listener();
    channel?.addEventListener("message", update);
    return () => channel?.removeEventListener("message", update);
  }
  async reset() {
    const db = await database();
    const tx = db.transaction(["state", "files"], "readwrite");
    await tx.objectStore("state").put(createSeed(), "finance");
    await tx.objectStore("files").clear();
    await tx.done;
    channel?.postMessage("changed");
  }
}
const sessionKey = "etcf-finance-demo-session";
const authListeners = new Set<(user: AuthorizedUser | null) => void>();
export class DemoAuthRepository implements AuthRepository {
  async session() {
    const id = localStorage.getItem(sessionKey);
    if (!id) return null;
    const state = await rawState();
    return state.users.find((u) => u.id === id && u.active) || null;
  }
  async login(role: Role = "manager") {
    const state = await rawState();
    const user =
      state.users.find(
        (u) => u.id === demoUsers[role] && u.active && u.role === role,
      ) || state.users.find((u) => u.active && u.role === role);
    requirePermission(user, "read");
    await new DemoFinanceRepository().execute(user.id, { type: "login" });
    localStorage.setItem(sessionKey, user.id);
    authListeners.forEach((fn) => fn(user));
    return user;
  }
  async logout() {
    localStorage.removeItem(sessionKey);
    authListeners.forEach((fn) => fn(null));
  }
  subscribe(listener: (user: AuthorizedUser | null) => void) {
    authListeners.add(listener);
    const storage = (event: StorageEvent) => {
      if (
        event.storageArea !== localStorage ||
        (event.key !== sessionKey && event.key !== null)
      )
        return;
      void this.session().then(listener);
    };
    window.addEventListener("storage", storage);
    return () => {
      authListeners.delete(listener);
      window.removeEventListener("storage", storage);
    };
  }
}
async function checkedUser(actor: AuthorizedUser, write = false) {
  const state = await rawState(),
    user = state.users.find((u) => u.id === actor.id);
  requirePermission(user, write ? "write" : "read");
  return user;
}
export class DemoStorageRepository implements StorageRepository {
  async upload(file: File, expenseId: string, actor: AuthorizedUser) {
    await checkedUser(actor, true);
    await validateAttachment(file);
    const id = crypto.randomUUID(),
      filename = safeFilename(file.name),
      path = `invoices/${new Date().getUTCFullYear()}/${String(new Date().getUTCMonth() + 1).padStart(2, "0")}/${id}-${filename}`;
    await (await database()).put("files", await file.arrayBuffer(), path);
    return {
      id,
      expenseId,
      path,
      filename,
      mime: file.type,
      size: file.size,
      hash: await fileHash(file),
    };
  }
  async url(attachment: Attachment, actor: AuthorizedUser) {
    await checkedUser(actor);
    const stored: Blob | ArrayBuffer | undefined = await (
      await database()
    ).get("files", attachment.path);
    if (!stored)
      throw new Error(
        "This demo file is missing. Attach it again from the expense.",
      );
    return URL.createObjectURL(
      stored instanceof Blob
        ? stored
        : new Blob([stored], { type: attachment.mime }),
    );
  }
  async remove(path: string, actor: AuthorizedUser) {
    await checkedUser(actor, true);
    const state = await rawState();
    if (state.attachments.some((a) => a.path === path))
      throw new Error("Linked receipt evidence cannot be removed.");
    await (await database()).delete("files", path);
  }
}

export class DemoImportMappingRepository implements ImportMappingRepository {
  async read(headers: string[], actor: AuthorizedUser) {
    await checkedUser(actor, true);
    const all: Record<string, import("../domain/importing").ColumnMapping> =
      (await (await database()).get("state", "import-mappings")) || {};
    return {
      mapping: all[JSON.stringify(headers)] || null,
      hasSaved: Object.keys(all).length > 0,
    };
  }
  async save(
    headers: string[],
    mapping: import("../domain/importing").ColumnMapping,
    actor: AuthorizedUser,
  ) {
    await checkedUser(actor, true);
    const { validateMapping } = await import("../domain/import-mappings");
    validateMapping(headers, mapping);
    const db = await database(),
      tx = db.transaction("state", "readwrite"),
      all = (await tx.store.get("import-mappings")) || {};
    all[JSON.stringify(headers)] = mapping;
    await tx.store.put(all, "import-mappings");
    await tx.done;
  }
}
