
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../modules/user/user.model.js';

const seedSuperAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB connected');

        const { SUPERADMIN_NAME, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD } = process.env;

        if (!SUPERADMIN_NAME || !SUPERADMIN_EMAIL || !SUPERADMIN_PASSWORD) {
            throw new Error('Super Admin environment variables are missing');
        }

        const existingAdmin = await User.findOne({
            email: SUPERADMIN_EMAIL.toLowerCase(),
            role: 'superadmin',
        });

        if (existingAdmin) {
            console.log('Super Admin already exists');
            return;
        }

        await User.create({
            name: SUPERADMIN_NAME,
            email: SUPERADMIN_EMAIL.toLowerCase(),
            password: SUPERADMIN_PASSWORD,
            role: 'superadmin',
            organizationId: null,
            propertyIds: [],
            isActive: true,
        });

        console.log('Super Admin created successfully');
    } catch (error) {
        console.error('Super Admin seed failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedSuperAdmin();
