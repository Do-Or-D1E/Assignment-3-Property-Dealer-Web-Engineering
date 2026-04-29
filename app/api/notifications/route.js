import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Notification from '@/models/Notification';
import { authenticate } from '@/lib/middleware';

export async function GET(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    await dbConnect();
    const notifications = await Notification.find({ userId: auth.user.id })
      .sort({ createdAt: -1 })
      .limit(20);
    const unreadCount = await Notification.countDocuments({ userId: auth.user.id, isRead: false });
    return NextResponse.json({ success: true, notifications, unreadCount });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Mark notifications as read
export async function PUT(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    await dbConnect();
    await Notification.updateMany({ userId: auth.user.id, isRead: false }, { isRead: true });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
