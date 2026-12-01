export type Role = "exporter" | "farmer";

export const HOME: Record<Role, string> = {
  exporter: "/eksportir",
  farmer: "/petani/kebunku",
};

// The role each protected path prefix needs.
export function roleForPath(pathname: string): Role | null {
  if (pathname === "/eksportir" || pathname.startsWith("/eksportir/")) return "exporter";
  if (pathname === "/petani" || pathname.startsWith("/petani/")) return "farmer";
  return null;
}
