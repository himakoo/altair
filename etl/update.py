#!/usr/bin/env python3
"""Update the local NSE + BSE database and regenerate the dashboard JSON.

Typical use (what the GitHub Action runs every weekday evening):

    python etl/update.py

On the first run it backfills daily NSE Bhavcopy files (and BSE Bhavcopy files
for companies not listed on NSE) from the exchanges' archives, limited by the
UDiFF format's 8 July 2024 start, stores them as gzip-compressed per-day blobs
in data/market.db, then computes the breadth payloads. Later runs only fetch
missing sessions, so a normal daily update downloads the latest NSE Bhavcopy +
index-close files and a handful of recent BSE files.

Options:
    --skip-download     recompute data.json/screener.json from the database only
    --force-backfill    re-attempt every session in the backfill window
    --workers N         parallel downloads (default 5)
"""

from __future__ import annotations

import argparse
import gzip
import json
import sqlite3
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import bse
import compute
import nse
from definitions import INDUSTRY_FILES, OTHER_INDUSTRY, SECTORS, UDIFF_START_DATE, UNIVERSES

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "market.db"
OUT_JSON = ROOT / "web" / "public" / "data" / "data.json"
OUT_SCREENER = ROOT / "web" / "public" / "data" / "screener.json"

IST = timezone(timedelta(hours=5, minutes=30))

BACKFILL_CALENDAR_DAYS = 1095       # ~3 years; enough for 1Y charts of 200-DMA / 52W metrics
INDEX_CLOSE_LOOKBACK_DAYS = 560     # index closes only needed for recent chart tooltips
INDEX_CLOSE_RETRY_DAYS = 21         # re-check missing index closes for the last 3 weeks
MIN_DATES_FOR_INCREMENTAL = 400     # fewer stored sessions than this -> run a full backfill
MIN_BSE_DATES_FOR_INCREMENTAL = 400 # same threshold for the BSE-only history
RECENT_MISSING_WARN_DAYS = 10       # mention missing files for very recent weekdays

# Each trading day is stored as one gzip blob. Keeping the database as a single
# compact file makes it cheap to commit back to GitHub after every update.
SCHEMA = """
CREATE TABLE IF NOT EXISTS prices (
    date TEXT PRIMARY KEY,
    data BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS index_closes (
    date TEXT PRIMARY KEY,
    data BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS constituents (
    universe TEXT NOT NULL,
    symbol   TEXT NOT NULL,
    company  TEXT,
    industry TEXT,
    PRIMARY KEY (universe, symbol)
);
CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT
);
CREATE TABLE IF NOT EXISTS securities (
    symbol   TEXT PRIMARY KEY,
    company  TEXT,
    industry TEXT
);
CREATE TABLE IF NOT EXISTS equity_master (
    symbol  TEXT PRIMARY KEY,
    isin    TEXT,
    company TEXT,
    series  TEXT
);
CREATE TABLE IF NOT EXISTS bse_prices (
    date TEXT PRIMARY KEY,
    data BLOB NOT NULL
);
"""


def connect(path: Path) -> sqlite3.Connection:
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, isolation_level=None)
    conn.execute("PRAGMA journal_mode = DELETE")
    conn.execute("PRAGMA synchronous = NORMAL")
    conn.executescript(SCHEMA)
    # Only write the header when needed: an unconditional PRAGMA user_version
    # bumps SQLite's change counter every run and would dirty the git file.
    if conn.execute("PRAGMA user_version").fetchone()[0] != 4:
        conn.execute("PRAGMA user_version = 4")
    return conn


# ---------------------------------------------------------------------------
# Blob encoding (shared format with compute.py)
# ---------------------------------------------------------------------------

def encode_prices(rows: list[tuple]) -> bytes:
    """rows: (symbol, series, close, prevclose, high, low) -> gzipped text."""
    text = "\n".join(
        f"{symbol},{series},{close:.4f},{prevclose:.4f},{high:.4f},{low:.4f}"
        for symbol, series, close, prevclose, high, low in rows
    )
    return gzip.compress(text.encode("utf-8"), compresslevel=6)


