"""Postgres access with DATABASE_URL (table owner, bypasses RLS unless acting_as is used)."""

import json
import os
from collections.abc import Iterator
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row


@contextmanager
def transaction() -> Iterator[psycopg.Connection]:
    # shortcut: one connection per request; add psycopg_pool if p95 needs it.
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        with conn.transaction():
            conn.execute("set local search_path = public, extensions")
            yield conn


@contextmanager
def acting_as(conn: psycopg.Connection, user_id: str) -> Iterator[None]:
    """Run the enclosed queries as the signed-in user, so RLS and its helpers apply."""
    claims = json.dumps({"sub": user_id, "role": "authenticated"})
    conn.execute("set local role authenticated")
    conn.execute("select set_config('request.jwt.claims', %s, true)", (claims,))
    yield
    # On an exception the whole transaction rolls back, so there is nothing to undo.
    conn.execute("reset role")
    conn.execute("select set_config('request.jwt.claims', '', true)")
