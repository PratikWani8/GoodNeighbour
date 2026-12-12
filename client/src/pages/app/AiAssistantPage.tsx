import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, Send, Mic, Sparkles, CheckCircle2, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';

interface ParsedAssistantResponse {
  parsed: {
    title: string;
    description: string;
    category: string;
    urgency: 'low' | 'medium' | 'high';
    requiredSkills: string[];
    preferredLanguages: string[];
    detectedLanguage: 'en' | 'hi' | 'mr';
    intent: string;
    reply: string;
    source: string;
  };
  draftRequest: {
    title: string;
    description: string;
    category: string;
    urgency: 'low' | 'medium' | 'high';
    requiredSkills: string[];
    preferredLanguages: string[];
  } | null;
  results: {
    volunteers: Array<{ id: string; name: string; skills: string[]; languages: string[]; areaName: string; distanceKm: number }>;
    resources: Array<{ id: string; title: string; category: string; exchangeType: string; status: string; areaName: string }>;
    events: Array<{ id: string; title: string; category: string; date: string; startTime: string; areaName: string }>;
    requests: Array<{ id: string; title: string; category: string; urgency: string; status: string }>;
  };
}

const SAMPLE_PROMPTS = [
  'Find someone nearby who can teach mathematics.',
  'I want to donate my old books.',
  'Show me available volunteers this weekend.',
  'मला किराणा सामान आणण्यासाठी मदत हवी आहे.',
  'मुझे गणित पढ़ाने के लिए किसी की मदद चाहिए।',
];

export const AiAssistantPage: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<ParsedAssistantResponse | null>(null);
  const [publishedId, setPublishedId] = useState<string | null>(null);

  const runAssistant = async (inputQuery: string) => {
    if (!inputQuery.trim()) return;
    setLoading(true);
    setError(null);
    setPublishedId(null);
    try {
      const res = await api.post<ParsedAssistantResponse>('/ai/parse-request', {
        query: inputQuery.trim(),
      });
      setResponse(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAssistant(query);
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void } })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; start: () => void } })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setError('Voice recognition is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuery(transcript);
        void runAssistant(transcript);
      }
    };
    recognition.start();
  };

  const handleConfirmPublish = async () => {
    if (!response?.draftRequest) return;
    setPublishing(true);
    setError(null);
    try {
      const res = await api.post<{ request: { id: string } }>('/requests', {
        ...response.draftRequest,
        preferredDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        preferredTime: 'Afternoon (4:00 PM)',
        serviceRadiusKm: 5,
      });
      setPublishedId(res.data.request.id);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <section className="rounded-3xl border border-[#F0E5DE] bg-white p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[#FF671A] text-white flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#171717]">
              Multilingual Community Assistant
            </h2>
            <p className="text-sm text-[#777777]">
              Ask naturally in English, Hindi, or Marathi. Results come directly from real community records in MongoDB—never invented.
            </p>
          </div>
        </div>

        {/* Example Query Chips */}
        <div className="flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuery(sample);
                void runAssistant(sample);
              }}
              className="rounded-full bg-[#FFF9F5] border border-[#F0E5DE] px-3.5 py-1.5 text-xs font-medium text-[#252525] hover:border-[#FF671A] hover:text-[#FF671A] transition-colors cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Describe what you need or want to share in English, हिंदी, or मराठी..."
            className="flex-1 rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-3 text-sm focus:border-[#FF671A] focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleVoiceInput}
              title="Voice Input"
              className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] px-4 py-3 text-[#252525] hover:border-[#FF671A] hover:text-[#FF671A] cursor-pointer"
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF671A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#E9560D] cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Ask Assistant
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}
      </section>

      {response && (
        <div className="space-y-6">
          {/* Assistant Reply & Confirmation Preview */}
          <section className="rounded-3xl border border-[#FF671A]/30 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E6] px-3 py-1 text-xs font-bold text-[#FF671A]">
                <Sparkles className="w-3.5 h-3.5" />
                {response.parsed.category} · Language: {response.parsed.detectedLanguage.toUpperCase()}
              </span>
              <span className="text-[11px] text-[#777777]">Source: {response.parsed.source}</span>
            </div>

            <p className="text-sm sm:text-base text-[#171717] font-medium">{response.parsed.reply}</p>

            {response.draftRequest && (
              <div className="rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FF671A]">
                    Request Draft Preview (Confirm Before Publishing)
                  </span>
                  <span className="text-xs text-[#777777]">
                    Urgency: {response.draftRequest.urgency}
                  </span>
                </div>
                <p className="font-display font-bold text-base text-[#171717]">
                  {response.draftRequest.title}
                </p>
                <p className="text-xs text-[#252525]">{response.draftRequest.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {response.draftRequest.requiredSkills.map((s) => (
                    <span
                      key={s}
                      className="rounded-lg bg-white border border-[#F0E5DE] px-2.5 py-0.5 text-[11px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                {publishedId ? (
                  <div className="flex items-center justify-between pt-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#269B65]">
                      <CheckCircle2 className="w-4 h-4" />
                      Help request published!
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`/app/requests?id=${publishedId}`)}
                      className="text-xs font-semibold text-[#FF671A] hover:underline cursor-pointer"
                    >
                      Open request →
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={handleConfirmPublish}
                    className="rounded-xl bg-[#171717] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#FF671A] transition-colors cursor-pointer"
                  >
                    {publishing ? 'Publishing...' : 'Confirm & Publish Request'}
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Real Database Matches */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-3xl border border-[#F0E5DE] bg-white p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#171717]">
                Matching Volunteers in Database ({response.results.volunteers.length})
              </h3>
              {response.results.volunteers.length === 0 ? (
                <p className="text-xs text-[#777777]">No matching volunteers found right now.</p>
              ) : (
                response.results.volunteers.map((v) => (
                  <Link
                    key={v.id}
                    to="/app/volunteers"
                    className="block rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-3 hover:border-[#FF671A]/40"
                  >
                    <p className="text-sm font-bold text-[#171717]">{v.name}</p>
                    <p className="text-xs text-[#777777]">
                      {v.areaName} (~{v.distanceKm} km) · {v.languages.join(', ')}
                    </p>
                  </Link>
                ))
              )}
            </div>

            <div className="rounded-3xl border border-[#F0E5DE] bg-white p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#171717]">
                Matching Resources &amp; Events
              </h3>
              {response.results.resources.length === 0 && response.results.events.length === 0 ? (
                <p className="text-xs text-[#777777]">No matching resources or events found.</p>
              ) : (
                <div className="space-y-2.5">
                  {response.results.resources.map((r) => (
                    <Link
                      key={r.id}
                      to="/app/resources"
                      className="block rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-3 hover:border-[#FF671A]/40"
                    >
                      <p className="text-xs font-bold text-[#FF671A] uppercase">{r.exchangeType}</p>
                      <p className="text-sm font-bold text-[#171717]">{r.title}</p>
                    </Link>
                  ))}
                  {response.results.events.map((e) => (
                    <Link
                      key={e.id}
                      to="/app/events"
                      className="block rounded-2xl border border-[#F0E5DE] bg-[#FFF9F5] p-3 hover:border-[#FF671A]/40"
                    >
                      <p className="text-xs font-bold text-[#269B65] uppercase">Event · {e.date}</p>
                      <p className="text-sm font-bold text-[#171717]">{e.title}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
