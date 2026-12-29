export const isAdminRole = (role?: string | null) =>
  role?.trim().toLowerCase() === "admin";
