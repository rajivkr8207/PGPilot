import mongoose from 'mongoose';

const foodMenuSchema = new mongoose.Schema(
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

foodMenuSchema.index({ pgId: 1, day: 1 }, { unique: true });

const FoodMenu = mongoose.model('FoodMenu', foodMenuSchema);

export default FoodMenu;
