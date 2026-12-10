from typing import Literal, Optional
from pydantic import BaseModel, Field


class AvailabilitySchema(BaseModel):
    days: list[str] = Field(default_factory=list)
    timeSlots: list[str] = Field(default_factory=list)
    categories: list[str] = Field(default_factory=list)
    discoveryEnabled: bool = True


class MatchCandidate(BaseModel):
    id: str
    name: str
    bio: str = ""
    profileImage: str = ""
    skills: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    languages: list[str] = Field(default_factory=lambda: ["English"])
    availability: AvailabilitySchema = Field(default_factory=AvailabilitySchema)
    serviceRadiusKm: float = 5.0
    coordinates: tuple[float, float]  # [longitude, latitude]
    areaName: str = "Local Neighbourhood"
    accountStatus: str = "active"
    preferredLanguage: Optional[str] = None


class MatchRequest(BaseModel):
    id: str
    title: str
    description: str
    category: str
    preferredDate: str
    preferredTime: str
    requiredSkills: list[str] = Field(default_factory=list)
    preferredLanguages: list[str] = Field(default_factory=lambda: ["English"])
    serviceRadiusKm: float = 5.0
    coordinates: tuple[float, float]  # [longitude, latitude]


class MatchVolunteersPayload(BaseModel):
    request: MatchRequest
    candidates: list[MatchCandidate]


class ScoreBreakdown(BaseModel):
    skillFit: int = Field(ge=0, le=100)
    availabilityFit: int = Field(ge=0, le=100)
    distanceFit: int = Field(ge=0, le=100)
    languageFit: int = Field(ge=0, le=100)
    preferenceFit: int = Field(ge=0, le=100)


class MatchResult(BaseModel):
    volunteerId: str
    name: str
    bio: str
    profileImage: str
    skills: list[str]
    languages: list[str]
    availability: dict
    areaName: str
    distanceKm: float
    matchScore: int = Field(ge=0, le=100)
    breakdown: ScoreBreakdown
    explanation: str


class MatchVolunteersResponse(BaseModel):
    matches: list[MatchResult]


class ParseQueryPayload(BaseModel):
    query: str = Field(min_length=2, max_length=1000)


class ParsedRequestResponse(BaseModel):
    title: str
    description: str
    category: Literal[
        "Grocery and Essentials",
        "Elderly Assistance",
        "Education and Tutoring",
        "Household Support",
        "Transportation Accompaniment",
        "Community Support",
        "Other Non-Emergency Assistance",
    ]
    urgency: Literal["low", "medium", "high"]
    requiredSkills: list[str]
    preferredLanguages: list[str]
    detectedLanguage: Literal["en", "hi", "mr"]
    intent: Literal["help_request", "volunteer_search", "resource_search", "event_search"]
    reply: str


class InterpretSearchResponse(BaseModel):
    keywords: list[str]
    category: Optional[str] = None
    targetType: Literal["all", "requests", "volunteers", "resources", "events"]


class SuggestDescriptionPayload(BaseModel):
    title: str = Field(min_length=2, max_length=140)
    category: str
    notes: str = ""
    language: str = "English"


class SuggestDescriptionResponse(BaseModel):
    description: str
    suggestedSkills: list[str]
