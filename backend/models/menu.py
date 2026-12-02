from datetime import datetime, timezone
import uuid

from pydantic import BaseModel, Field, field_validator


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


class Variant(BaseModel):
    label: str = Field(min_length=1, max_length=40)
    price: int = Field(gt=0, le=100000)


class MenuItemInput(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    category: str = Field(min_length=1, max_length=40)
    description: str = Field(default="", max_length=300)
    image_id: str | None = None
    variants: list[Variant] = Field(min_length=1, max_length=6)
    options: list[str] = Field(default_factory=list, max_length=12)
    option_label: str = Field(default="", max_length=60)
    tag: str = Field(default="", max_length=30)
    available: bool = True

    @field_validator("name", "category")
    @classmethod
    def strip_required(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("must not be empty")
        return v


class MenuItem(MenuItemInput):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sort: int = 0
    created_at: datetime = Field(default_factory=now_utc)
