import { Router } from 'express';
import { z } from 'zod';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { HelpRequest } from '../models/HelpRequest.js';
import { Resource } from '../models/Resource.js';
import { CommunityEvent } from '../models/CommunityEvent.js';
import {
  callInterpretSearch,
  callMatchVolunteers,
  callParseRequest,
  callSuggestDescription,
  checkAiServiceHealth,
} from '../utils/aiClient.js';
import { approximateCoordinates, haversineDistanceKm } from '../utils/geo.js';

const router = Router();

const querySchema = z.object({
  query: z.string().trim().min(2).max(1000),
});

const suggestSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(80),
  notes: z.string().trim().max(500).optional(),
  language: z.string().trim().max(30).optional(),
});

// GET /api/v1/ai/health
router.get('/health', authenticate, async (_req, res) => {
  const health = await checkAiServiceHealth();
  res.json({ success: true, ...health });
});

// POST /api/v1/ai/parse-request
// Parses natural language (English, Hindi, Marathi) AND retrieves REAL matching records from MongoDB.
router.post(
  '/parse-request',
  authenticate,
  validateBody(querySchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { query } = req.body as z.infer<typeof querySchema>;
      const viewer = req.user!;
      const parsed = await callParseRequest(query);

      const keywords = [
        ...parsed.requiredSkills,
        ...query
          .split(/\s+/)
          .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
          .filter((w) => w.length > 2),
      ].slice(0, 6);

      const regexPattern = keywords.length ? keywords.join('|') : parsed.category;

      // Retrieve ONLY real records from MongoDB
      const [volunteers, resources, events, requests] = await Promise.all([
        User.find({
          _id: { $ne: viewer._id },
          accountStatus: 'active',
          'availability.discoveryEnabled': true,
          $or: [
            { skills: { $regex: regexPattern, $options: 'i' } },
            { 'availability.categories': parsed.category },
            { bio: { $regex: regexPattern, $options: 'i' } },
          ],
        }).limit(5),
        Resource.find({
          status: { $in: ['Available', 'Requested'] },
          $or: [
            { title: { $regex: regexPattern, $options: 'i' } },
            { description: { $regex: regexPattern, $options: 'i' } },
            { category: { $regex: regexPattern, $options: 'i' } },
          ],
        }).limit(5),
        CommunityEvent.find({
          status: { $in: ['Upcoming', 'Ongoing'] },
          $or: [
            { title: { $regex: regexPattern, $options: 'i' } },
            { description: { $regex: regexPattern, $options: 'i' } },
            { category: { $regex: regexPattern, $options: 'i' } },
          ],
        }).limit(5),
        HelpRequest.find({
          status: { $in: ['Open', 'Matching'] },
          $or: [
            { title: { $regex: regexPattern, $options: 'i' } },
            { category: parsed.category },
          ],
        }).limit(5),
      ]);

      res.json({
        success: true,
        parsed,
        draftRequest:
          parsed.intent === 'help_request'
            ? {
                title: parsed.title,
                description: parsed.description,
                category: parsed.category,
                urgency: parsed.urgency,
                requiredSkills: parsed.requiredSkills,
                preferredLanguages: parsed.preferredLanguages,
              }
            : null,
        results: {
          volunteers: volunteers.map((v) => ({
            id: v._id.toString(),
            name: v.name,
            skills: v.skills,
            languages: v.languages,
            availability: v.availability,
            areaName: v.location.areaName || 'Local Neighbourhood',
            distanceKm: haversineDistanceKm(viewer.location.coordinates, v.location.coordinates),
          })),
          resources: resources.map((r) => ({
            id: r._id.toString(),
            title: r.title,
            category: r.category,
            exchangeType: r.exchangeType,
            status: r.status,
            areaName: r.location.areaName || 'Local Neighbourhood',
            coordinates: approximateCoordinates(r.location.coordinates),
          })),
          events: events.map((ev) => ({
            id: ev._id.toString(),
            title: ev.title,
            category: ev.category,
            date: ev.date,
            startTime: ev.startTime,
            areaName: ev.location.areaName || 'Community Space',
          })),
          requests: requests.map((reqDoc) => ({
            id: reqDoc._id.toString(),
            title: reqDoc.title,
            category: reqDoc.category,
            urgency: reqDoc.urgency,
            status: reqDoc.status,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/ai/interpret-search
router.post(
  '/interpret-search',
  authenticate,
  validateBody(querySchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { query } = req.body as z.infer<typeof querySchema>;
      const interpretation = await callInterpretSearch(query);
      res.json({ success: true, ...interpretation });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/ai/suggest-description
router.post(
  '/suggest-description',
  authenticate,
  validateBody(suggestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = req.body as z.infer<typeof suggestSchema>;
      const suggestion = await callSuggestDescription(body);
      res.json({ success: true, ...suggestion });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/ai/match-volunteers
router.post('/match-volunteers', authenticate, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { requestId } = req.body as { requestId?: string };
    if (!requestId) {
      res.status(400).json({
        success: false,
        message: 'requestId is required',
        code: 'BAD_REQUEST',
        requestId: req.requestId || 'unknown',
      });
      return;
    }

    const helpRequest = await HelpRequest.findById(requestId);
    if (!helpRequest) {
      res.status(404).json({
        success: false,
        message: 'Help request not found',
        code: 'NOT_FOUND',
        requestId: req.requestId || 'unknown',
      });
      return;
    }

    const volunteers = await User.find({
      _id: { $ne: helpRequest.createdBy },
      accountStatus: 'active',
      'availability.discoveryEnabled': true,
    }).limit(100);

    const { matches, mode } = await callMatchVolunteers(
      {
        id: helpRequest._id.toString(),
        title: helpRequest.title,
        description: helpRequest.description,
        category: helpRequest.category,
        preferredDate: helpRequest.preferredDate,
        preferredTime: helpRequest.preferredTime,
        requiredSkills: helpRequest.requiredSkills,
        preferredLanguages: helpRequest.preferredLanguages,
        serviceRadiusKm: helpRequest.serviceRadiusKm,
        coordinates: helpRequest.location.coordinates,
      },
      volunteers.map((v) => ({
        id: v._id.toString(),
        name: v.name,
        bio: v.bio,
        profileImage: v.profileImage,
        skills: v.skills,
        interests: v.interests,
        languages: v.languages,
        availability: v.availability,
        serviceRadiusKm: v.serviceRadiusKm,
        coordinates: v.location.coordinates,
        areaName: v.location.areaName || 'Local Neighbourhood',
        accountStatus: v.accountStatus,
        preferredLanguage: v.preferences?.preferredLanguage,
      }))
    );

    res.json({ success: true, mode, matches });
  } catch (err) {
    next(err);
  }
});

export default router;
