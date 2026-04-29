import mongoose from 'mongoose';

const FollowUpSchema = new mongoose.Schema({
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: true,
  },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  dueDate: {
    type: Date,
    required: [true, 'Follow-up due date is required'],
  },
  notes: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: {
      values: ['Pending', 'Completed', 'Overdue'],
      message: 'Invalid follow-up status',
    },
    default: 'Pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: {
    type: Date,
    default: null,
  },
});

FollowUpSchema.index({ agentId: 1, dueDate: 1 });
FollowUpSchema.index({ leadId: 1 });
FollowUpSchema.index({ status: 1, dueDate: 1 });

export default mongoose.models.FollowUp || mongoose.model('FollowUp', FollowUpSchema);
