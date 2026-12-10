from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    port: int = 8000
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    ai_provider: str = "gemini"
    request_timeout_seconds: float = 5.5

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
