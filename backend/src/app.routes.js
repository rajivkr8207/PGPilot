import express from 'express';
import complaintRoute from './modules/Complaint/Complaint.route.js';
import bedRoute from './modules/bed/bed.route.js';
import electricBillRoute from './modules/electricBill/electricBill.route.js';
import foodMenuRoute from './modules/foodMenu/foodMenu.route.js';
import healthRoute from './modules/health/health.route.js';
import meterReadingRoute from './modules/meterReading/meterReading.route.js';
import managerAssignmentRoute from './modules/managerAssignment/managerAssignment.route.js';
import depositRoute from './modules/deposit/deposit.route.js';
import organizationRoute from './modules/organization/organization.route.js';
import paymentRoute from './modules/payment/payment.route.js';
import propertyRoute from './modules/property/property.route.js';
import rentRoute from './modules/rent/rent.route.js';
import roomRoute from './modules/room/room.route.js';
import tenantRoute from './modules/tenant/tenant.route.js';
import userRoute from './modules/user/user.route.js';

const AllRoutes = express.Router();

AllRoutes.use('/health', healthRoute);
AllRoutes.use('/users', userRoute);
AllRoutes.use('/organizations', organizationRoute);
AllRoutes.use('/properties', propertyRoute);
AllRoutes.use('/rooms', roomRoute);
AllRoutes.use('/beds', bedRoute);
AllRoutes.use('/tenants', tenantRoute);
AllRoutes.use('/deposits', depositRoute);
AllRoutes.use('/manager-assignments', managerAssignmentRoute);
AllRoutes.use('/rents', rentRoute);
AllRoutes.use('/meter-readings', meterReadingRoute);
AllRoutes.use('/electric-bills', electricBillRoute);
AllRoutes.use('/food-menus', foodMenuRoute);
AllRoutes.use('/complaints', complaintRoute);
AllRoutes.use('/payments', paymentRoute);

export { AllRoutes };
