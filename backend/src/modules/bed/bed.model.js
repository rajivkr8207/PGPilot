import mongoose from 'mongoose';

const bedSchema = new mongoose.Schema(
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

    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },

    bedNumber: {
      type: String,
      required: true,
      trim: true,
    },

    bedType: {
      type: String,
      enum: ['single', 'double', 'bunk'],
      default: 'double',
    },

    capacity: {
      type: Number,
      required: true,
      default: 2,
      min: 1,
      max: 3,
    },

    occupiedCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    monthlyRent: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: ['available', 'occupied', 'maintenance', 'inactive'],
      default: 'available',
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

bedSchema.virtual('availableSlots').get(function () {
  return Math.max(0, (this.capacity ?? 2) - (this.occupiedCount ?? 0));
});

bedSchema.virtual('isAvailable').get(function () {
  return this.status === 'available' && (this.occupiedCount ?? 0) < (this.capacity ?? 2);
});

bedSchema.index({ roomId: 1, bedNumber: 1 }, { unique: true });


const Bed = mongoose.model('Bed', bedSchema);

export default Bed;
