import { haversineDistanceKm } from './geo.js';

export interface MatchCandidateInput {
  id: string;
  name: string;
  bio: string;
  profileImage: string;
  skills: string[];
  interests: string[];
  languages: string[];
  availability: {
    days: string[];
    timeSlots: string[];
    categories: string[];
    discoveryEnabled: boolean;
  };
  serviceRadiusKm: number;
  coordinates: [number, number];
  areaName: string;
  accountStatus: string;
  preferredLanguage?: string;
}

export interface MatchRequestInput {
  id: string;
  title: string;
  description: string;
  category: string;
  preferredDate: string;
  preferredTime: string;
  requiredSkills: string[];
  preferredLanguages: string[];
  serviceRadiusKm: number;
  coordinates: [number, number];
}

export interface MatchResultItem {
  volunteerId: string;
  name: string;
  bio: string;
  profileImage: string;
  skills: string[];
  languages: string[];
  availability: {
    days: string[];
    timeSlots: string[];
    categories: string[];
  };
  areaName: string;
  distanceKm: number;
  matchScore: number;
  breakdown: {
    skillFit: number;
    availabilityFit: number;
    distanceFit: number;
    languageFit: number;
    preferenceFit: number;
  };
  explanation: string;
  source: 'ai-service' | 'deterministic-fallback';
}

function getDayNameFromDate(dateStr: string): string | null {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

function normalizeTimeSlot(timeStr: string): string {
  const lower = timeStr.toLowerCase();
  if (lower.includes('morning') || /\b(7|8|9|10|11)\s*(am)?\b/.test(lower)) return 'Morning';
  if (lower.includes('afternoon') || /\b(12|1|2|3|4)\s*(pm)?\b/.test(lower)) return 'Afternoon';
  if (lower.includes('evening') || /\b(5|6|7|8|9)\s*(pm)?\b/.test(lower)) return 'Evening';
  return lower;
}

function normalizeTokenSet(items: string[]): Set<string> {
  return new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean));
}

/**
 * Deterministic, auditable volunteer matching fallback:
 * Match Score = 35% Skill + 25% Availability + 20% Distance + 10% Language + 10% Preference
 */
export function computeDeterministicMatches(
  request: MatchRequestInput,
  candidates: MatchCandidateInput[]
): MatchResultItem[] {
  const reqSkills = normalizeTokenSet(request.requiredSkills);
  const reqLanguages = normalizeTokenSet(
    request.preferredLanguages.length ? request.preferredLanguages : ['English']
  );
  const reqDay = getDayNameFromDate(request.preferredDate);
  const reqSlot = normalizeTimeSlot(request.preferredTime);
  const reqCategoryLower = request.category.toLowerCase();

  const results: MatchResultItem[] = [];

  for (const vol of candidates) {
    // Hard eligibility filters
    if (vol.accountStatus !== 'active') continue;
    if (!vol.availability.discoveryEnabled) continue;

    const distanceKm = haversineDistanceKm(request.coordinates, vol.coordinates);
    const maxRadius = Math.min(vol.serviceRadiusKm || 5, request.serviceRadiusKm || 10);
    if (distanceKm > Math.max(vol.serviceRadiusKm || 5, request.serviceRadiusKm || 5)) {
      continue;
    }

    const volSkills = normalizeTokenSet(vol.skills);
    const volCategories = normalizeTokenSet(vol.availability.categories);
    const volInterests = normalizeTokenSet(vol.interests);
    const volLanguages = normalizeTokenSet(vol.languages);
    const volDays = normalizeTokenSet(vol.availability.days);
    const volSlots = normalizeTokenSet(vol.availability.timeSlots);

    // Compatible skills or categories check
    let matchedSkillsCount = 0;
    for (const s of reqSkills) {
      if (volSkills.has(s) || [...volSkills].some((vs) => vs.includes(s) || s.includes(vs))) {
        matchedSkillsCount += 1;
      }
    }
    const categoryMatch =
      volCategories.has(reqCategoryLower) ||
      [...volSkills, ...volInterests].some((t) => reqCategoryLower.includes(t) || t.includes(reqCategoryLower.split(' ')[0]));

    if (reqSkills.size > 0 && matchedSkillsCount === 0 && !categoryMatch) {
      continue;
    }

    // Availability hard filter (if volunteer specifies days & slots)
    const dayMatches =
      !reqDay || volDays.size === 0 || volDays.has(reqDay.toLowerCase()) || volDays.has('flexible');
    const slotMatches =
      volSlots.size === 0 ||
      volSlots.has(reqSlot.toLowerCase()) ||
      volSlots.has('flexible') ||
      [...volSlots].some((slot) => reqSlot.toLowerCase().includes(slot));

    if (!dayMatches && !slotMatches) {
      continue;
    }

    // Subscores 0..100
    const skillFit =
      reqSkills.size > 0
        ? Math.min(100, Math.round((matchedSkillsCount / reqSkills.size) * 85 + (categoryMatch ? 15 : 0)))
        : categoryMatch
          ? 90
          : 60;

    const availabilityFit =
      dayMatches && slotMatches ? 100 : dayMatches || slotMatches ? 65 : 20;

    const radiusCeiling = Math.max(maxRadius, 1);
    const distanceFit = Math.max(
      0,
      Math.min(100, Math.round((1 - distanceKm / (radiusCeiling + 2)) * 100))
    );

    let matchedLangs = 0;
    for (const lang of reqLanguages) {
      if (volLanguages.has(lang)) matchedLangs += 1;
    }
    const languageFit =
      reqLanguages.size > 0 ? Math.round((matchedLangs / reqLanguages.size) * 100) : 100;

    const preferenceFit =
      (categoryMatch ? 55 : 25) +
      (vol.preferredLanguage && reqLanguages.has(vol.preferredLanguage.toLowerCase()) ? 25 : 15) +
      (volInterests.size > 0 ? 20 : 10);

    const total = Math.round(
      skillFit * 0.35 +
        availabilityFit * 0.25 +
        distanceFit * 0.2 +
        languageFit * 0.1 +
        Math.min(100, preferenceFit) * 0.1
    );

    const reasons: string[] = [];
    if (skillFit >= 70) reasons.push('strong skill and category alignment');
    if (languageFit >= 80) reasons.push(`speaks ${vol.languages.join(', ')}`);
    if (availabilityFit >= 80) reasons.push('available during your requested window');
    reasons.push(`approx. ${distanceKm} km away`);

    results.push({
      volunteerId: vol.id,
      name: vol.name,
      bio: vol.bio,
      profileImage: vol.profileImage,
      skills: vol.skills,
      languages: vol.languages,
      availability: {
        days: vol.availability.days,
        timeSlots: vol.availability.timeSlots,
        categories: vol.availability.categories,
      },
      areaName: vol.areaName,
      distanceKm,
      matchScore: Math.min(100, Math.max(0, total)),
      breakdown: {
        skillFit,
        availabilityFit,
        distanceFit,
        languageFit,
        preferenceFit: Math.min(100, preferenceFit),
      },
      explanation: `Recommended based on ${reasons.join(', ')}.`,
      source: 'deterministic-fallback',
    });
  }

  return results.sort((a, b) => b.matchScore - a.matchScore);
}
