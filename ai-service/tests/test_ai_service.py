from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from app.main import app
from app.matching import haversine_km, rank_volunteers
from app.schemas import AvailabilitySchema, MatchCandidate, MatchRequest

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"


def test_haversine_distance_calculation():
    # ~0 km for identical coordinates
    assert haversine_km((72.8777, 19.0760), (72.8777, 19.0760)) == 0.0
    # ~1.1 km between nearby points
    dist = haversine_km((72.8777, 19.0760), (72.8877, 19.0760))
    assert 0.9 <= dist <= 1.3


def test_matching_weights_and_hard_eligibility_filters():
    request = MatchRequest(
        id="req-1",
        title="Math Tutoring",
        description="Need help with algebra",
        category="Education and Tutoring",
        preferredDate="2026-12-12",  # Saturday
        preferredTime="Afternoon",
        requiredSkills=["Mathematics", "Algebra"],
        preferredLanguages=["English", "Hindi"],
        serviceRadiusKm=5.0,
        coordinates=(72.8777, 19.0760),
    )

    candidates = [
        # Best fit: skills + Hindi/English + Saturday Afternoon + close
        MatchCandidate(
            id="vol-priya",
            name="Priya",
            skills=["Mathematics", "Algebra"],
            languages=["English", "Hindi"],
            availability=AvailabilitySchema(
                days=["Saturday"], timeSlots=["Afternoon"], categories=["Education and Tutoring"], discoveryEnabled=True
            ),
            serviceRadiusKm=5.0,
            coordinates=(72.8800, 19.0770),
        ),
        # Closer distance, missing Hindi and only Morning slot
        MatchCandidate(
            id="vol-daniel",
            name="Daniel",
            skills=["Mathematics"],
            languages=["English"],
            availability=AvailabilitySchema(
                days=["Saturday"], timeSlots=["Morning"], categories=["Education and Tutoring"], discoveryEnabled=True
            ),
            serviceRadiusKm=5.0,
            coordinates=(72.8780, 19.0761),
        ),
        # Filtered out: discoveryEnabled=False
        MatchCandidate(
            id="vol-hidden",
            name="Hidden",
            skills=["Mathematics", "Algebra"],
            languages=["English", "Hindi"],
            availability=AvailabilitySchema(days=["Saturday"], timeSlots=["Afternoon"], discoveryEnabled=False),
            serviceRadiusKm=5.0,
            coordinates=(72.8778, 19.0760),
        ),
        # Filtered out: out of radius (~15 km away)
        MatchCandidate(
            id="vol-far",
            name="FarAway",
            skills=["Mathematics", "Algebra"],
            languages=["English", "Hindi"],
            availability=AvailabilitySchema(days=["Saturday"], timeSlots=["Afternoon"], discoveryEnabled=True),
            serviceRadiusKm=3.0,
            coordinates=(73.0200, 19.0760),
        ),
    ]

    ranked = rank_volunteers(request, candidates)
    ids = [m.volunteerId for m in ranked]
    assert "vol-hidden" not in ids
    assert "vol-far" not in ids
    assert ids[0] == "vol-priya"
    assert ranked[0].matchScore > ranked[1].matchScore
    assert "Recommended because" in ranked[0].explanation


def test_missing_matching_signals_still_scores_safely():
    request = MatchRequest(
        id="req-2",
        title="General help",
        description="Need help carrying boxes",
        category="Household Support",
        preferredDate="2026-12-12",
        preferredTime="Flexible",
        requiredSkills=[],
        preferredLanguages=[],
        serviceRadiusKm=5.0,
        coordinates=(72.8777, 19.0760),
    )
    candidate = MatchCandidate(
        id="vol-minimal",
        name="Minimal",
        skills=[],
        languages=[],
        availability=AvailabilitySchema(days=[], timeSlots=[], discoveryEnabled=True),
        coordinates=(72.8790, 19.0770),
    )
    ranked = rank_volunteers(request, [candidate])
    assert len(ranked) == 1
    assert 0 <= ranked[0].matchScore <= 100


def test_parse_request_multilingual_fallback():
    res_mr = client.post("/parse-request", json={"query": "मला किराणा सामान आणण्यासाठी मदत हवी आहे."})
    assert res_mr.status_code == 200
    data_mr = res_mr.json()
    assert data_mr["detectedLanguage"] == "mr"
    assert data_mr["category"] == "Grocery and Essentials"

    res_hi = client.post("/parse-request", json={"query": "मुझे गणित पढ़ाने के लिए किसी की मदद चाहिए।"})
    assert res_hi.status_code == 200
    data_hi = res_hi.json()
    assert data_hi["detectedLanguage"] == "hi"
    assert data_hi["category"] == "Education and Tutoring"


def test_invalid_llm_output_and_provider_failure_fallback():
    # Invalid LLM schema output falls back cleanly to deterministic parser
    with patch("app.llm_client._call_llm_json", new=AsyncMock(return_value={"bad": "schema"})):
        res = client.post("/parse-request", json={"query": "Find someone nearby who can teach mathematics."})
        assert res.status_code == 200
        assert res.json()["category"] == "Education and Tutoring"

    # Provider timeout / None falls back cleanly
    with patch("app.llm_client._call_llm_json", new=AsyncMock(return_value=None)):
        res = client.post("/interpret-search", json={"query": "I want to donate my old books."})
        assert res.status_code == 200
        assert res.json()["targetType"] == "resources"
