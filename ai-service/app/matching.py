import math
from datetime import datetime
from typing import Optional
from .schemas import MatchCandidate, MatchRequest, MatchResult, ScoreBreakdown


def haversine_km(coords_a: tuple[float, float], coords_b: tuple[float, float]) -> float:
    """Compute Haversine distance in kilometers between two [longitude, latitude] points."""
    lon1, lat1 = coords_a
    lon2, lat2 = coords_b
    radius_earth_km = 6371.0

    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(radius_earth_km * c, 2)


def _day_from_date(date_str: str) -> Optional[str]:
    try:
        dt = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
        return dt.strftime("%A").lower()
    except ValueError:
        return None


def _normalize_time_slot(time_str: str) -> str:
    lower = time_str.lower()
    if "morning" in lower or any(h in lower for h in ["7 am", "8 am", "9 am", "10 am", "11 am"]):
        return "morning"
    if "afternoon" in lower or any(h in lower for h in ["12 pm", "1 pm", "2 pm", "3 pm", "4 pm"]):
        return "afternoon"
    if "evening" in lower or any(h in lower for h in ["5 pm", "6 pm", "7 pm", "8 pm", "9 pm"]):
        return "evening"
    return lower


def _norm_set(values: list[str]) -> set[str]:
    return {v.strip().lower() for v in values if v and v.strip()}


def rank_volunteers(request: MatchRequest, candidates: list[MatchCandidate]) -> list[MatchResult]:
    """
    Deterministic, auditable volunteer matching algorithm:
    Match Score = 35% Skill + 25% Availability + 20% Distance + 10% Language + 10% Preference
    Never uses sensitive attributes or probabilities.
    """
    req_skills = _norm_set(request.requiredSkills)
    req_langs = _norm_set(request.preferredLanguages or ["English"])
    req_day = _day_from_date(request.preferredDate)
    req_slot = _normalize_time_slot(request.preferredTime)
    req_cat_lower = request.category.lower()

    results: list[MatchResult] = []

    for vol in candidates:
        # Hard eligibility filters
        if vol.accountStatus != "active":
            continue
        if not vol.availability.discoveryEnabled:
            continue

        dist_km = haversine_km(request.coordinates, vol.coordinates)
        effective_radius = max(vol.serviceRadiusKm or 5.0, request.serviceRadiusKm or 5.0)
        if dist_km > effective_radius:
            continue

        vol_skills = _norm_set(vol.skills)
        vol_cats = _norm_set(vol.availability.categories)
        vol_interests = _norm_set(vol.interests)
        vol_langs = _norm_set(vol.languages)
        vol_days = _norm_set(vol.availability.days)
        vol_slots = _norm_set(vol.availability.timeSlots)

        # Skill / Category hard eligibility
        matched_skills = 0
        for s in req_skills:
            if s in vol_skills or any(s in vs or vs in s for vs in vol_skills):
                matched_skills += 1

        cat_first_word = req_cat_lower.split(" ")[0]
        category_match = (
            req_cat_lower in vol_cats
            or any(cat_first_word in token or token in req_cat_lower for token in (vol_skills | vol_interests))
        )

        if len(req_skills) > 0 and matched_skills == 0 and not category_match:
            continue

        # Availability hard eligibility
        day_match = not req_day or len(vol_days) == 0 or req_day in vol_days or "flexible" in vol_days
        slot_match = (
            len(vol_slots) == 0
            or req_slot in vol_slots
            or "flexible" in vol_slots
            or any(slot in req_slot for slot in vol_slots)
        )
        if not day_match and not slot_match:
            continue

        # Normalized component scores (0-100)
        if len(req_skills) > 0:
            skill_fit = min(100, round((matched_skills / len(req_skills)) * 85 + (15 if category_match else 0)))
        else:
            skill_fit = 90 if category_match else 60

        availability_fit = 100 if (day_match and slot_match) else (65 if (day_match or slot_match) else 20)

        radius_ceiling = max(min(vol.serviceRadiusKm or 5.0, request.serviceRadiusKm or 5.0), 1.0)
        distance_fit = max(0, min(100, round((1.0 - dist_km / (radius_ceiling + 2.0)) * 100)))

        matched_langs = sum(1 for lang in req_langs if lang in vol_langs)
        language_fit = round((matched_langs / len(req_langs)) * 100) if req_langs else 100

        pref_score = (
            (55 if category_match else 25)
            + (25 if (vol.preferredLanguage and vol.preferredLanguage.lower() in req_langs) else 15)
            + (20 if len(vol_interests) > 0 else 10)
        )
        preference_fit = min(100, pref_score)

        total_score = round(
            skill_fit * 0.35
            + availability_fit * 0.25
            + distance_fit * 0.20
            + language_fit * 0.10
            + preference_fit * 0.10
        )
        total_score = max(0, min(100, total_score))

        reasons: list[str] = []
        if skill_fit >= 70:
            reasons.append("matching skills and category experience")
        if language_fit >= 80 and vol.languages:
            reasons.append(f"speaks {', '.join(vol.languages)}")
        if availability_fit >= 80:
            reasons.append("available at your requested time")
        reasons.append(f"approx. {dist_km} km away")

        results.append(
            MatchResult(
                volunteerId=vol.id,
                name=vol.name,
                bio=vol.bio,
                profileImage=vol.profileImage,
                skills=vol.skills,
                languages=vol.languages,
                availability={
                    "days": vol.availability.days,
                    "timeSlots": vol.availability.timeSlots,
                    "categories": vol.availability.categories,
                },
                areaName=vol.areaName,
                distanceKm=dist_km,
                matchScore=total_score,
                breakdown=ScoreBreakdown(
                    skillFit=skill_fit,
                    availabilityFit=availability_fit,
                    distanceFit=distance_fit,
                    languageFit=language_fit,
                    preferenceFit=preference_fit,
                ),
                explanation=f"Recommended because this volunteer has {', '.join(reasons)}.",
            )
        )

    results.sort(key=lambda item: item.matchScore, reverse=True)
    return results
