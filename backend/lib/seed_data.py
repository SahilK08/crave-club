"""Idempotent seed: the Crave Club menu (copied from the original site) + its cut-out images.

Runs at startup (insert-if-missing, never overwrites owner edits) and from `python seed.py`.
"""

import json
import logging
from datetime import datetime, timezone
from pathlib import Path

from bson.binary import Binary

from lib.auth import get_owner_doc
from lib.db import db

ASSETS = Path(__file__).parent.parent / "assets"
logger = logging.getLogger(__name__)


async def seed_all() -> None:
    try:
        items = json.loads((ASSETS / "menu.json").read_text())
        for it in items:
            img_id = it["image_id"]
            if not await db.images.find_one({"id": img_id}, {"_id": 1}):
                f = ASSETS / "menu" / f"{img_id}.png"
                if f.exists():
                    await db.images.update_one(
                        {"id": img_id},
                        {"$setOnInsert": {"id": img_id, "content_type": "image/png", "data": Binary(f.read_bytes())}},
                        upsert=True,
                    )
            doc = {**it, "created_at": datetime.fromisoformat(it["created_at"]).replace(tzinfo=timezone.utc)}
            # $setOnInsert never touches existing (or soft-deleted) items.
            await db.menu_items.update_one({"id": it["id"]}, {"$setOnInsert": doc}, upsert=True)
        await db.settings.update_one({"id": "settings"}, {"$setOnInsert": {"id": "settings", "table_count": 10}}, upsert=True)
        await get_owner_doc()
    except Exception as exc:  # never block boot on seeding
        logger.error("seed_all failed: %s", exc)
