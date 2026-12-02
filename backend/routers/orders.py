"""Customer orders. Every order is "Pay at counter": it starts as `verifying` until the owner marks it paid."""

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query
from pymongo import ReturnDocument

from lib.auth import app_tz
from lib.dates import today_iso
from lib.db import db
from models.order import Order, OrderCreate, OrderLine

router = APIRouter()


def to_order(doc: dict) -> Order:
    for k in ("created_at", "updated_at"):
        if isinstance(doc.get(k), datetime) and doc[k].tzinfo is None:
            doc[k] = doc[k].replace(tzinfo=timezone.utc)
    return Order(**doc)


async def next_code() -> str:
    day = today_iso(app_tz())
    c = await db.counters.find_one_and_update(
        {"id": f"orders-{day}"}, {"$inc": {"n": 1}}, upsert=True, return_document=ReturnDocument.AFTER
    )
    return f"CC-{c['n']:03d}"


@router.post("/orders", response_model=Order)
async def create_order(body: OrderCreate):
    ids = list({l.item_id for l in body.items})
    menu = {d["id"]: d for d in await db.menu_items.find({"id": {"$in": ids}}, {"_id": 0}).to_list(100)}
    lines: list[OrderLine] = []
    for l in body.items:
        it = menu.get(l.item_id)
        if not it or not it.get("available", True):
            raise HTTPException(status_code=400, detail="An item in your cart is no longer available")
        v = next((v for v in it["variants"] if v["label"] == l.variant), None)
        if not v:
            raise HTTPException(status_code=400, detail=f"Please re-add {it['name']} — its size changed")
        opts = it.get("options") or []
        option = l.option if l.option in opts else (opts[0] if opts else "")
        lines.append(
            OrderLine(item_id=it["id"], name=it["name"], variant=v["label"], option=option, price=v["price"], qty=l.qty, image_id=it.get("image_id"))
        )
    order = Order(
        code=await next_code(),
        customer_name=body.customer_name,
        phone=body.phone,
        table=body.table.strip(),
        note=body.note.strip(),
        items=lines,
        total=sum(x.price * x.qty for x in lines),
    )
    await db.orders.insert_one(order.model_dump())
    return order


@router.get("/orders", response_model=list[Order])
async def my_orders(ids: str = Query(default="")):
    wanted = [i for i in ids.split(",") if i][:20]
    if not wanted:
        return []
    docs = await db.orders.find({"id": {"$in": wanted}}, {"_id": 0}).sort("created_at", -1).to_list(20)
    return [to_order(d) for d in docs]


@router.get("/orders/{order_id}", response_model=Order)
async def get_order(order_id: str):
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Order not found")
    return to_order(doc)
