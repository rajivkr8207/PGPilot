export const ROLES = {
    SUPER_ADMIN: 'superadmin',
    PG_OWNER: 'pgowner',
    PG_MANAGER: 'pgmanager',
    TENANT: 'tenant',
};

export const ROLE_LABELS = {
    [ROLES.TENANT]: 'Tenant',
    [ROLES.PG_OWNER]: 'PGOwner',
    [ROLES.PG_MANAGER]: 'PGManager',
    [ROLES.SUPER_ADMIN]: 'Superadmin',
};