def encode_bse_prices(rows: list[tuple]) -> bytes:
    """rows: (isin, close, prevclose, high, low) -> gzipped text."""
    text = "\n".join(
        f"{isin},{close:.4f},{prevclose:.4f},{high:.4f},{low:.4f}"
        for isin, close, prevclose, high, low in rows
    )
    # mtime=0 keeps the gzip header deterministic so a re-checked, unchanged
    # session produces the same blob and does not dirty the database.
    return gzip.compress(text.encode("utf-8"), compresslevel=6, mtime=0)


def encode_index_closes(closes: dict[str, tuple[float, float | None]]) -> bytes:
    payload = {name: [close, change] for name, (close, change) in closes.items()}
    return gzip.compress(json.dumps(payload, separators=(",", ":")).encode("utf-8"), compresslevel=6)


# ---------------------------------------------------------------------------
# Constituents (index membership)
# ---------------------------------------------------------------------------

def refresh_constituents(conn: sqlite3.Connection, force: bool = False) -> None:
    """Refresh stored membership for every tracked universe/sector.

    Rows are only rewritten when NSE's published list actually differs from
    what is already stored, so a no-change day leaves the database file
    byte-for-byte untouched and the workflow can skip committing it.
    (``force`` is kept for CLI compatibility; membership is always checked.)
    """
    del force
    existing = conn.execute("SELECT COUNT(*) FROM constituents").fetchone()[0]

    lists = [(u["key"], u["file"]) for u in UNIVERSES] + [
        (s["key"], s["file"]) for s in SECTORS
    ]
    ok = 0
    changed = 0
    failed: list[str] = []
    company_by_symbol: dict[str, str] = {}
    industry_by_symbol: dict[str, str] = {}
    for key, file_key in lists:
        try:
            members = nse.fetch_constituents(file_key)
        except Exception as exc:  # noqa: BLE001 - keep the previous list on failure
            failed.append(f"{key} ({exc})")
            continue
        for sym, company, industry in members:
            if company:
                company_by_symbol.setdefault(sym, company)
            if industry:
                industry_by_symbol.setdefault(sym, industry)
        stored = [
            (row[0], row[1] or "", row[2] or "")
            for row in conn.execute(
                "SELECT symbol, company, industry FROM constituents WHERE universe = ?",
                (key,),
            )
        ]
        wanted = [(sym, company or "", industry or "") for sym, company, industry in members]
        if sorted(stored) != sorted(wanted):
            conn.execute("BEGIN")
            try:
                conn.execute("DELETE FROM constituents WHERE universe = ?", (key,))
                conn.executemany(
                    "INSERT INTO constituents (universe, symbol, company, industry) VALUES (?, ?, ?, ?)",
                    [(key, sym, company, industry) for sym, company, industry in members],
                )
                conn.execute("COMMIT")
            except Exception:
                conn.execute("ROLLBACK")
                raise
            changed += 1
        ok += 1
        time.sleep(0.05)

    if failed:
        print(f"[constituents] checked {ok}/{len(lists)} lists; kept previous data for: "
              + ", ".join(failed))
        if existing == 0:
            raise RuntimeError("Could not download any NSE index constituent list.")
    else:
        print(f"[constituents] checked {ok} index lists ({changed} updated)")
    refresh_securities(conn, company_by_symbol, industry_by_symbol)


def refresh_securities(
    conn: sqlite3.Connection,
    company_by_symbol: dict[str, str],
    industry_by_symbol: dict[str, str],
) -> None:
    """Store company names and official NSE industry tags for every stock."""
    try:
        master = nse.fetch_equity_list()
        print(f"[securities] equity master: {len(master)} symbols")
    except Exception as exc:  # noqa: BLE001 - keep stored names on failure
        master = []
        print(f"[securities] equity master unavailable ({exc}); keeping stored names")
    for item in INDUSTRY_FILES:
        try:
            members = nse.fetch_constituents(item["file"])
        except Exception as exc:  # noqa: BLE001 - industry tags stay partial
            print(f"[securities] {item['key']} unavailable ({exc})")
            continue
        for sym, company, industry in members:
            if company:
                company_by_symbol.setdefault(sym, company)
            if industry:
                industry_by_symbol.setdefault(sym, industry)
    for sym, company, _isin, _series in master:
        company_by_symbol.setdefault(sym, company)
    _refresh_equity_master(conn, master)

    existing = {
        row[0]: (row[1] or "", row[2] or "")
        for row in conn.execute("SELECT symbol, company, industry FROM securities")
    }
    symbols = sorted(set(company_by_symbol) | set(existing))
    rows = []
    for sym in symbols:
        prev_company, prev_industry = existing.get(sym, ("", ""))
        company = company_by_symbol.get(sym) or prev_company or sym
        industry = industry_by_symbol.get(sym) or prev_industry or OTHER_INDUSTRY
        rows.append((sym, company, industry))
    old_norm = sorted((sym, c, i) for sym, (c, i) in existing.items())
    if old_norm == sorted(rows):
        return
    conn.execute("BEGIN")
    try:
        conn.execute("DELETE FROM securities")
        conn.executemany(
            "INSERT INTO securities (symbol, company, industry) VALUES (?, ?, ?)", rows
        )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    print(f"[securities] stored {len(rows)} symbols")


