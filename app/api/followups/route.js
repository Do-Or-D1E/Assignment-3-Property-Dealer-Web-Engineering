import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import FollowUp from '@/models/FollowUp';
import Lead from '@/models/Lead';
import Activity from '@/models/Activity';
import { authenticate } from '@/lib/middleware';

export async function GET(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    await dbConnect();

    let query = {};
    if (auth.user.role === 'agent') {
      query.agentId = auth.user.id;
    }

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter');

    if (filter === 'overdue') {
      query.status = 'Pending';
      query.dueDate = { $lt: new Date() };
    } else if (filter === 'today') {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const end = new Date(); end.setHours(23, 59, 59, 999);
      query.dueDate = { $gte: start, $lte: end };
      query.status = 'Pending';
    } else if (filter === 'upcoming') {
      query.dueDate = { $gt: new Date() };
      query.status = 'Pending';
    }

    const followups = await FollowUp.find(query)
      .populate('leadId', 'name email phone status priority')
      .populate('agentId', 'name email')
      .sort({ dueDate: 1 });

    // Also get stale leads (no activity for 7 days)
    const staleDate = new Date();
    staleDate.setDate(staleDate.getDate() - 7);
    let staleQuery = {
      lastActivityDate: { $lt: staleDate },
      status: { $nin: ['Closed Won', 'Closed Lost'] },
    };
    if (auth.user.role === 'agent') {
      staleQuery.assignedTo = auth.user.id;
    }
    const staleLeads = await Lead.find(staleQuery)
      .populate('assignedTo', 'name email')
      .sort({ lastActivityDate: 1 })
      .limit(10);

    return NextResponse.json({ success: true, followups, staleLeads });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    await dbConnect();
    const body = await request.json();
    if (!body.leadId || !body.dueDate) {
      return NextResponse.json({ error: 'Lead ID and due date are required' }, { status: 400 });
    }
    const lead = await Lead.findById(body.leadId);
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    const followup = await FollowUp.create({
      leadId: body.leadId,
      agentId: auth.user.id,
      dueDate: new Date(body.dueDate),
      notes: body.notes || '',
    });

    // Update lead follow-up date
    lead.followUpDate = new Date(body.dueDate);
    lead.lastActivityDate = Date.now();
    await lead.save();

    await Activity.create({
      leadId: body.leadId,
      action: 'follow_up_set',
      description: `Follow-up scheduled for ${new Date(body.dueDate).toLocaleDateString()}`,
      newValue: body.dueDate,
      performedBy: auth.user.id,
    });

    const populated = await FollowUp.findById(followup._id)
      .populate('leadId', 'name email phone status priority')
      .populate('agentId', 'name email');

    return NextResponse.json({ success: true, followup: populated }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
