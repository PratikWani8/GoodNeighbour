import { env } from '../config/env.js';
import {
  computeDeterministicMatches,
  type MatchCandidateInput,
  type MatchRequestInput,
  type MatchResultItem,
} from './matchingFallback.js';

const AI_TIMEOUT_MS = 6500;

async function postToAiService<T>(path: string, body: unknown): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

    const res = await fetch(`${env.aiServiceUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function checkAiServiceHealth(): Promise<{
  available: boolean;
  provider?: string;
  mode: string;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${env.aiServiceUrl}/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { available: false, mode: 'deterministic-fallback' };
    }
    const data = (await res.json()) as { status?: string; provider?: string };
    return {
      available: data.status === 'ok',
      provider: data.provider,
      mode: 'ai-service',
    };
  } catch {
    return { available: false, mode: 'deterministic-fallback' };
  }
}

export async function callMatchVolunteers(
  request: MatchRequestInput,
  candidates: MatchCandidateInput[]
): Promise<{ matches: MatchResultItem[]; mode: 'ai-service' | 'deterministic-fallback' }> {
  const aiResult = await postToAiService<{ matches: MatchResultItem[] }>('/match-volunteers', {
    request,
    candidates,
  });

  if (aiResult?.matches) {
    return {
      matches: aiResult.matches.map((m) => ({ ...m, source: 'ai-service' })),
      mode: 'ai-service',
    };
  }

  return {
    matches: computeDeterministicMatches(request, candidates),
    mode: 'deterministic-fallback',
  };
}

export interface ParsedRequestPayload {
  title: string;
  description: string;
  category: string;
  urgency: 'low' | 'medium' | 'high';
  requiredSkills: string[];
  preferredLanguages: string[];
  detectedLanguage: 'en' | 'hi' | 'mr';
  intent: 'help_request' | 'volunteer_search' | 'resource_search' | 'event_search';
  reply: string;
  source: 'ai-service' | 'deterministic-fallback';
}

export function fallbackParseRequest(query: string): ParsedRequestPayload {
  const lower = query.toLowerCase();
  const isHindi = /[\u0900-\u097F]/.test(query) && (lower.includes('मुझे') || lower.includes('चाहिए') || lower.includes('मदद'));
  const isMarathi = /[\u0900-\u097F]/.test(query) && (lower.includes('मला') || lower.includes('हवी') || lower.includes('आहे'));
  const detectedLanguage: 'en' | 'hi' | 'mr' = isMarathi ? 'mr' : isHindi ? 'hi' : 'en';

  let intent: ParsedRequestPayload['intent'] = 'help_request';
  if (lower.includes('volunteer') || lower.includes('available')) {
    intent = 'volunteer_search';
  } else if (lower.includes('donate') || lower.includes('borrow') || lower.includes('lend') || lower.includes('book') || lower.includes('tool')) {
    intent = 'resource_search';
  } else if (lower.includes('event') || lower.includes('cleanup') || lower.includes('workshop')) {
    intent = 'event_search';
  }

  let category = 'Community Support';
  const requiredSkills: string[] = [];
  if (lower.includes('math') || lower.includes('गणित') || lower.includes('teach') || lower.includes('tutor')) {
    category = 'Education and Tutoring';
    requiredSkills.push('Mathematics', 'Tutoring');
  } else if (lower.includes('grocer') || lower.includes('किराणा') || lower.includes('medicine') || lower.includes('shop')) {
    category = 'Grocery and Essentials';
    requiredSkills.push('Errands', 'Grocery Delivery');
  } else if (lower.includes('elder') || lower.includes('senior')) {
    category = 'Elderly Assistance';
    requiredSkills.push('Senior Care');
  } else if (lower.includes('repair') || lower.includes('fix') || lower.includes('clean') || lower.includes('drill')) {
    category = 'Household Support';
    requiredSkills.push('Handyman', 'Household Repair');
  } else if (lower.includes('ride') || lower.includes('transport') || lower.includes('hospital')) {
    category = 'Transportation Accompaniment';
    requiredSkills.push('Accompaniment');
  }

  const preferredLanguages =
    detectedLanguage === 'hi'
      ? ['Hindi', 'English']
      : detectedLanguage === 'mr'
        ? ['Marathi', 'English']
        : ['English'];

  const replyMap = {
    en: `I understood your query under "${category}". Review the real local matches or confirm the request draft below.`,
    hi: `मैंने आपका अनुरोध "${category}" श्रेणी में समझा है। नीचे वास्तविक स्थानीय मिलान देखें या अनुरोध की पुष्टि करें।`,
    mr: `मी तुमची विनंती "${category}" प्रकारात समजून घेतली आहे. खालील वास्तविक स्थानिक पर्याय पहा किंवा विनंतीची खात्री करा.`,
  };

  return {
    title: query.trim().slice(0, 90) || 'Community Assistance Request',
    description: query.trim(),
    category,
    urgency: lower.includes('urgent') || lower.includes('today') ? 'high' : 'medium',
    requiredSkills,
    preferredLanguages,
    detectedLanguage,
    intent,
    reply: replyMap[detectedLanguage],
    source: 'deterministic-fallback',
  };
}

export async function callParseRequest(query: string): Promise<ParsedRequestPayload> {
  const aiResult = await postToAiService<ParsedRequestPayload>('/parse-request', { query });
  if (aiResult?.category && aiResult?.reply) {
    return { ...aiResult, source: 'ai-service' };
  }
  return fallbackParseRequest(query);
}

export async function callInterpretSearch(query: string): Promise<{
  keywords: string[];
  category?: string;
  targetType: 'all' | 'requests' | 'volunteers' | 'resources' | 'events';
  source: 'ai-service' | 'deterministic-fallback';
}> {
  const aiResult = await postToAiService<{
    keywords: string[];
    category?: string;
    targetType: 'all' | 'requests' | 'volunteers' | 'resources' | 'events';
  }>('/interpret-search', { query });

  if (aiResult?.keywords) {
    return { ...aiResult, source: 'ai-service' };
  }

  const parsed = fallbackParseRequest(query);
  const keywords = query
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((w) => w.length > 2);

  return {
    keywords,
    category: parsed.category,
    targetType:
      parsed.intent === 'volunteer_search'
        ? 'volunteers'
        : parsed.intent === 'resource_search'
          ? 'resources'
          : parsed.intent === 'event_search'
            ? 'events'
            : 'requests',
    source: 'deterministic-fallback',
  };
}

export async function callSuggestDescription(params: {
  title: string;
  category: string;
  notes?: string;
  language?: string;
}): Promise<{ description: string; suggestedSkills: string[]; source: string }> {
  const aiResult = await postToAiService<{
    description: string;
    suggestedSkills: string[];
  }>('/suggest-description', params);

  if (aiResult?.description) {
    return { ...aiResult, source: 'ai-service' };
  }

  return {
    description: `Looking for friendly neighbourhood support with "${params.title}" (${params.category}). ${
      params.notes ? `Details: ${params.notes}. ` : ''
    }Flexible to coordinate a convenient, safe time together.`,
    suggestedSkills: [params.category.split(' ')[0]],
    source: 'deterministic-fallback',
  };
}
