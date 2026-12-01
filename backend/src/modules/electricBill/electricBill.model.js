import mongoose from 'mongoose';

const electricityBillSchema = new mongoose.Schema(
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

    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },

    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
    },

    meterReadingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MeterReading',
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

    unitsConsumed: {
      type: Number,
      required: true,
      min: 0,
    },

    ratePerUnit: {
      type: Number,
      required: true,
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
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
      enum: [
        'pending',
        'partially_paid',
        'paid',
        'overdue',
        'cancelled',
      ],
      default: 'pending',
    },

    paidAt: {
      type: Date,
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

electricityBillSchema.index(
  {
    tenantId: 1,
    propertyId: 1,
    roomId: 1,
    billingMonth: 1,
    billingYear: 1,
  },
  { unique: true }
);

electricityBillSchema.index({
  organizationId: 1,
  propertyId: 1,
  status: 1,
  dueDate: 1,
});

const ElectricityBill = mongoose.model(
  'ElectricityBill',
  electricityBillSchema
);

export default ElectricityBill;