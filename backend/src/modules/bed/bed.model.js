import mongoose from 'mongoose';

const bedSchema = new mongoose.Schema(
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
      default: 'single',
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
  },
);

// Same room mein bed number duplicate nahi hoga.
bedSchema.index({ roomId: 1, bedNumber: 1 }, { unique: true });

bedSchema.index({
  organizationId: 1,
  propertyId: 1,
  status: 1,
});

const Bed = mongoose.model('Bed', bedSchema);

export default Bed;
