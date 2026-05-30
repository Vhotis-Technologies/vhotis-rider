from __future__ import annotations

import os

from django.conf import settings


def _normalize_public_base_url() -> str:
    """
    Public origin for links served behind nginx at /rider/...

    If BASE_URL wrongly includes ``/rider``, strip it to avoid ``/rider/rider/...``.
    """
    base = getattr(settings, "BASE_URL", None) or os.getenv("BASE_URL")
    if not base:
        return "http://127.0.0.1:8000"
    base = base.rstrip("/")
    if base.endswith("/rider"):
        base = base[: -len("/rider")].rstrip("/")
    return base

""" Resolves the storage file url to a full url so that the rider app can display the image accurately. This is used in the rider app to display the images in the rider app. """
def get_full_media_url(relative_url: str | None) -> str | None:
    if not relative_url:
        return None

    if relative_url.startswith("http://") or relative_url.startswith("https://"):
        return relative_url

    path = relative_url[1:] if relative_url.startswith("/") else relative_url
    origin = _normalize_public_base_url()
    return f"{origin}/rider/{path}"


""" Resolves the storage file url to a full url so that the main app can display the image accurately """
def resolve_storage_file_url(request, file_field) -> str | None:
    """Return a public URL for a stored file (GCS absolute URL or nginx-backed path)."""
    if not file_field:
        return None
    url = file_field.url
    if url.startswith("http://") or url.startswith("https://"):
        return url
    return request.build_absolute_uri(url)
