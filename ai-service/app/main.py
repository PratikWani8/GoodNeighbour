import logging
import time
from collections import defaultdict
from fastapi import FastAPI, HTTPException, Request
from .config import settings
from .matching import rank_volunteers
from .llm_client import (
    interpret_search_query,
    parse_natural_language_request,
    suggest_request_description,
)
from .schemas import (
    InterpretSearchResponse,
    MatchVolunteersPayload,
    MatchVolunteersResponse,
    ParsedRequestResponse,
    ParseQueryPayload,
    SuggestDescriptionPayload,
    SuggestDescriptionResponse,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("goodneighbour-ai")

app = FastAPI(title="GoodNeighbour AI Service", version="1.0.0")

# Simple in-memory per-IP rate limiter
_rate_buckets: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT_MAX = 90
RATE_LIMIT_WINDOW = 60.0


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    client_ip = request.client.host if request.client else "local"
    now = time.monotonic()
    bucket = [t for t in _rate_buckets[client_ip] if now - t < RATE_LIMIT_WINDOW]
    if len(bucket) >= RATE_LIMIT_MAX:
        raise HTTPException(status_code=429, detail="Too many requests to AI service")
    bucket.append(now)
    _rate_buckets[client_ip] = bucket
    return await call_next(request)


@app.get("/health")
def health():
    has_gemini = bool(settings.gemini_api_key)
    has_groq = bool(settings.groq_api_key)
    return {
        "status": "ok",
        "service": "goodneighbour-ai",
        "provider": settings.ai_provider,
        "llmConfigured": has_gemini or has_groq,
    }


@app.post("/match-volunteers", response_model=MatchVolunteersResponse)
def match_volunteers(payload: MatchVolunteersPayload):
    logger.info("Matching volunteers for request_id=%s candidate_count=%d", payload.request.id, len(payload.candidates))
    matches = rank_volunteers(payload.request, payload.candidates)
    return MatchVolunteersResponse(matches=matches)


@app.post("/parse-request", response_model=ParsedRequestResponse)
async def parse_request(payload: ParseQueryPayload):
    logger.info("Parsing natural-language request length=%d", len(payload.query))
    return await parse_natural_language_request(payload.query)


@app.post("/interpret-search", response_model=InterpretSearchResponse)
async def interpret_search(payload: ParseQueryPayload):
    logger.info("Interpreting search query length=%d", len(payload.query))
    return await interpret_search_query(payload.query)


@app.post("/suggest-description", response_model=SuggestDescriptionResponse)
async def suggest_description(payload: SuggestDescriptionPayload):
    logger.info("Suggesting description for category=%s", payload.category)
    return await suggest_request_description(
        title=payload.title,
        category=payload.category,
        notes=payload.notes,
        language=payload.language,
    )
