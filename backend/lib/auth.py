"""Owner PIN auth: an httpOnly session cookie backed by the owner_sessions collection."""

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request, Response

from lib.db import db

COOKIE = "cc_owner"
SESSION_DAYS = 30
DEFAULT_PIN = "1206"


def hash_pin(pin: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", pin.encode(), salt.encode(), 120_000).hex()


async def get_owner_doc() -> dict:
    doc = await db.owner.find_one({"id": "owner"})
    if not doc:
        salt = secrets.token_hex(16)
        doc = {"id": "owner", "salt": salt, "pin_hash": hash_pin(DEFAULT_PIN, salt)}
        await db.owner.update_one({"id": "owner"}, {"$setOnInsert": doc}, upsert=True)
        doc = await db.owner.find_one({"id": "owner"}) or doc
    return doc


async def check_pin(pin: str) -> bool:
    doc = await get_owner_doc()
    return hmac.compare_digest(hash_pin(pin, doc["salt"]), doc["pin_hash"])


async def set_pin(pin: str) -> None:
    salt = secrets.token_hex(16)
    await db.owner.update_one({"id": "owner"}, {"$set": {"salt": salt, "pin_hash": hash_pin(pin, salt)}}, upsert=True)


def _secure(request: Request) -> bool:
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    return proto == "https"


async def start_session(request: Request, response: Response) -> str:
    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    await db.owner_sessions.insert_one({"token": token, "expires_at": expires})
    response.set_cookie(
        COOKIE, token, max_age=SESSION_DAYS * 86400, httponly=True, samesite="lax", secure=_secure(request), path="/"
    )
    return token


async def end_session(request: Request, response: Response) -> None:
    token = request.cookies.get(COOKIE)
    if token:
        await db.owner_sessions.delete_one({"token": token})
    response.delete_cookie(COOKIE, path="/")


async def require_owner(request: Request) -> str:
    """FastAPI dependency: 401 unless the request carries a live owner session."""
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Owner login required")
    s = await db.owner_sessions.find_one({"token": token})
    if not s:
        raise HTTPException(status_code=401, detail="Owner login required")
    exp = s["expires_at"]
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        await db.owner_sessions.delete_one({"token": token})
        raise HTTPException(status_code=401, detail="Session expired")
    return token


def app_tz() -> str:
    return os.environ.get("APP_TZ", "Asia/Kolkata")
