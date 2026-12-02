"""Seed the Crave Club menu, images, settings and owner PIN. Safe to re-run."""

import asyncio

from lib.db import ensure_indexes
from lib.seed_data import seed_all


async def main() -> None:
    await ensure_indexes()
    await seed_all()
    print("seeded")


if __name__ == "__main__":
    asyncio.run(main())
