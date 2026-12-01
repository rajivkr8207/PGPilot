export const ROLES = Object.freeze({
  SUPER_ADMIN: 'superadmin',
  PG_OWNER: 'pgowner',
  PG_MANAGER: 'pgmanager',
  TENANT: 'tenant',
});

export const ROLE_VALUES = Object.freeze(
  Object.values(ROLES)
);
