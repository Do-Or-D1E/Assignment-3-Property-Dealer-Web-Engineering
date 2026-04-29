import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Lead from '@/models/Lead';
import User from '@/models/User';
import Activity from '@/models/Activity';
import { authenticate } from '@/lib/middleware';

export async function GET(request) {
  try {
    const auth = await authenticate(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    await dbConnect();

    const totalLeads = await Lead.countDocuments();
    const statusDistribution = await Lead.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const priorityDistribution = await Lead.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const sourceDistribution = await Lead.aggregate([
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const agentPerformance = await Lead.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          totalLeads: { $sum: 1 },
          closedWon: { $sum: { $cond: [{ $eq: ['$status', 'Closed Won'] }, 1, 0] } },
          closedLost: { $sum: { $cond: [{ $eq: ['$status', 'Closed Lost'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $in: ['$status', ['Contacted', 'Qualified', 'Negotiation']] }, 1, 0] } },
          newLeads: { $sum: { $cond: [{ $eq: ['$status', 'New'] }, 1, 0] } },
          totalBudget: { $sum: '$budget' },
          avgScore: { $avg: '$score' },
        },
      },
      {
        $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'agent' },
      },
      { $unwind: '$agent' },
      {
        $project: {
          agentName: '$agent.name',
          agentEmail: '$agent.email',
          totalLeads: 1,
          closedWon: 1,
          closedLost: 1,
          inProgress: 1,
          newLeads: 1,
          totalBudget: 1,
          avgScore: { $round: ['$avgScore', 0] },
          conversionRate: {
            $round: [{ $multiply: [{ $cond: [{ $eq: ['$totalLeads', 0] }, 0, { $divide: ['$closedWon', '$totalLeads'] }] }, 100] }, 1],
          },
        },
      },
      { $sort: { closedWon: -1 } },
    ]);

    const recentLeads = await Lead.find()
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    const monthlyTrend = await Lead.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
          totalBudget: { $sum: '$budget' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]);

    const totalBudgetPipeline = await Lead.aggregate([
      { $group: { _id: null, total: { $sum: '$budget' } } },
    ]);
    const totalBudget = totalBudgetPipeline[0]?.total || 0;

    const unassignedLeads = await Lead.countDocuments({ assignedTo: null });
    const highPriorityUnassigned = await Lead.countDocuments({ priority: 'High', assignedTo: null });

    return NextResponse.json({
      success: true,
      analytics: {
        totalLeads,
        totalBudget,
        unassignedLeads,
        highPriorityUnassigned,
        statusDistribution,
        priorityDistribution,
        sourceDistribution,
        agentPerformance,
        recentLeads,
        monthlyTrend,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
