"""Owner dashboard: PIN login, live orders, stats, menu manager, settings."""

import asyncio
import base64
import io
import logging
import uuid
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from bson.binary import Binary
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pymongo import ReturnDocument

from lib.auth import app_tz, check_pin, end_session, require_owner, set_pin, start_session
from lib.dates import today_iso
from lib.db import db
from models.menu import MenuItem, MenuItemInput, now_utc
from models.order import Order, OwnerStats, StatusUpdate
from models.owner import CutoutRequest, CutoutResponse, OkResponse, PinChange, PinLogin, Settings
from routers.menu import load_menu, load_settings
from routers.orders import to_order

router = APIRouter(prefix="/owner")
guard = [Depends(require_owner)]
logger = logging.getLogger(__name__)


# ---- auth -------------------------------------------------------------------
@router.post("/login", response_model=OkResponse)
async def login(body: PinLogin, request: Request, response: Response):
    if not await check_pin(body.pin):
        raise HTTPException(status_code=401, detail="Wrong PIN")
    await start_session(request, response)
    return OkResponse()


@router.post("/logout", response_model=OkResponse)
async def logout(request: Request, response: Response):
    await end_session(request, response)
    return OkResponse()


@router.get("/me", response_model=OkResponse, dependencies=guard)
async def me():
    return OkResponse()


@router.post("/pin", response_model=OkResponse)
async def change_pin(body: PinChange, token: str = Depends(require_owner)):
    if not await check_pin(body.current_pin):
        raise HTTPException(status_code=400, detail="Current PIN is wrong")
    await set_pin(body.new_pin)
    await db.owner_sessions.delete_many({"token": {"$ne": token}})
    return OkResponse()


# ---- orders & stats ---------------------------------------------------------
@router.get("/orders", response_model=list[Order], dependencies=guard)
async def owner_orders():
    since = datetime.now(timezone.utc) - timedelta(days=3)
    docs = await db.orders.find({"created_at": {"$gte": since}}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [to_order(d) for d in docs]


@router.patch("/orders/{order_id}", response_model=Order, dependencies=guard)
async def update_order(order_id: str, body: StatusUpdate):
    doc = await db.orders.find_one_and_update(
        {"id": order_id},
        {"$set": {"status": body.status, "updated_at": now_utc()}},
        projection={"_id": 0},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Order not found")
    return to_order(doc)


@router.get("/stats", response_model=OwnerStats, dependencies=guard)
async def stats():
    tz = ZoneInfo(app_tz())
    day = today_iso(app_tz())
    start = datetime.fromisoformat(day).replace(tzinfo=tz).astimezone(timezone.utc)
    today = await db.orders.find({"created_at": {"$gte": start}}, {"_id": 0, "status": 1, "total": 1}).to_list(5000)
    paid = {"paid", "preparing", "ready", "completed"}
    return OwnerStats(
        date=day,
        orders_today=sum(1 for o in today if o["status"] != "rejected"),
        revenue_today=sum(o["total"] for o in today if o["status"] in paid),
        to_verify=await db.orders.count_documents({"status": "verifying"}),
        in_kitchen=await db.orders.count_documents({"status": {"$in": ["paid", "preparing"]}}),
    )


# ---- menu -------------------------------------------------------------------
@router.get("/menu", response_model=list[MenuItem], dependencies=guard)
async def owner_menu():
    return await load_menu(only_available=False)


@router.post("/menu", response_model=MenuItem, dependencies=guard)
async def add_item(body: MenuItemInput):
    last = await db.menu_items.find_one({}, {"sort": 1}, sort=[("sort", -1)])
    item = MenuItem(**body.model_dump(), sort=(last or {}).get("sort", 0) + 1)
    await db.menu_items.insert_one(item.model_dump())
    return item


@router.put("/menu/{item_id}", response_model=MenuItem, dependencies=guard)
async def edit_item(item_id: str, body: MenuItemInput):
    doc = await db.menu_items.find_one_and_update(
        {"id": item_id}, {"$set": body.model_dump()}, projection={"_id": 0}, return_document=ReturnDocument.AFTER
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Item not found")
    return MenuItem(**doc)


@router.delete("/menu/{item_id}", response_model=OkResponse, dependencies=guard)
async def delete_item(item_id: str):
    # Soft delete: the item disappears from both menus but the record is kept.
    res = await db.menu_items.update_one(
        {"id": item_id, "deleted": {"$ne": True}}, {"$set": {"deleted": True, "available": False, "deleted_at": now_utc()}}
    )
    if not res.matched_count:
        raise HTTPException(status_code=404, detail="Item not found")
    return OkResponse()


def _cutout(raw: bytes) -> bytes:
    from PIL import Image
    from rembg import remove

    out = remove(raw)
    img = Image.open(io.BytesIO(out)).convert("RGBA")
    bbox = img.getchannel("A").point(lambda a: 255 if a > 12 else 0).getbbox()
    if bbox:
        img = img.crop(bbox)
    img.thumbnail((900, 900))
    buf = io.BytesIO()
    img.save(buf, "PNG", optimize=True)
    return buf.getvalue()


@router.post("/cutout", response_model=CutoutResponse, dependencies=guard)
async def cutout(body: CutoutRequest):
    try:
        raw = base64.b64decode(body.data_url.split(",", 1)[-1], validate=False)
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read this photo")
    if len(raw) > 12 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Photo is too large")
    try:
        png = await asyncio.to_thread(_cutout, raw)
    except Exception as exc:
        logger.error("cutout failed: %s", exc)
        raise HTTPException(status_code=400, detail="Could not process this photo")
    image_id = f"img-{uuid.uuid4().hex[:12]}"
    await db.images.insert_one({"id": image_id, "content_type": "image/png", "data": Binary(png)})
    return CutoutResponse(image_id=image_id)


# ---- settings ---------------------------------------------------------------
@router.get("/settings", response_model=Settings, dependencies=guard)
async def get_settings():
    return await load_settings()


@router.put("/settings", response_model=Settings, dependencies=guard)
async def put_settings(body: Settings):
    await db.settings.update_one({"id": "settings"}, {"$set": body.model_dump()}, upsert=True)
    return body