def _refresh_equity_master(conn: sqlite3.Connection, master: list[tuple]) -> None:
    """Store NSE symbol -> ISIN/series mapping; leave the old map on failure."""
    if not master:
        return
    wanted = sorted(
        (sym, isin, company, series) for sym, company, isin, series in master
    )
    existing = sorted(
        (row[0], row[1] or "", row[2] or "", row[3] or "")
        for row in conn.execute("SELECT symbol, isin, company, series FROM equity_master")
    )
    if existing == wanted:
        return
    conn.execute("BEGIN")
    try:
        conn.execute("DELETE FROM equity_master")
        conn.executemany(
            "INSERT INTO equity_master (symbol, isin, company, series) VALUES (?, ?, ?, ?)",
            wanted,
        )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    print(f"[securities] stored ISIN map for {len(wanted)} NSE symbols")


def _nse_isins(conn: sqlite3.Connection) -> set[str]:
    return {
        (row[0] or "").strip().upper()
        for row in conn.execute("SELECT isin FROM equity_master")
        if (row[0] or "").strip()
    }


def _stored_bse_isins(conn: sqlite3.Connection, nse_isins: set[str]) -> set[str]:
    """BSE-only ISINs in the latest non-empty stored BSE session."""
    for row in conn.execute("SELECT data FROM bse_prices ORDER BY date DESC"):
        text = gzip.decompress(row[0]).decode("utf-8") if row[0] else ""
        if not text:
            continue
        isins = {line.split(",")[0] for line in text.split("\n") if line}
        return {isin for isin in isins if isin not in nse_isins}
    return set()


def tracked_index_symbols(conn: sqlite3.Connection) -> frozenset[str]:
    """Symbols that belong to any tracked index, across all series."""
    return frozenset(row[0] for row in conn.execute("SELECT DISTINCT symbol FROM constituents"))


# ---------------------------------------------------------------------------
# Daily files
# ---------------------------------------------------------------------------

def _fetch_day(
    day: date,
    extra_symbols: frozenset[str],
    need_prices: bool,
    need_index: bool,
) -> dict:
    """Worker run in a thread: download and parse one session's files."""
    result: dict = {"day": day.isoformat(), "need_index": need_index}

    if need_prices:
        try:
            prices = nse.fetch_bhavcopy(day, extra_symbols)
        except Exception as exc:  # noqa: BLE001
            result["error"] = str(exc)
            return result
        if prices is None:
            result["missing"] = True
            return result
        result["prices"] = prices

    if need_index:
        try:
            result["index"] = nse.fetch_index_closes(day)
        except Exception as exc:  # noqa: BLE001
            result["index_error"] = str(exc)

    return result


