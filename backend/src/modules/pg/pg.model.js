import mongoose from "mongoose";
const addressSchema = new mongoose.Schema(
    {
        street: {
            type: String,
            trim: true,
        },
        area: {
            type: String,
            trim: true,
        },
        city: {
            type: String,
            required: [true, 'City is required'],
            trim: true,
        },
        state: {
            type: String,
            required: [true, 'State is required'],
            trim: true,
        },
        pincode: {
            type: String,
            required: [true, 'Pincode is required'],
            trim: true,
        },
        googleMapLink: {
            type: String,
            trim: true,
        },
    },
    { _id: false }
);

const ownerBankDetailsSchema = new mongoose.Schema(
    {
        accountHolderName: {
            type: String,
            trim: true,
        },
        accountNumber: {
            type: String,
            trim: true,
        },
        ifscCode: {
            type: String,
            uppercase: true,
            trim: true,
        },
        upiId: {
            type: String,
            lowercase: true,
            trim: true,
        },
    },
    { _id: false }
);

const pgSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'PG name is required'],
            trim: true,
        },
        pgCode: {
            type: String,
            unique: true,
            sparse: true,
            uppercase: true,
            trim: true,
        },
        slug: {
            type: String,
            unique: true,
            sparse: true,
            lowercase: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
        },
        pgType: {
            type: String,
            enum: ['BOYS', 'GIRLS', 'CO_LIVING'],
            required: [true, 'PG type is required'],
        },
        contactNumber: {
            type: String,
            required: [true, 'Contact number is required'],
            trim: true,
        },
        alternateNumber: {
            type: String,
            trim: true,
        },
        email: {
            type: String,
            lowercase: true,
            trim: true,
        },
        address: {
            type: addressSchema,
            required: [true, 'Address is required'],
        },
        ownerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Owner is required'],
        },
        ownerBankDetails: {
            type: ownerBankDetailsSchema,
        },
        amenities: {
            type: [String],
            default: [],
        },
        rules: {
            type: [String],
            default: [],
        },
        totalFloors: {
            type: Number,
            min: 0,
        },
        images: {
            type: [String],
            default: [],
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

pgSchema.index({ ownerId: 1, isActive: 1 });
pgSchema.index({ 'address.city': 1, pgType: 1 });

export const pgmodel = mongoose.model('PG', pgSchema);