import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Notification from '@/models/Notification';
import Lead from '@/models/Lead';
import { authenticate } from '@/lib/middleware';

// Polling endpoint for real-time updates
export async function GET(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const since = searchParams.get('since');
    const sinceDate = since ? new Date(since) : new Date(Date.now() - 30000);

    // Get new notifications since last poll
    const newNotifications = await Notification.find({
      userId: auth.user.id,
      createdAt: { $gt: sinceDate },
    }).sort({ createdAt: -1 });

    // Get recently updated leads
    let leadQuery = { updatedAt: { $gt: sinceDate } };
    if (auth.user.role === 'agent') {
      leadQuery.assignedTo = auth.user.id;
    }
    const updatedLeads = await Lead.find(leadQuery)
      .populate('assignedTo', 'name email')
      .sort({ updatedAt: -1 })
      .limit(10);

    const unreadCount = await Notification.countDocuments({
      userId: auth.user.id,
      isRead: false,
    });

    return NextResponse.json({
      success: true,
      notifications: newNotifications,
      updatedLeads,
      unreadCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