def update_prices(conn: sqlite3.Connection, today: date, args) -> dict:
    have_prices = {row[0] for row in conn.execute("SELECT date FROM prices")}
    have_index = {row[0] for row in conn.execute("SELECT date FROM index_closes")}
    force_backfill = args.force_backfill or len(have_prices) < MIN_DATES_FOR_INCREMENTAL
    floor = date.fromisoformat(UDIFF_START_DATE)

    if force_backfill:
        start = max(floor, today - timedelta(days=BACKFILL_CALENDAR_DAYS))
        mode = "backfill"
    elif have_prices:
        # Re-check the last few sessions so a holiday or a transient failure is
        # healed on the next run without a manual backfill.
        start = max(floor, date.fromisoformat(max(have_prices)) - timedelta(days=3))
        mode = "incremental"
    else:
        start = max(floor, today - timedelta(days=BACKFILL_CALENDAR_DAYS))
        mode = "backfill"

    index_from = today - timedelta(days=INDEX_CLOSE_LOOKBACK_DAYS)
    index_retry_from = today - timedelta(days=INDEX_CLOSE_RETRY_DAYS)
    extra_symbols = tracked_index_symbols(conn)

    plan: list[tuple[date, bool, bool]] = []
    for offset in range((today - start).days + 1):
        day = start + timedelta(days=offset)
        # NSE also holds occasional weekend sessions (Muhurat trading, special
        # live sessions), so every calendar day is checked. Ordinary weekends
        # simply return 404 and are ignored.
        iso = day.isoformat()
        need_prices = iso not in have_prices
        need_index = (
            day >= index_from
            and iso not in have_index
            and (need_prices or day >= index_retry_from)
        )
        if need_prices or need_index:
            plan.append((day, need_prices, need_index))

    print(f"[prices] {mode}: {len(plan)} daily files to check "
          f"({start} -> {today}); {len(have_prices)} sessions already stored")

    stored_sessions = 0
    missing_recent: list[str] = []
    errors: list[str] = []
    index_missing = 0
    recent_cutoff = today - timedelta(days=RECENT_MISSING_WARN_DAYS)

    if plan:
        conn.execute("BEGIN")
        try:
            with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
                futures = {
                    pool.submit(_fetch_day, day, extra_symbols, need_prices, need_index): day
                    for day, need_prices, need_index in plan
                }
                done = 0
                for future in as_completed(futures):
                    done += 1
                    day = futures[future]
                    try:
                        result = future.result()
                    except Exception as exc:  # noqa: BLE001
                        errors.append(f"{day}: {exc}")
                        continue

                    if result.get("error"):
                        errors.append(f"{day}: {result['error']}")
                        continue
                    if result.get("missing"):
                        if day >= recent_cutoff and day.weekday() < 5:
                            missing_recent.append(day.isoformat())
                        continue

                    iso = result["day"]
                    if "prices" in result:
                        conn.execute(
                            "INSERT OR REPLACE INTO prices (date, data) VALUES (?, ?)",
                            (iso, encode_prices(result["prices"])),
                        )
                        stored_sessions += 1
                    if result.get("index_error"):
                        errors.append(f"{day} index closes: {result['index_error']}")
                    if result.get("index"):
                        conn.execute(
                            "INSERT OR REPLACE INTO index_closes (date, data) VALUES (?, ?)",
                            (iso, encode_index_closes(result["index"])),
                        )
                        if "NIFTY 50" not in result["index"]:
                            index_missing += 1
                    elif (
                        result.get("need_index")
                        and result.get("index") is None
                        and "prices" in result
                        and "index_error" not in result
                    ):
                        index_missing += 1
                    if done % 50 == 0 or done == len(plan):
                        print(f"[prices] checked {done}/{len(plan)} - stored {stored_sessions} new sessions")
        finally:
            conn.execute("COMMIT")

    stored = conn.execute("SELECT COUNT(*) FROM prices").fetchone()[0]
    latest_row = conn.execute("SELECT MAX(date) FROM prices").fetchone()
    latest = latest_row[0] if latest_row else None
    print(f"[prices] stored {stored_sessions} new sessions; database now holds {stored} sessions "
          f"(latest {latest})")
    if missing_recent:
        print("[prices] no file (holiday or not yet published): " + ", ".join(sorted(missing_recent)))
    if index_missing:
        print(f"[prices] index-close file unavailable for {index_missing} session(s)")
    if errors:
        print(f"[prices] {len(errors)} download error(s); first few:")
        for line in errors[:8]:
            print("   - " + line)
    if stored == 0:
        raise RuntimeError("No price data available - NSE files could not be downloaded.")
    return {"newSessions": stored_sessions, "stored": stored, "latest": latest, "errors": len(errors)}


# ---------------------------------------------------------------------------
# BSE-only bars (All India Equities)
# ---------------------------------------------------------------------------

