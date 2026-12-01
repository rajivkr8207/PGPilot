import mongoose from 'mongoose';

const rentSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },

    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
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

// Organization aur property ke rent records.
rentSchema.index({
  organizationId: 1,
  propertyId: 1,
  billingYear: 1,
  billingMonth: 1,
});

// Pending aur overdue rent find karne ke liye.
rentSchema.index({
  organizationId: 1,
  propertyId: 1,
  status: 1,
  dueDate: 1,
});

const Rent = mongoose.model('Rent', rentSchema);

export default Rent;
