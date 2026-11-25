export function formatRoleName(role?: string | null): string {
  if (!role) return "Member";
  switch (role) {
    case "staff_admin":
      return "Admin GiLabs";
    case "staff_engineer":
      return "Staff Engineer";
    case "client_owner":
      return "Owner";
    case "client_member":
      return "Member";
    default:
      return role;
  }
}
