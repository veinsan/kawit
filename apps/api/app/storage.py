"""Supabase Storage writes with the service role key. Never called with user input as the path."""

import os
import urllib.request


def _request(method: str, bucket: str, name: str, body: bytes | None = None, content_type: str = "") -> None:
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    headers = {"Authorization": f"Bearer {key}", "apikey": key}
    if content_type:
        headers["Content-Type"] = content_type
    request = urllib.request.Request(
        f"{os.environ['SUPABASE_URL']}/storage/v1/object/{bucket}/{name}", data=body, method=method, headers=headers
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        response.read()


def upload(bucket: str, name: str, body: bytes, content_type: str) -> None:
    _request("POST", bucket, name, body, content_type)


def remove(bucket: str, name: str) -> None:
    _request("DELETE", bucket, name)
