/**
 * Shared application-side event scanner role contract.
 * PostgreSQL RPCs repeat this exact allow-list as the authoritative boundary;
 * contract tests keep the SQL and route vocabulary aligned.
 */
export const EVENT_TICKET_STAFF_ROLES = ["owner", "member", "admin"] as const;

export function isEventTicketStaffRole(role: unknown): boolean {
  return typeof role === "string" &&
    (EVENT_TICKET_STAFF_ROLES as readonly string[]).includes(role);
}
