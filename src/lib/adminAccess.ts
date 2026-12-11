import type { User } from "@supabase/supabase-js";

export const cmsAdminRoleMessage =
  "Akun ini berhasil login, tetapi izin administrator CMS belum aktif. Minta pengelola proyek Supabase mengaktifkan izin untuk akun ini, lalu login kembali.";

export function hasPortfolioAdminAccess(user: User | null | undefined): boolean {
  return user?.app_metadata?.portfolio_admin === true;
}