def _fetch_bse_day(day: date, target_isins: frozenset[str]) -> dict:
    """Worker: download one BSE session and keep only target BSE-only ISINs."""
    result: dict = {"day": day.isoformat()}
    try:
        # All groups for this ISIN: the universe is the *current* BSE-only
        # regular set, so a stock that is regular now keeps its bars even if it
        # was temporarily in a trade-to-trade group in the past.
        rows = bse.fetch_bhavcopy(day, regular_only=False)
    except Exception as exc:  # noqa: BLE001
        result["error"] = str(exc)
        return result
    if rows is None:
        result["missing"] = True
        return result
    result["rows"] = [
        (isin, close, prev, high, low)
        for isin, _symbol, _company, _group, close, prev, high, low in rows
        if isin in target_isins
    ]
    return result


def update_bse_prices(conn: sqlite3.Connection, today: date, args) -> dict:
    """Fetch BSE mainboard Bhavcopy files for BSE-only companies.

    Only companies that are not in NSE's equity master are stored, which keeps
    the extra history compact. Dual-listed companies are represented by their
    NSE bars in the All India universe.
    """
    del today
    nse_dates = [row[0] for row in conn.execute("SELECT date FROM prices ORDER BY date")]
    if not nse_dates:
        print("[bse] no NSE sessions stored yet; skipping BSE import")
        return {"stored": 0, "totalRows": 0}
    nse_isins = _nse_isins(conn)
    if not nse_isins:
        print("[bse] NSE equity master (ISIN map) unavailable; skipping BSE import")
        return {"stored": 0, "totalRows": 0}

    # Refresh the current BSE-only universe from the latest available BSE file.
    target: set[str] | None = None
    latest_checked: str | None = None
    for iso in reversed(nse_dates[-8:]):
        try:
            rows = bse.fetch_bhavcopy(date.fromisoformat(iso))
        except Exception as exc:  # noqa: BLE001
            print(f"[bse] latest-session check {iso} failed ({exc})")
            rows = None
        if rows is not None:
            target = {row[0] for row in rows if row[0] not in nse_isins}
            latest_checked = iso
            break
    if target is None:
        target = _stored_bse_isins(conn, nse_isins)
        print(f"[bse] latest Bhavcopy unavailable; using {len(target)} stored BSE-only ISINs")
    else:
        print(f"[bse] latest regular-mainboard file {latest_checked}: {len(target)} BSE-only ISINs")
    if not target:
        print("[bse] no BSE-only regular companies found; skipping BSE import")
        return {"stored": 0, "totalRows": 0}

    have = {row[0] for row in conn.execute("SELECT date FROM bse_prices")}
    missing_dates = [iso for iso in nse_dates if iso not in have]
    if args.force_backfill:
        plan_dates = nse_dates
        mode = "full refresh"
    elif len(have) < MIN_BSE_DATES_FOR_INCREMENTAL:
        plan_dates = missing_dates
        mode = "backfill"
    else:
        # Only fetch sessions that have no stored blob. A missing BSE file
        # stays missing and is retried on the next run; stored sessions are
        # not re-encoded (cross-platform zlib bytes can differ even when the
        # data is identical, which would dirty the database needlessly).
        plan_dates = missing_dates
        mode = "incremental"

    print(f"[bse] {mode}: {len(plan_dates)} Bhavcopy files to check; "
          f"{len(have)} BSE sessions already stored")

    stored_sessions = 0
    stored_rows = 0
    missing_files: list[str] = []
    errors: list[str] = []

    if plan_dates:
        target_frozen = frozenset(target)
        with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
            futures = {
                pool.submit(_fetch_bse_day, date.fromisoformat(iso), target_frozen): iso
                for iso in plan_dates
            }
            done = 0
            for future in as_completed(futures):
                done += 1
                iso = futures[future]
                try:
                    result = future.result()
                except Exception as exc:  # noqa: BLE001
                    errors.append(f"{iso}: {exc}")
                    continue
                if result.get("error"):
                    errors.append(f"{iso}: {result['error']}")
                    continue
                if result.get("missing"):
                    missing_files.append(iso)
                    continue
                rows = result.get("rows", [])
                blob = encode_bse_prices(rows)
                existing = conn.execute(
                    "SELECT data FROM bse_prices WHERE date = ?", (iso,)
                ).fetchone()
                if existing is not None and existing[0] == blob:
                    if done % 50 == 0 or done == len(plan_dates):
                        print(f"[bse] checked {done}/{len(plan_dates)} - stored {stored_sessions} sessions")
                    continue
                conn.execute(
                    "INSERT OR REPLACE INTO bse_prices (date, data) VALUES (?, ?)",
                    (iso, blob),
                )
                stored_sessions += 1
                stored_rows += len(rows)
                if done % 50 == 0 or done == len(plan_dates):
                    print(f"[bse] checked {done}/{len(plan_dates)} - stored {stored_sessions} sessions")

    stored = conn.execute("SELECT COUNT(*) FROM bse_prices").fetchone()[0]
    latest = conn.execute("SELECT MAX(date) FROM bse_prices").fetchone()[0]
    print(f"[bse] stored {stored_sessions} new sessions ({stored_rows} BSE-only bars); "
          f"database now holds {stored} BSE sessions (latest {latest})")
    if missing_files:
        print(f"[bse] file unavailable for {len(missing_files)} session(s): "
              + ", ".join(sorted(missing_files)[:8]))
    if errors:
        print(f"[bse] {len(errors)} download error(s); first few:")
        for line in errors[:8]:
            print("   - " + line)
    if stored == 0:
        raise RuntimeError(
            "No BSE price data available - BSE Bhavcopy files could not be downloaded."
        )
    return {"newSessions": stored_sessions, "stored": stored, "latest": latest, "errors": len(errors)}


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def _write_doc(path: Path, doc: dict) -> None:
    """Write one JSON payload, keeping its previous generatedAt when unchanged."""
    previous = None
    if path.exists():
        try:
            previous = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            previous = None
    if isinstance(previous, dict):
        old_cmp = json.loads(json.dumps(previous))
        new_cmp = json.loads(json.dumps(doc))
        old_meta = old_cmp.get("meta") if isinstance(old_cmp.get("meta"), dict) else {}
        new_meta = new_cmp.get("meta") if isinstance(new_cmp.get("meta"), dict) else {}
        old_generated = old_meta.pop("generatedAt", None)
        new_meta.pop("generatedAt", None)
        if old_generated and old_cmp == new_cmp:
            doc["meta"]["generatedAt"] = old_generated
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(doc, separators=(",", ":"), ensure_ascii=False)
    try:
        unchanged = path.read_text(encoding="utf-8") == text
    except OSError:
        unchanged = False
    if not unchanged:
        tmp = path.with_suffix(".json.tmp")
        tmp.write_text(text, encoding="utf-8")
        tmp.replace(path)


