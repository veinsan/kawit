"""Verify the caller's Supabase access token.

The local and hosted Supabase projects sign tokens with ES256. Instead of adding a crypto
dependency, the API asks Supabase Auth who the token belongs to; this also rejects
tokens from sessions that have signed out.
"""

import json
import os
import urllib.error
import urllib.request

from fastapi import Header, HTTPException


def current_user_id(authorization: str = Header(default="")) -> str:
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=401, detail="Perlu masuk terlebih dahulu")
    request = urllib.request.Request(
        f"{os.environ['SUPABASE_URL']}/auth/v1/user",
        headers={"Authorization": f"Bearer {token}", "apikey": os.environ["SUPABASE_SERVICE_ROLE_KEY"]},
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            user = json.load(response)
    except urllib.error.HTTPError as error:
        if error.code in (401, 403):
            raise HTTPException(status_code=401, detail="Sesi tidak berlaku, silakan masuk lagi") from error
        raise
    return str(user["id"])
