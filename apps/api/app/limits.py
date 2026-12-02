"""Per-user rate limits for endpoints that cost money or heavy work (AI calls, CSV import, dossier).

shortcut: counts live in each replica's memory, so with two replicas a user can get up to twice
the limit; move the counts to Postgres if one shared demo account is ever abused harder than that.
"""

import time
from collections import defaultdict, deque
from collections.abc import Callable
from threading import Lock

from fastapi import Depends, HTTPException

from app.auth import current_user_id

WINDOW_S = 60.0


def per_minute(limit: int) -> Callable[..., str]:
    """A dependency that returns the caller's user ID, or answers 429 past `limit` calls a minute."""
    calls: dict[str, deque[float]] = defaultdict(deque)
    lock = Lock()

    def check(user_id: str = Depends(current_user_id)) -> str:
        now = time.monotonic()
        with lock:
            recent = calls[user_id]
            while recent and now - recent[0] >= WINDOW_S:
                recent.popleft()
            if len(recent) >= limit:
                raise HTTPException(status_code=429, detail="Terlalu banyak permintaan. Tunggu satu menit, lalu coba lagi.")
            recent.append(now)
        return user_id

    return check
