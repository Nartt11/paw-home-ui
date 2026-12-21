export const SYSTEM_ROLES = {
  USER: "USER",
  ADMIN: "ADMIN",
  // seeded role code; the Java enum SystemRole.MEMBERSHIP is not what the API returns
  MEMBER: "MEMBER",
  STAFF: "STAFF",
  OWNER: "OWNER",
  VET: "VET",
} as const;

export const ORGANIZATION_ROLES = {
  OWNER: "OWNER",
  STAFF: "STAFF",
  MEMBER: "MEMBER",
} as const;

export type SystemRole = (typeof SYSTEM_ROLES)[keyof typeof SYSTEM_ROLES];

export type OrganizationRole = (typeof ORGANIZATION_ROLES)[keyof typeof ORGANIZATION_ROLES];

/** Who may open the admin area: app/(admin)/layout.tsx gates on this, use-auth redirects by it. */
export const DASHBOARD_ACCESS: { allowedSystemRoles: string[]; allowedOrganizationRoles: string[] } = {
  allowedSystemRoles: [SYSTEM_ROLES.ADMIN],
  allowedOrganizationRoles: [ORGANIZATION_ROLES.OWNER, ORGANIZATION_ROLES.STAFF, ORGANIZATION_ROLES.MEMBER],
};
