import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Lead from '@/models/Lead';
import Activity from '@/models/Activity';
import Notification from '@/models/Notification';
import User from '@/models/User';
import { authenticate, rateLimit } from '@/lib/middleware';
import { sendLeadAssignmentEmail } from '@/lib/email';

const limiter = rateLimit({ windowMs: 60000, maxRequests: 50 });

// GET single lead
export async function GET(request, { params }) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    await dbConnect();
    const { id } = await params;
    const lead = await Lead.findById(id)
      .populate('assignedTo', 'name email phone')
      .populate('createdBy', 'name email');
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    // Agents can only view their assigned leads
    if (auth.user.role === 'agent' && lead.assignedTo?._id?.toString() !== auth.user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    const activities = await Activity.find({ leadId: id })
      .populate('performedBy', 'name email')
      .sort({ createdAt: -1 });
    return NextResponse.json({ success: true, lead, activities });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// UPDATE lead
export async function PUT(request, { params }) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const limitCheck = limiter(auth.user.id, auth.user.role);
    if (limitCheck) return NextResponse.json({ error: limitCheck.error }, { status: limitCheck.status });

    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const lead = await Lead.findById(id);
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    // Agents can only update their assigned leads
    if (auth.user.role === 'agent' && lead.assignedTo?.toString() !== auth.user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const previousStatus = lead.status;
    const previousAssignedTo = lead.assignedTo?.toString();
    const previousNotes = lead.notes;

    // Handle assignment
    if (body.assignedTo !== undefined && body.assignedTo !== previousAssignedTo) {
      if (auth.user.role !== 'admin') {
        return NextResponse.json({ error: 'Only admins can assign leads' }, { status: 403 });
      }
      const isReassign = previousAssignedTo != null;
      const agent = body.assignedTo ? await User.findById(body.assignedTo) : null;

      await Activity.create({
        leadId: id,
        action: isReassign ? 'reassigned' : 'assigned',
        description: `Lead ${isReassign ? 'reassigned' : 'assigned'} to ${agent ? agent.name : 'unassigned'}`,
        previousValue: previousAssignedTo || 'Unassigned',
        newValue: agent ? agent.name : 'Unassigned',
        performedBy: auth.user.id,
      });

      if (agent) {
        await Notification.create({
          userId: agent._id,
          type: isReassign ? 'lead_reassigned' : 'lead_assigned',
          title: isReassign ? 'Lead Reassigned to You' : 'New Lead Assigned',
          message: `Lead "${lead.name}" has been ${isReassign ? 'reassigned' : 'assigned'} to you.`,
          leadId: lead._id,
        });
        sendLeadAssignmentEmail(lead, agent).catch(console.error);
      }
    }

    if (body.status && body.status !== previousStatus) {
      await Activity.create({
        leadId: id,
        action: 'status_updated',
        description: `Status changed from "${previousStatus}" to "${body.status}"`,
        previousValue: previousStatus,
        newValue: body.status,
        performedBy: auth.user.id,
      });
    }

    if (body.notes !== undefined && body.notes !== previousNotes) {
      await Activity.create({
        leadId: id,
        action: 'notes_updated',
        description: 'Notes were updated',
        previousValue: previousNotes || '',
        newValue: body.notes,
        performedBy: auth.user.id,
      });
    }

    // Update fields
    Object.keys(body).forEach(key => { lead[key] = body[key]; });
    lead.lastActivityDate = Date.now();
    await lead.save();

    const updatedLead = await Lead.findById(id)
      .populate('assignedTo', 'name email phone')
      .populate('createdBy', 'name email');

    return NextResponse.json({ success: true, lead: updatedLead });
  } catch (error) {
    console.error('Update lead error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

// DELETE lead
export async function DELETE(request, { params }) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can delete leads' }, { status: 403 });
    }
    await dbConnect();
    const { id } = await params;
    const lead = await Lead.findById(id);
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    await Activity.create({
      leadId: id,
      action: 'lead_deleted',
      description: `Lead "${lead.name}" was deleted`,
      performedBy: auth.user.id,
    });
    await Lead.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: 'Lead deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
