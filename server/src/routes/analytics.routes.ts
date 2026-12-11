import { Router } from 'express';
import { User } from '../models/User.js';
import { HelpRequest } from '../models/HelpRequest.js';
import { VolunteerApplication } from '../models/VolunteerApplication.js';
import { Resource } from '../models/Resource.js';
import { ResourceRequest } from '../models/ResourceRequest.js';
import { CommunityEvent } from '../models/CommunityEvent.js';
import { Notification } from '../models/Notification.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { haversineDistanceKm } from '../utils/geo.js';

const router = Router();

// GET /api/v1/analytics/dashboard (Personalized user dashboard data from MongoDB)
router.get('/dashboard', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = req.user!;
    const userId = user._id;

    // Profile completion score
    const checks = [
      Boolean(user.name),
      Boolean(user.bio),
      user.skills.length > 0,
      user.languages.length > 0,
      user.availability.days.length > 0,
      Boolean(user.location?.areaName),
    ];
    const profileCompletion = Math.round(
      (checks.filter(Boolean).length / checks.length) * 100
    );

    const [
      totalRequestsCreated,
      completedRequestsCount,
      activeVolunteerApps,
      myActiveRequests,
      nearbyRequestsRaw,
      recommendedVolunteersRaw,
      recentResources,
      upcomingEvents,
      recentNotifications,
    ] = await Promise.all([
      HelpRequest.countDocuments({ createdBy: userId }),
      HelpRequest.countDocuments({
        $or: [{ createdBy: userId }, { acceptedVolunteer: userId }],
        status: 'Completed',
      }),
      VolunteerApplication.countDocuments({ volunteerId: userId, status: 'Pending' }),
      HelpRequest.find({
        createdBy: userId,
        status: { $in: ['Open', 'Matching', 'Accepted', 'In Progress'] },
      })
        .sort({ createdAt: -1 })
        .limit(5),
      HelpRequest.find({
        createdBy: { $ne: userId },
        status: { $in: ['Open', 'Matching'] },
      })
        .populate('createdBy', 'name profileImage')
        .sort({ createdAt: -1 })
        .limit(8),
      User.find({
        _id: { $ne: userId },
        accountStatus: 'active',
        'availability.discoveryEnabled': true,
      })
        .select('name bio profileImage skills languages availability location')
        .limit(6),
      Resource.find({ status: 'Available' })
        .populate('owner', 'name')
        .sort({ createdAt: -1 })
        .limit(4),
      CommunityEvent.find({ status: { $in: ['Upcoming', 'Ongoing'] } })
        .populate('organizer', 'name')
        .sort({ date: 1 })
        .limit(4),
      Notification.find({ userId }).sort({ createdAt: -1 }).limit(5),
    ]);

    const nearbyOpportunities = nearbyRequestsRaw.map((r) => {
      const obj = r.toObject();
      return {
        ...obj,
        id: obj._id.toString(),
        distanceKm: haversineDistanceKm(user.location.coordinates, obj.location.coordinates),
      };
    });

    const recommendedVolunteers = recommendedVolunteersRaw.map((v) => ({
      id: v._id.toString(),
      name: v.name,
      bio: v.bio,
      profileImage: v.profileImage,
      skills: v.skills,
      languages: v.languages,
      areaName: v.location.areaName || 'Local Neighbourhood',
      distanceKm: haversineDistanceKm(user.location.coordinates, v.location.coordinates),
    }));

    res.json({
      success: true,
      dashboard: {
        profileCompletion,
        stats: {
          totalRequestsCreated,
          completedRequestsCount,
          activeVolunteerApps,
          activeAssistanceRequests: myActiveRequests.length,
        },
        myActiveRequests,
        nearbyOpportunities,
        recommendedVolunteers,
        recentResources,
        upcomingEvents,
        recentNotifications,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/analytics/community (Platform-wide live MongoDB analytics)
router.get('/community', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { days = '30' } = req.query as { days?: string };
    const dayCount = Math.min(Math.max(Number(days) || 30, 7), 365);
    const sinceDate = new Date(Date.now() - dayCount * 24 * 60 * 60 * 1000);

    const [
      totalMembers,
      activeVolunteers,
      requestsCreated,
      requestsCompleted,
      openUnfulfilledRequests,
      resourcesShared,
      resourceExchangesCompleted,
      totalEvents,
      eventsList,
      requestsInRange,
      categoryAgg,
      resourceTrendAgg,
    ] = await Promise.all([
      User.countDocuments({ accountStatus: 'active' }),
      User.countDocuments({
        accountStatus: 'active',
        'availability.discoveryEnabled': true,
      }),
      HelpRequest.countDocuments({ createdAt: { $gte: sinceDate } }),
      HelpRequest.countDocuments({ status: 'Completed', createdAt: { $gte: sinceDate } }),
      HelpRequest.countDocuments({ status: { $in: ['Open', 'Matching'] } }),
      Resource.countDocuments({ createdAt: { $gte: sinceDate } }),
      ResourceRequest.countDocuments({
        status: { $in: ['Completed', 'Returned'] },
        createdAt: { $gte: sinceDate },
      }),
      CommunityEvent.countDocuments({ createdAt: { $gte: sinceDate } }),
      CommunityEvent.find({ createdAt: { $gte: sinceDate } }).select('title participants capacity date'),
      HelpRequest.find({ createdAt: { $gte: sinceDate } }).select('createdAt status completedAt'),
      HelpRequest.aggregate([
        { $match: { createdAt: { $gte: sinceDate } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Resource.aggregate([
        { $match: { createdAt: { $gte: sinceDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const fulfillmentRate =
      requestsCreated > 0 ? Math.round((requestsCompleted / requestsCreated) * 100) : 0;

    // Average completion hours for completed requests
    const completedWithTimes = requestsInRange.filter((r) => r.completedAt);
    const avgResolutionHours =
      completedWithTimes.length > 0
        ? Number(
            (
              completedWithTimes.reduce((acc, r) => {
                const diffMs =
                  new Date(r.completedAt!).getTime() - new Date(r.createdAt).getTime();
                return acc + Math.max(diffMs, 0) / (1000 * 60 * 60);
              }, 0) / completedWithTimes.length
            ).toFixed(1)
          )
        : 0;

    // Repeat participation: users with >= 2 completed requests or event registrations
    const repeatHelpersAgg = await VolunteerApplication.aggregate([
      { $match: { status: 'Accepted' } },
      { $group: { _id: '$volunteerId', total: { $sum: 1 } } },
      { $match: { total: { $gte: 2 } } },
      { $count: 'count' },
    ]);
    const repeatParticipationCount = repeatHelpersAgg[0]?.count || 0;

    const totalEventParticipation = eventsList.reduce(
      (sum, ev) => sum + (ev.participants?.length || 0),
      0
    );

    // Group requests over time by date
    const timelineMap = new Map<string, { date: string; created: number; completed: number }>();
    for (const r of requestsInRange) {
      const dateKey = new Date(r.createdAt).toISOString().slice(0, 10);
      const entry = timelineMap.get(dateKey) || { date: dateKey, created: 0, completed: 0 };
      entry.created += 1;
      if (r.status === 'Completed') entry.completed += 1;
      timelineMap.set(dateKey, entry);
    }

    res.json({
      success: true,
      rangeDays: dayCount,
      metrics: {
        totalMembers,
        activeVolunteers,
        requestsCreated,
        requestsCompleted,
        fulfillmentRate,
        avgResolutionHours,
        resourcesShared,
        resourceExchangesCompleted,
        totalEvents,
        totalEventParticipation,
        repeatParticipationCount,
        unfulfilledNeeds: openUnfulfilledRequests,
      },
      charts: {
        requestsOverTime: [...timelineMap.values()].sort((a, b) =>
          a.date.localeCompare(b.date)
        ),
        categoryDistribution: categoryAgg.map((c) => ({
          category: c._id,
          count: c.count,
        })),
        resourceTrends: resourceTrendAgg.map((r) => ({
          date: r._id,
          count: r.count,
        })),
        eventParticipation: eventsList.map((ev) => ({
          title: ev.title.slice(0, 22),
          participants: ev.participants.length,
          capacity: ev.capacity,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
