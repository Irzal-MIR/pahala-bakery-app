export type Outlet = { id: string; name: string };

// Re-export reactive hook dari outlet-store
export { useOutlets, loadOutlets } from "@/lib/outlet-store";

// Fallback statis — untuk SSR dan kode lama
export const OUTLETS: Outlet[] = [
  { id: "outlet-a", name: "Outlet A" },
  { id: "outlet-b", name: "Outlet B" },
  { id: "outlet-c", name: "Outlet C" },
];

// Hanya CREW_OUTLET yang wajib pilih outlet saat masuk.
// KEPALA_CREW berbasis di pusat (CK), tidak perlu picker.
export const OUTLET_ROLES = ["CREW_OUTLET"] as const;
export type OutletRoleId = (typeof OUTLET_ROLES)[number];
export const needsOutletPick = (role: string): role is OutletRoleId =>
  OUTLET_ROLES.includes(role as OutletRoleId);
