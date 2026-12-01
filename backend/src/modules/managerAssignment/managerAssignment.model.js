import mongoose from 'mongoose';

const managerAssignmentSchema = new mongoose.Schema(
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

    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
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

managerAssignmentSchema.index(
  {
    propertyId: 1,
    managerId: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: 'active',
    },
  },
);

// Manager ki assigned properties find karne ke liye.
managerAssignmentSchema.index({
  organizationId: 1,
  managerId: 1,
  status: 1,
});

managerAssignmentSchema.index({
  organizationId: 1,
  propertyId: 1,
  status: 1,
});

const ManagerAssignment = mongoose.model('ManagerAssignment', managerAssignmentSchema);

export default ManagerAssignment;
