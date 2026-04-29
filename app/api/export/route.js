import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Lead from '@/models/Lead';
import { authenticate } from '@/lib/middleware';

export async function GET(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'json';

    let query = {};
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    if (status && status !== 'all') query.status = status;
    if (priority && priority !== 'all') query.priority = priority;

    const leads = await Lead.find(query)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    // Return as JSON (client will convert to Excel/PDF)
    const exportData = leads.map(lead => ({
      Name: lead.name,
      Email: lead.email,
      Phone: lead.phone,
      'Property Interest': lead.propertyInterest,
      Budget: lead.budget,
      Status: lead.status,
      Priority: lead.priority,
      Score: lead.score,
      Source: lead.source,
      'Assigned To': lead.assignedTo?.name || 'Unassigned',
      'Created At': new Date(lead.createdAt).toLocaleDateString(),
      Notes: lead.notes || '',
    }));

    return NextResponse.json({ success: true, data: exportData, total: exportData.length });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