def write_payload(conn: sqlite3.Connection) -> dict:
    """Build data.json and screener.json, keeping generatedAt when unchanged."""
    payload, screener = compute.build_payloads(conn)
    _write_doc(OUT_JSON, payload)
    _write_doc(OUT_SCREENER, screener)
    return payload


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Update NSE market breadth data")
    parser.add_argument("--skip-download", action="store_true", help="recompute data.json only")
    parser.add_argument("--force-backfill", action="store_true", help="re-check every session in window")
    parser.add_argument("--workers", type=int, default=5, help="parallel downloads (default 5)")
    args = parser.parse_args(argv)

    today = datetime.now(IST).date()
    conn = connect(DB_PATH)
    try:
        if not args.skip_download:
            refresh_constituents(conn, force=args.force_backfill)
            update_prices(conn, today, args)
            update_bse_prices(conn, today, args)

        payload = write_payload(conn)
        meta = payload["meta"]
        print(f"[done] wrote {OUT_JSON.relative_to(ROOT)} - data as of {meta['asOf']} "
              f"({meta['tradingDaysStored']} sessions stored, source history from {meta['priceHistoryStart']})")
        for key, block in payload["universes"].items():
            cur = block["current"]
            print(
                f"   {block['label']:<20} adv {cur['adv']} / dec {cur['dec']} | "
                f"52W H {cur['highs']} / L {cur['lows']} | "
                f">50DMA {cur['pct50']}% | >200DMA {cur['pct200']}% | {cur['signal']['label']}"
            )
        return 0
    finally:
        conn.close()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001 - print a clear failure for Actions logs
        print(f"[fatal] {exc}", file=sys.stderr)
        sys.exit(1)
