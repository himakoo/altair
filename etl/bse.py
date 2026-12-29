"""Downloader and parser for official BSE end-of-day Bhavcopy (UDiFF).

BSE publishes one CSV per cash-market session (no API key):
  https://www.bseindia.com/download/BhavCopy/Equity/BhavCopy_BSE_CM_0_0_0_YYYYMMDD_F_0000.CSV

The file uses the same UDiFF column vocabulary as NSE's Bhavcopy. The default
parse keeps only regular mainboard equity groups (A, B and X); callers can ask
for all cash-market equity rows when they already filtered by ISIN to the
current BSE-only universe. On weekends, holidays or before publication BSE
sometimes serves an HTML page with HTTP 200 rather than a 404, so the parser
checks the payload before trusting it.
"""

from __future__ import annotations

import csv
import io
import random
import ssl
import time
import urllib.error
import urllib.request
from datetime import date

from definitions import BSE_REGULAR_GROUPS

BASE_URL = "https://www.bseindia.com/download/BhavCopy/Equity"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://www.bseindia.com/markets/marketinfo/bhavcopy",
}

_SSL_CONTEXT = ssl.create_default_context()


class NotFound(Exception):
    """The remote file does not exist for that date."""


class DownloadError(Exception):
    """The remote file exists but could not be downloaded or parsed."""


def http_get(url: str, timeout: int = 45, retries: int = 4) -> bytes:
    last_error: Exception | None = None
    for attempt in range(retries):
        try:
            request = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(request, timeout=timeout, context=_SSL_CONTEXT) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                raise NotFound(url) from exc
            last_error = exc
        except Exception as exc:  # noqa: BLE001 - network errors vary
            last_error = exc
        time.sleep(1.2 * (attempt + 1) + random.random() * 0.6)
    raise DownloadError(f"{url}: {last_error}")


def _to_float(value) -> float | None:
    if value is None:
        return None
    text = str(value).strip().replace(",", "")
    if text in ("", "-", "NA", "N.A.", "null", "None"):
        return None
    try:
        return float(text)
    except ValueError:
        return None


def bhavcopy_url(day: date) -> str:
    return f"{BASE_URL}/BhavCopy_BSE_CM_0_0_0_{day.strftime('%Y%m%d')}_F_0000.CSV"


def fetch_bhavcopy(day: date, regular_only: bool = True) -> list[tuple] | None:
    """Return BSE cash-market equity rows for one session, or None if unavailable.

    Each row is (isin, symbol, company, group, close, prevclose, high, low).
    With regular_only=True only groups A, B and X are returned (used to choose
    the current BSE-only universe). With regular_only=False every CM equity row
    is returned, so a stock that is currently regular keeps its bars on days
    when it was temporarily in a trade-to-trade group; the caller filters by
    ISIN to the current universe.
    """
    try:
        raw = http_get(bhavcopy_url(day))
    except NotFound:
        return None

    head = raw[:256].lstrip().lower()
    if head.startswith(b"<!doctype") or head.startswith(b"<html") or b"<html" in head:
        # Holiday / not-yet-published HTML page served with HTTP 200.
        return None

    text = raw.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    fields = {str(name).strip().upper() for name in (reader.fieldnames or [])}
    required = {"TRADDT", "SGMT", "SCTYSRS", "ISIN", "CLSPRIC", "TCKRSYMB"}
    if not required.issubset(fields):
        raise DownloadError(f"BSE Bhavcopy for {day} has an unexpected format")

    wanted_day = day.isoformat()
    rows: list[tuple] = []
    first_trad_date: str | None = None
    for raw_row in reader:
        row = {str(key).strip(): value for key, value in raw_row.items() if key is not None}
        trad_date = (row.get("TradDt") or "").strip()
        if first_trad_date is None:
            first_trad_date = trad_date or ""
        if trad_date and trad_date != wanted_day:
            # A stale file was served for a holiday or missing session.
            return None
        if (row.get("Sgmt") or "").strip().upper() != "CM":
            continue
        instrument = (row.get("FinInstrmTp") or "").strip().upper()
        if instrument and instrument != "STK":
            continue
        group = (row.get("SctySrs") or "").strip().upper()
        if regular_only and group not in BSE_REGULAR_GROUPS:
            continue
        isin = (row.get("ISIN") or "").strip().upper()
        if not isin:
            continue
        close = _to_float(row.get("ClsPric"))
        prev = _to_float(row.get("PrvsClsgPric"))
        high = _to_float(row.get("HghPric"))
        low = _to_float(row.get("LwPric"))
        if close is None or close <= 0 or high is None or low is None or high <= 0 or low <= 0:
            continue
        if prev is None or prev <= 0:
            prev = close
        symbol = (row.get("TckrSymb") or "").strip().upper()
        company = (row.get("FinInstrmNm") or symbol).strip()
        rows.append((isin, symbol, company, group, close, prev, high, low))

    if first_trad_date is None:
        return None
    return rows
