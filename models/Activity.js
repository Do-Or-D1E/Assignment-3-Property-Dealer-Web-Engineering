import mongoose from 'mongoose';

const ActivitySchema = new mongoose.Schema({
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: [true, 'Lead ID is required'],
  },
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: {
      values: [
        'lead_created',
        'status_updated',
        'assigned',
        'reassigned',
        'notes_updated',
        'priority_changed',
        'follow_up_set',
        'lead_updated',
        'lead_deleted',
      ],
      message: 'Invalid action type',
    },
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
  },
  previousValue: {
    type: String,
    default: null,
  },
  newValue: {
    type: String,
    default: null,
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

ActivitySchema.index({ leadId: 1, createdAt: -1 });
ActivitySchema.index({ performedBy: 1 });

export default mongoose.models.Activity || mongoose.model('Activity', ActivitySchema);
