import mongoose from 'mongoose';

const managerAssignmentSchema = new mongoose.Schema(
  {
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
    assignedBy: 1,
    managerId: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: 'active',
    },
  },
);

managerAssignmentSchema.index({
  managerId: 1,
  status: 1,
});

managerAssignmentSchema.index({
  assignedBy: 1,
  status: 1,
});

const ManagerAssignment = mongoose.model('ManagerAssignment', managerAssignmentSchema);

export default ManagerAssignment;
