import express from 'express';
import { validate } from '../../config/validate.js';
import { ROLES } from '../../constants/roles.js';
import { authorizeRoles, verifyJWT } from '../../middlewares/auth.middleware.js';
import {
    createOrganization,
    getAllOrganizations,
    getMyOrganization,
    getOrganizationById,
    updateMyOrganization,
    updateOrganizationStatus,
} from './organization.controller.js';
import {
    createOrganizationValidator,
    getAllOrganizationsValidator,
    organizationIdValidator,
    updateOrganizationStatusValidator,
    updateOrganizationValidator,
} from './organization.validate.js';

const organizationRoute = express.Router();

// PG Owner
organizationRoute.get('/me', verifyJWT, authorizeRoles(ROLES.PG_OWNER), getMyOrganization);
organizationRoute.patch(
    '/me',
    verifyJWT,
    authorizeRoles(ROLES.PG_OWNER),
    updateOrganizationValidator,
    validate,
    updateMyOrganization,
);

// Super Admin
organizationRoute.post(
    '/',
    verifyJWT,
    authorizeRoles(ROLES.SUPER_ADMIN),
    createOrganizationValidator,
    validate,
    createOrganization,
);
organizationRoute.get(
    '/',
    verifyJWT,
    authorizeRoles(ROLES.SUPER_ADMIN),
    getAllOrganizationsValidator,
    validate,
    getAllOrganizations,
);
organizationRoute.get(
    '/:id',
    verifyJWT,
    authorizeRoles(ROLES.SUPER_ADMIN),
    organizationIdValidator,
    validate,
    getOrganizationById,
);
organizationRoute.patch(
    '/:id/status',
    verifyJWT,
    authorizeRoles(ROLES.SUPER_ADMIN),
    updateOrganizationStatusValidator,
    validate,
    updateOrganizationStatus,
);

export default organizationRoute;
