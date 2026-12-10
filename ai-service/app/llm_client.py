import json
import re
from typing import Any, Optional
import httpx
from pydantic import ValidationError
from .config import settings
from .schemas import (
    InterpretSearchResponse,
    ParsedRequestResponse,
    SuggestDescriptionResponse,
)

CATEGORIES = [
    "Grocery and Essentials",
    "Elderly Assistance",
    "Education and Tutoring",
    "Household Support",
    "Transportation Accompaniment",
    "Community Support",
    "Other Non-Emergency Assistance",
]


def deterministic_parse_request(query: str) -> ParsedRequestResponse:
    lower = query.lower()
    has_devanagari = bool(re.search(r"[\u0900-\u097F]", query))
    if has_devanagari and any(tok in query for tok in ["मला", "हवी", "आहे", "मदत हवी"]):
        lang = "mr"
    elif has_devanagari:
        lang = "hi"
    else:
        lang = "en"

    intent = "help_request"
    if any(k in lower for k in ["volunteer", "available", "स्वयंसेवक"]):
        intent = "volunteer_search"
    elif any(k in lower for k in ["donate", "borrow", "lend", "book", "tool", "पुस्तक", "दान"]):
        intent = "resource_search"
    elif any(k in lower for k in ["event", "cleanup", "workshop", "plantation"]):
        intent = "event_search"

    category = "Community Support"
    skills: list[str] = []
    if any(k in lower for k in ["math", "गणित", "teach", "tutor", "पढ़ाने", "study"]):
        category = "Education and Tutoring"
        skills = ["Mathematics", "Tutoring"]
    elif any(k in lower for k in ["grocer", "किराणा", "सामान", "medicine", "shopping"]):
        category = "Grocery and Essentials"
        skills = ["Grocery Delivery", "Errands"]
    elif any(k in lower for k in ["elder", "senior", "grandparent", "बुजुर्ग"]):
        category = "Elderly Assistance"
        skills = ["Senior Care"]
    elif any(k in lower for k in ["repair", "drill", "fix", "household", "clean"]):
        category = "Household Support"
        skills = ["Household Repair", "Handyman"]
    elif any(k in lower for k in ["ride", "transport", "hospital", "clinic", "accompany"]):
        category = "Transportation Accompaniment"
        skills = ["Accompaniment"]

    preferred_languages = (
        ["Hindi", "English"]
        if lang == "hi"
        else ["Marathi", "English"]
        if lang == "mr"
        else ["English"]
    )
    urgency = "high" if any(k in lower for k in ["urgent", "today", "immediately", "आज"]) else "medium"

    replies = {
        "en": f'I categorized your message under "{category}". Review the real local matches or confirm the request draft below.',
        "hi": f'मैंने आपका संदेश "{category}" श्रेणी में समझा है। नीचे वास्तविक स्थानीय मिलान देखें या अनुरोध की पुष्टि करें।',
        "mr": f'मी तुमचा संदेश "{category}" प्रकारात समजून घेतला आहे. खालील वास्तविक स्थानिक पर्याय पहा किंवा विनंतीची खात्री करा.',
    }

    return ParsedRequestResponse(
        title=query.strip()[:90] or "Community Assistance Request",
        description=query.strip(),
        category=category,  # type: ignore[arg-type]
        urgency=urgency,  # type: ignore[arg-type]
        requiredSkills=skills,
        preferredLanguages=preferred_languages,
        detectedLanguage=lang,  # type: ignore[arg-type]
        intent=intent,  # type: ignore[arg-type]
        reply=replies[lang],
    )


async def _call_gemini_json(prompt: str) -> Optional[dict[str, Any]]:
    if not settings.gemini_api_key:
        return None
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
    }
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)
    except Exception:
        return None


async def _call_groq_json(prompt: str) -> Optional[dict[str, Any]]:
    if not settings.groq_api_key:
        return None
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {settings.groq_api_key}"}
    payload = {
        "model": settings.groq_model,
        "response_format": {"type": "json_object"},
        "temperature": 0.2,
        "messages": [
            {"role": "system", "content": "Return valid JSON only."},
            {"role": "user", "content": prompt},
        ],
    }
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            return json.loads(text)
    except Exception:
        return None


async def _call_llm_json(prompt: str) -> Optional[dict[str, Any]]:
    if settings.ai_provider == "groq":
        return await _call_groq_json(prompt) or await _call_gemini_json(prompt)
    return await _call_gemini_json(prompt) or await _call_groq_json(prompt)


async def parse_natural_language_request(query: str) -> ParsedRequestResponse:
    prompt = (
        "You are GoodNeighbour's multilingual assistant (English, Hindi, Marathi). "
        "Parse the user's message into strict JSON with keys: "
        "title, description, category (one of "
        f"{CATEGORIES}), urgency (low|medium|high), requiredSkills (string[]), "
        "preferredLanguages (string[]), detectedLanguage (en|hi|mr), "
        "intent (help_request|volunteer_search|resource_search|event_search), "
        "reply (warm response in the user's detected language without inventing any fake people or records).\n"
        f"User query: {query}"
    )
    raw = await _call_llm_json(prompt)
    if raw:
        try:
            return ParsedRequestResponse.model_validate(raw)
        except ValidationError:
            pass
    return deterministic_parse_request(query)


async def interpret_search_query(query: str) -> InterpretSearchResponse:
    prompt = (
        "Extract search parameters as JSON with keys: keywords (string[]), "
        f"category (optional string from {CATEGORIES}), "
        "targetType (all|requests|volunteers|resources|events).\n"
        f"Query: {query}"
    )
    raw = await _call_llm_json(prompt)
    if raw:
        try:
            return InterpretSearchResponse.model_validate(raw)
        except ValidationError:
            pass

    parsed = deterministic_parse_request(query)
    words = [re.sub(r"[^\w\u0900-\u097F]", "", w) for w in query.split()]
    keywords = [w for w in words if len(w) > 2][:8]
    target_map = {
        "volunteer_search": "volunteers",
        "resource_search": "resources",
        "event_search": "events",
        "help_request": "requests",
    }
    return InterpretSearchResponse(
        keywords=keywords,
        category=parsed.category,
        targetType=target_map.get(parsed.intent, "all"),  # type: ignore[arg-type]
    )


async def suggest_request_description(
    title: str, category: str, notes: str = "", language: str = "English"
) -> SuggestDescriptionResponse:
    prompt = (
        "Write a clear, polite neighbourhood help request description (2-3 sentences, non-emergency) "
        "and 2-4 relevant skill tags as JSON with keys: description (string), suggestedSkills (string[]).\n"
        f"Title: {title}\nCategory: {category}\nNotes: {notes}\nLanguage: {language}"
    )
    raw = await _call_llm_json(prompt)
    if raw:
        try:
            return SuggestDescriptionResponse.model_validate(raw)
        except ValidationError:
            pass

    return SuggestDescriptionResponse(
        description=(
            f'Looking for friendly neighbourhood assistance with "{title}" ({category}). '
            f"{f'Details: {notes}. ' if notes else ''}"
            "Happy to coordinate a safe, convenient time that works for both of us."
        ),
        suggestedSkills=[category.split(" ")[0]],
    )
