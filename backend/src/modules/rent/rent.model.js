import mongoose from 'mongoose';

const rentSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    pgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PG',
      required: true,
      index: true,
    },

    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },

    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },

    billingMonth: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },

    billingYear: {
      type: Number,
      required: true,
      min: 2020,
    },

    rentAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ['pending', 'partially_paid', 'paid', 'overdue', 'cancelled'],
      default: 'pending',
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

rentSchema.index(
  {
    tenantId: 1,
    billingMonth: 1,
    billingYear: 1,
  },
  { unique: true },
);

const Rent = mongoose.model('Rent', rentSchema);

export default Rent;
