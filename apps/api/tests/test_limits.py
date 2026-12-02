import pytest
from fastapi import HTTPException

from app.limits import per_minute


def test_limit_counts_each_user_separately() -> None:
    check = per_minute(2)
    assert check(user_id="a") == "a"
    assert check(user_id="a") == "a"
    with pytest.raises(HTTPException) as refused:
        check(user_id="a")
    assert refused.value.status_code == 429
    assert check(user_id="b") == "b"


def test_calls_older_than_a_minute_no_longer_count(monkeypatch: pytest.MonkeyPatch) -> None:
    now = [1000.0]
    monkeypatch.setattr("app.limits.time.monotonic", lambda: now[0])
    check = per_minute(1)
    check(user_id="a")
    now[0] += 60
    assert check(user_id="a") == "a"
