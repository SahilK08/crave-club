from pydantic import BaseModel, Field


class Settings(BaseModel):
    table_count: int = Field(default=10, ge=0, le=200)


class PinLogin(BaseModel):
    pin: str = Field(min_length=1, max_length=6)


class PinChange(BaseModel):
    current_pin: str
    new_pin: str = Field(pattern=r"^\d{4,6}$")


class OkResponse(BaseModel):
    ok: bool = True


class CutoutRequest(BaseModel):
    data_url: str


class CutoutResponse(BaseModel):
    image_id: str
