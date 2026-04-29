import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import FollowUp from '@/models/FollowUp';
import { authenticate } from '@/lib/middleware';

export async function PUT(request, { params }) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const followup = await FollowUp.findById(id);
    if (!followup) return NextResponse.json({ error: 'Follow-up not found' }, { status: 404 });
    if (auth.user.role === 'agent' && followup.agentId.toString() !== auth.user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    if (body.status === 'Completed') {
      followup.status = 'Completed';
      followup.completedAt = Date.now();
    }
    if (body.notes) followup.notes = body.notes;
    if (body.dueDate) followup.dueDate = new Date(body.dueDate);
    await followup.save();
    return NextResponse.json({ success: true, followup });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
