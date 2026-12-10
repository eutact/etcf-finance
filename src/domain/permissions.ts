import type { AuthorizedUser, Role } from "./models";
export type Permission =
  "read" | "write" | "admin" | "audit" | "close" | "reopen" | "export";
const roles: Record<Permission, Role[]> = {
  read: ["admin", "manager", "viewer"],
  write: ["admin", "manager"],
  admin: ["admin"],
  audit: ["admin", "manager"],
  close: ["admin", "manager"],
  reopen: ["admin"],
  export: ["admin", "manager", "viewer"],
};
export function validOrganizationEmail(email: string): boolean {
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@edmontontamilcatholics\.ca$/i.test(
    email.trim(),
  );
}
export function can(
  user: AuthorizedUser | null,
  permission: Permission,
): boolean {
  return (
    !!user?.active &&
    validOrganizationEmail(user.email) &&
    (roles[permission].includes(user.role) ||
      (permission === "reopen" && user.role === "manager" && user.canReopen))
  );
}
export function requirePermission(
  user: AuthorizedUser | undefined,
  permission: Permission,
): asserts user is AuthorizedUser {
  if (!user || !can(user, permission))
    throw new Error("You do not have permission to make this change.");
}
