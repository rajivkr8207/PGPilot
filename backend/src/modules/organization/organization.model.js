import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      minlength: 3,
      maxlength: 100,
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Please enter a valid email'],
    },

    phone: {
      type: String,
      trim: true,
      required: true,
      match: [/^[6-9]\d{9}$/, 'Invalid Indian mobile number'],
    },

    logo: {
      type: String,
      default: null,
    },

    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },

    city: {
      type: String,
      trim: true,
      default: '',
    },

    state: {
      type: String,
      trim: true,
      default: '',
    },

    pincode: {
      type: String,
      trim: true,
      match: [/^$|^\d{6}$/, 'Invalid 6-digit pincode'],
      default: '',
    },

    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const Organization = mongoose.model('Organization', organizationSchema);

export default Organization;
