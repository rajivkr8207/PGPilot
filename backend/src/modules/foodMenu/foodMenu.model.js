import mongoose from 'mongoose';

const foodMenuSchema = new mongoose.Schema(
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

    day: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      required: true,
    },

    meals: {
      breakfast: {
        items: [
          {
            type: String,
            trim: true,
          },
        ],
        startTime: {
          type: String,
          default: '07:00',
        },
        endTime: {
          type: String,
          default: '09:00',
        },
      },

      lunch: {
        items: [
          {
            type: String,
            trim: true,
          },
        ],
        startTime: {
          type: String,
          default: '12:00',
        },
        endTime: {
          type: String,
          default: '14:00',
        },
      },

      snacks: {
        items: [
          {
            type: String,
            trim: true,
          },
        ],
        startTime: {
          type: String,
          default: '16:00',
        },
        endTime: {
          type: String,
          default: '17:00',
        },
      },

      dinner: {
        items: [
          {
            type: String,
            trim: true,
          },
        ],
        startTime: {
          type: String,
          default: '20:00',
        },
        endTime: {
          type: String,
          default: '22:00',
        },
      },
    },

    isActive: {
      type: Boolean,
      default: true,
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

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Ek property mein ek weekday ka ek menu.
foodMenuSchema.index(
  {
    propertyId: 1,
    day: 1,
  },
  {
    unique: true,
  },
);

foodMenuSchema.index({
  organizationId: 1,
  propertyId: 1,
  isActive: 1,
});

const FoodMenu = mongoose.model('FoodMenu', foodMenuSchema);

export default FoodMenu;
