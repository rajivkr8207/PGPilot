import mongoose from 'mongoose';

const depositTransactionSchema = new mongoose.Schema(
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
    depositId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deposit',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['collection', 'deduction', 'refund'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'bank_transfer', 'card'],
      default: null,
    },
    reference: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    recordedBy: {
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

depositTransactionSchema.index({ depositId: 1, createdAt: 1 });
depositTransactionSchema.index(
  { depositId: 1, reference: 1 },
  {
    unique: true,
    partialFilterExpression: { reference: { $type: 'string' } },
    name: 'deposit_reference_unique',
  },
);

const DepositTransaction = mongoose.model('DepositTransaction', depositTransactionSchema);

export default DepositTransaction;
