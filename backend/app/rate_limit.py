import time
from collections import defaultdict, deque
from threading import Lock
from typing import Deque, Dict

from fastapi import HTTPException, Request, status

_lock = Lock()
_buckets: Dict[str, Deque[float]] = defaultdict(deque)


def check_rate_limit(request: Request, scope: str, max_requests: int = 20, window_seconds: int = 60) -> None:
    """Sliding-window in-memory rate limiter keyed by client IP and endpoint scope."""
    client_ip = request.client.host if request.client else "unknown"
    key = f"{scope}:{client_ip}"
    now = time.monotonic()
    cutoff = now - window_seconds

    with _lock:
        dq = _buckets[key]
        while dq and dq[0] <= cutoff:
            dq.popleft()
        if len(dq) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
            )
        dq.append(now)


def reset_rate_limits() -> None:
    """Clear all rate limit buckets (used in automated tests)."""
    with _lock:
        _buckets.clear()
