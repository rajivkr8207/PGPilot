import mongoose from 'mongoose';

const meterReadingSchema = new mongoose.Schema(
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
      default: null,
    },

    tenantIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
      },
    ],

    previousReading: {
      type: Number,
      required: true,
      min: 0,
    },

    currentReading: {
      type: Number,
      required: true,
      min: 0,
    },

    unitsConsumed: {
      type: Number,
      required: true,
      min: 0,
    },

    readingDate: {
      type: Date,
      default: Date.now,
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

meterReadingSchema.pre('validate', function () {
  if (this.currentReading < this.previousReading) {
    this.invalidate('currentReading', 'Current reading cannot be less than previous reading');
  } else {
    this.unitsConsumed = this.currentReading - this.previousReading;
  }
});

meterReadingSchema.index({
  propertyId: 1,
  roomId: 1,
  readingDate: -1,
});

const MeterReading = mongoose.model('MeterReading', meterReadingSchema);

export default MeterReading;
