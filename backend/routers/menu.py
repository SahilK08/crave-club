"""Public menu, settings and menu images."""

from fastapi import APIRouter, HTTPException, Response

from lib.db import db
from models.menu import MenuItem
from models.owner import Settings

router = APIRouter()


async def load_menu(only_available: bool) -> list[MenuItem]:
    q: dict = {"deleted": {"$ne": True}}
    if only_available:
        q["available"] = True
    docs = await db.menu_items.find(q, {"_id": 0}).sort([("sort", 1), ("created_at", 1)]).to_list(1000)
    return [MenuItem(**d) for d in docs]


async def load_settings() -> Settings:
    doc = await db.settings.find_one({"id": "settings"}, {"_id": 0}) or {}
    return Settings(**{k: v for k, v in doc.items() if k in Settings.model_fields})


@router.get("/menu", response_model=list[MenuItem])
async def public_menu():
    return await load_menu(only_available=True)


@router.get("/settings", response_model=Settings)
async def public_settings():
    return await load_settings()


@router.get("/images/{image_id}")
async def get_image(image_id: str):
    doc = await db.images.find_one({"id": image_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Image not found")
    return Response(
        content=bytes(doc["data"]),
        media_type=doc.get("content_type", "image/png"),
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )
