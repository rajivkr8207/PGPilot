import mongoose from 'mongoose';

const depositSchema = new mongoose.Schema(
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

    totalAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    deductedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ['pending', 'held', 'partially_refunded', 'refunded', 'settled'],
      default: 'pending',
    },

    depositDate: {
      type: Date,
      default: Date.now,
    },

    settledAt: {
      type: Date,
      default: null,
    },

    deductionReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

depositSchema.index({
  organizationId: 1,
  propertyId: 1,
  tenantId: 1,
  status: 1,
});

const Deposit = mongoose.model('Deposit', depositSchema);

export default Deposit;
