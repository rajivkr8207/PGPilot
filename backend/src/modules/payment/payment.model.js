import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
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

    rentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Rent',
      default: null,
    },

    electricBillId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ElectricityBill',
      default: null,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    paymentType: {
      type: String,
      enum: ['rent', 'electricity', 'other'],
      required: true,
    },

    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'bank_transfer', 'card', 'online'],
      required: true,
    },

    transactionId: {
      type: String,
      trim: true,
      default: null,
    },

    providerOrderId: {
      type: String,
      trim: true,
      default: null,
    },

    providerPaymentId: {
      type: String,
      trim: true,
      default: null,
    },

    paymentDate: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ['pending', 'success', 'failed', 'refunded'],
      default: 'pending',
    },

    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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
  },
);

paymentSchema.index(
  { transactionId: 1 },
  {
    unique: true,
    partialFilterExpression: { transactionId: { $type: 'string' } },
    name: 'payment_transaction_id_unique',
  },
);
paymentSchema.index(
  { providerOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerOrderId: { $type: 'string' } },
    name: 'payment_provider_order_id_unique',
  },
);

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
