from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, Field, field_validator

from models.menu import now_utc

OrderStatus = Literal["verifying", "paid", "preparing", "ready", "completed", "rejected"]
# Only one payment mode: the customer pays at the counter.
PaymentMethod = Literal["counter"]


class OrderLineIn(BaseModel):
    item_id: str
    variant: str
    option: str = ""
    qty: int = Field(ge=1, le=50)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=60)
    phone: str
    table: str = Field(default="", max_length=10)
    note: str = Field(default="", max_length=200)
    items: list[OrderLineIn] = Field(min_length=1, max_length=50)

    @field_validator("customer_name")
    @classmethod
    def name_ok(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Please enter your name")
        return v

    @field_validator("phone")
    @classmethod
    def phone_ok(cls, v: str) -> str:
        digits = "".join(c for c in v if c.isdigit())
        if not 10 <= len(digits) <= 12:
            raise ValueError("Enter a valid 10-digit phone number")
        return digits


class OrderLine(BaseModel):
    item_id: str
    name: str
    variant: str
    option: str = ""
    price: int
    qty: int
    image_id: str | None = None


class Order(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str
    customer_name: str
    phone: str
    table: str = ""
    note: str = ""
    payment_method: PaymentMethod = "counter"
    items: list[OrderLine]
    total: int
    status: OrderStatus = "verifying"
    created_at: datetime = Field(default_factory=now_utc)
    updated_at: datetime = Field(default_factory=now_utc)


class StatusUpdate(BaseModel):
    status: OrderStatus


class OwnerStats(BaseModel):
    date: str
    orders_today: int
    revenue_today: int
    to_verify: int
    in_kitchen: int
