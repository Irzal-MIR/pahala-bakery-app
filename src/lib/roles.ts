export const ROLES = [
  { id: "SUPER_ADMIN", label: "Super Admin", group: "Manajemen", color: "#0c2a21" },
  { id: "OWNER",       label: "Owner",       group: "Manajemen", color: "#1d6b4f" },
  { id: "KEPALA_CREW", label: "Kepala Crew", group: "Outlet",    color: "#3B3F96" },
  { id: "KEPALA_BAKER", label: "Kepala Baker", group: "Produksi", color: "#F58634" },
  { id: "ASST_KEPALA_BAKER", label: "Asst Kepala Baker", group: "Produksi", color: "#c2410c" },
  { id: "CREW_OUTLET", label: "Crew Outlet", group: "Outlet",    color: "#00A859" },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];
export const roleOf = (id: RoleId) => ROLES.find((r) => r.id === id)!;

/** True untuk SUPER_ADMIN dan OWNER — akses penuh ke semua fitur */
export const isOwnerLevel = (role: RoleId) => role === "SUPER_ADMIN" || role === "OWNER";
