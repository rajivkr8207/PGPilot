import express from 'express';
import healthRoute from './modules/health/health.route.js';
import userRoute from './modules/user/user.route.js';
import pgRoute from './modules/pg/pg.route.js';
import managerAssignmentRoute from './modules/managerAssignment/managerAssignment.route.js';
import roomRoute from './modules/room/room.route.js';
import bedRoute from './modules/bed/bed.route.js';
import tenantRoute from './modules/tenant/tenant.route.js';
import rentRoute from './modules/rent/rent.route.js';
import meterReadingRoute from './modules/meterReading/meterReading.route.js';
import electricBillRoute from './modules/electricBill/electricBill.route.js';
import paymentRoute from './modules/payment/payment.route.js';
import complaintRoute from './modules/Complaint/Complaint.route.js';
import foodMenuRoute from './modules/foodMenu/foodMenu.route.js';
import notificationRoute from './modules/notification/notification.route.js';

const AllRoutes = express.Router();

AllRoutes.use('/health', healthRoute);
AllRoutes.use('/users', userRoute);
AllRoutes.use('/pgs', pgRoute);
AllRoutes.use('/manager-assignments', managerAssignmentRoute);
AllRoutes.use('/rooms', roomRoute);
AllRoutes.use('/beds', bedRoute);
AllRoutes.use('/tenants', tenantRoute);
AllRoutes.use('/rents', rentRoute);
AllRoutes.use('/meter-readings', meterReadingRoute);
AllRoutes.use('/electric-bills', electricBillRoute);
AllRoutes.use('/payments', paymentRoute);
AllRoutes.use('/complaints', complaintRoute);
AllRoutes.use('/food-menus', foodMenuRoute);
AllRoutes.use('/notifications', notificationRoute);

export { AllRoutes };
