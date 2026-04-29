import mongoose from 'mongoose';

const LeadSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Lead name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  propertyInterest: {
    type: String,
    required: [true, 'Property interest is required'],
    trim: true,
  },
  budget: {
    type: Number,
    required: [true, 'Budget is required'],
    min: [0, 'Budget cannot be negative'],
  },
  status: {
    type: String,
    enum: {
      values: ['New', 'Contacted', 'Qualified', 'Negotiation', 'Closed Won', 'Closed Lost'],
      message: 'Invalid status value',
    },
    default: 'New',
  },
  priority: {
    type: String,
    enum: {
      values: ['High', 'Medium', 'Low'],
      message: 'Priority must be High, Medium, or Low',
    },
    default: 'Low',
  },
  score: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  source: {
    type: String,
    enum: {
      values: ['Facebook Ads', 'Walk-in', 'Website', 'Referral', 'Phone Call', 'Other'],
      message: 'Invalid lead source',
    },
    default: 'Other',
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [2000, 'Notes cannot exceed 2000 characters'],
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  followUpDate: {
    type: Date,
    default: null,
  },
  lastActivityDate: {
    type: Date,
    default: Date.now,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Indexes
LeadSchema.index({ assignedTo: 1, status: 1 });
LeadSchema.index({ score: -1, priority: 1 });
LeadSchema.index({ status: 1 });
LeadSchema.index({ createdAt: -1 });
LeadSchema.index({ followUpDate: 1 });

// Lead scoring middleware - auto-calculate score and priority on save
LeadSchema.pre('save', function () {
  this.updatedAt = Date.now();

  // Lead scoring logic based on budget
  if (this.isModified('budget') || this.isNew) {
    if (this.budget > 20000000) {
      this.priority = 'High';
      this.score = 90;
    } else if (this.budget >= 10000000 && this.budget <= 20000000) {
      this.priority = 'Medium';
      this.score = 60;
    } else {
      this.priority = 'Low';
      this.score = 30;
    }

    // Bonus scoring factors
    if (this.source === 'Referral') this.score += 5;
    if (this.source === 'Walk-in') this.score += 3;
    if (this.status === 'Qualified') this.score += 5;
    if (this.status === 'Negotiation') this.score += 8;

    // Cap score at 100
    this.score = Math.min(this.score, 100);
  }
});

export default mongoose.models.Lead || mongoose.model('Lead', LeadSchema);
