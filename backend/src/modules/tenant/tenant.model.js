import mongoose from 'mongoose';

const assignmentHistorySchema = new mongoose.Schema(
  {
    pgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PG',
      required: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    bedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bed',
      required: true,
    },
    checkInDate: {
      type: Date,
      required: true,
    },
    checkOutDate: {
      type: Date,
      default: null,
    },
    monthlyRent: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false, versionKey: false },
);

const tenantSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    assignBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    pgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PG',
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },

    bedId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bed',
      required: true,
    },

    tenantCode: {
      type: String,
      trim: true,
      uppercase: true,
    },

    fatherName: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    emergencyContact: {
      name: {
        type: String,
        trim: true,
      },

      phone: {
        type: String,
        trim: true,
        match: /^[6-9]\d{9}$/,
      },

      relation: {
        type: String,
        trim: true,
      },
    },

    permanentAddress: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    occupation: {
      type: String,
      trim: true,
    },

    checkInDate: {
      type: Date,
      required: true,
    },

    expectedCheckOutDate: {
      type: Date,
      default: null,
    },

    actualCheckOutDate: {
      type: Date,
      default: null,
    },

    monthlyRent: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: ['active', 'notice_period', 'vacated'],
      default: 'active',
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    assignmentHistory: { type: [assignmentHistorySchema], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

tenantSchema.index({ bedId: 1, status: 1 });

const Tenant = mongoose.model('Tenant', tenantSchema);

export default Tenant;
