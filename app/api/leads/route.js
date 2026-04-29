import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Lead from '@/models/Lead';
import Activity from '@/models/Activity';
import Notification from '@/models/Notification';
import User from '@/models/User';
import { authenticate, rateLimit, validateBody, leadValidationSchema } from '@/lib/middleware';
import { sendNewLeadEmail } from '@/lib/email';

const limiter = rateLimit({ windowMs: 60000, maxRequests: 50 });

// GET all leads (Admin sees all, Agent sees only assigned)
export async function GET(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const limitCheck = limiter(auth.user.id, auth.user.role);
    if (limitCheck) return NextResponse.json({ error: limitCheck.error }, { status: limitCheck.status });

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    let query = {};

    // Role-based filtering: agents only see assigned leads
    if (auth.user.role === 'agent') {
      query.assignedTo = auth.user.id;
    }

    if (status && status !== 'all') query.status = status;
    if (priority && priority !== 'all') query.priority = priority;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { propertyInterest: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Lead.countDocuments(query);
    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({
      success: true,
      leads,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Get leads error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// CREATE new lead
export async function POST(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const limitCheck = limiter(auth.user.id, auth.user.role);
    if (limitCheck) return NextResponse.json({ error: limitCheck.error }, { status: limitCheck.status });

    await dbConnect();
    const body = await request.json();

    const validate = validateBody(leadValidationSchema);
    const validationErrors = await validate(body);
    if (validationErrors) {
      return NextResponse.json({ error: 'Validation failed', details: validationErrors.errors }, { status: 400 });
    }

    const lead = new Lead({
      ...body,
      createdBy: auth.user.id,
    });
    await lead.save();

    // Create activity log
    await Activity.create({
      leadId: lead._id,
      action: 'lead_created',
      description: `Lead "${lead.name}" was created`,
      newValue: JSON.stringify({ name: lead.name, budget: lead.budget, priority: lead.priority }),
      performedBy: auth.user.id,
    });

    // Get all admin users for notifications
    const admins = await User.find({ role: 'admin' });
    for (const admin of admins) {
      await Notification.create({
        userId: admin._id,
        type: 'lead_created',
        title: 'New Lead Created',
        message: `New ${lead.priority} priority lead: ${lead.name} (Budget: PKR ${(lead.budget / 1000000).toFixed(1)}M)`,
        leadId: lead._id,
      });
      // Send email notification
      sendNewLeadEmail(lead, admin.email).catch(console.error);
    }

    const populatedLead = await Lead.findById(lead._id)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    return NextResponse.json({ success: true, lead: populatedLead }, { status: 201 });
  } catch (error) {
    console.error('Create lead error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
