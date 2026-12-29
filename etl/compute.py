"""Compute Indian market-breadth metrics from the local SQLite history.

Inputs (tables in data/market.db):
  prices(date, gzip rows symbol,series,close,prevclose,high,low)
  index_closes(date, name, close, change_pct)
  constituents(universe, symbol, company, industry)
  securities(symbol, company, industry)
  equity_master(symbol, isin, company, series)   # NSE EQUITY_L.csv
  bse_prices(date, gzip rows isin,close,prevclose,high,low)  # BSE-only companies

Output: data.json (dashboard aggregates for NIFTY 50, NIFTY 500, All NSE
Equities and All India Equities plus 15 sectors) and screener.json (NSE stocks).
Every number is derived from official NSE/BSE end-of-day files - there is no
mock or random data anywhere.

Definitions used
----------------
Advances / Declines / Unchanged : close vs. previous close reported by NSE.
% above 50-DMA / 200-DMA        : share of stocks (with enough history) whose
                                  close is above the simple average of the
                                  last 50 / 200 closes.
52-week high / low              : today's high is >= the highest high (or
                                  today's low <= the lowest low) of the
                                  previous 252 trading sessions of that stock.
1-week return                   : stock close vs. the close 5 stored trading sessions
                                  earlier (the last bar on or before that session),
                                  adjusted for corporate actions. Sector-level 1-week
                                  return uses the official sector index close (or the
                                  equal-weight member average when an index close is
                                  unavailable).
1-, 3- and 6-month returns     : stock close vs. the close on the last session
                                  on or before the same calendar date one, three
                                  or six months earlier, adjusted for corporate
                                  actions. Sector-level 3-month return uses the
                                  official sector index close (or the equal-weight
                                  member average when an index close is unavailable).
Sector history                  : the latest 22 stored sessions of each sector's
                                  breadth readings, paired with that sector index's
                                  official close when available.
Corporate actions               : NSE reports an adjusted previous close on
                                  ex-dates (splits, bonuses). When that
                                  differs from the prior stored close, older
                                  prices are scaled by the same ratio so that
                                  moving averages and 52-week extremes stay
                                  comparable. Advances/declines always use the
                                  raw reported prices.
"""

from __future__ import annotations

import calendar
import gzip
import json
import sqlite3
from bisect import bisect_right
from collections import defaultdict, deque
from datetime import date, datetime, timedelta, timezone

from definitions import ALL, INDIA, NIFTY50, NIFTY500, OTHER_INDUSTRY, SECTORS

HISTORY_DAYS = 253  # trading days kept in the JSON (covers the 1Y selector of 252 + 1)
SECTOR_HISTORY_DAYS = 22  # sector breadth history kept in the JSON (covers the 1M window + buffer)
WEEK_SESSIONS = 5  # 1W = latest session vs the session 5 stored sessions earlier
IST = timezone(timedelta(hours=5, minutes=30))

UNIVERSE_LABELS = {
    NIFTY50: "NIFTY 50",
    NIFTY500: "NIFTY 500",
    ALL: "All NSE Equities",
    INDIA: "All India Equities",
}


# ---------------------------------------------------------------------------
# Interpretation helpers (kept identical to the rules described in the UI)
# ---------------------------------------------------------------------------

def regime_from_pct200(pct200: float | None) -> dict:
    if pct200 is None:
        return {"label": "Insufficient history", "short": "No data", "tone": "neutral"}
    if pct200 > 60:
        return {"label": "Broad Uptrend (Risk-On)", "short": "Risk-On", "tone": "bullish"}
    if pct200 >= 40:
        return {"label": "Mixed / Selective", "short": "Mixed", "tone": "neutral"}
    return {"label": "Weak / Defensive (Risk-Off)", "short": "Risk-Off", "tone": "bearish"}


def breadth_signal(pct50: float | None, pct200: float | None) -> dict:
    """Headline regime pill shown in the navigation bar."""
    if pct50 is None or pct200 is None:
        return {"label": "Awaiting History", "tone": "neutral"}
    if pct50 >= 60 and pct200 >= 60:
        return {"label": "Bullish Breadth", "tone": "bullish"}
    if pct50 < 40 and pct200 < 40:
        return {"label": "Bearish Breadth", "tone": "bearish"}
    if pct200 >= 60 and pct50 < 50:
        return {"label": "Narrow Rally", "tone": "amber"}
    if pct50 >= 60 and pct200 < 40:
        return {"label": "Fragile Rebound", "tone": "amber"}
    return {"label": "Mixed Breadth", "tone": "neutral"}


def _pct(numerator: int, denominator: int) -> float | None:
    if denominator <= 0:
        return None
    return round(100.0 * numerator / denominator, 1)


def _round_or_none(value: float | None, digits: int = 1) -> float | None:
    if value is None:
        return None
    return round(value, digits)


def _delta(current: float | None, previous: float | None, digits: int = 1) -> float | None:
    if current is None or previous is None:
        return None
    return round(current - previous, digits)


def shift_calendar_months(day: date, months: int) -> date:
    """Move a date back by whole calendar months, clamping end-of-month dates."""
    month_index = day.year * 12 + (day.month - 1) - months
    year, month0 = divmod(month_index, 12)
    month = month0 + 1
    return date(year, month, min(day.day, calendar.monthrange(year, month)[1]))


# ---------------------------------------------------------------------------
# Core engine
# ---------------------------------------------------------------------------

def build_payloads(conn) -> tuple[dict, dict]:
    """Return (dashboard data.json payload, full-universe screener.json payload)."""
    dates = [row[0] for row in conn.execute("SELECT DISTINCT date FROM prices ORDER BY date")]
    if not dates:
        raise RuntimeError("prices table is empty - run the data update first")
    date_index = {day: i for i, day in enumerate(dates)}
    n_dates = len(dates)
    latest_i = n_dates - 1
    as_of = dates[latest_i]

    # 1-week base session: the session 5 stored sessions before the latest one.
    # Fewer than 6 stored sessions means there is no 1W comparison yet.
    gidx_1w = latest_i - WEEK_SESSIONS if n_dates > WEEK_SESSIONS else None
    base_1w_date = dates[gidx_1w] if gidx_1w is not None else None

    # Base sessions for the 1-, 3- and 6-month price returns: last trading day
    # on or before the same calendar date that many months earlier. For
    # 18 Dec 2026 the 3-month base is 18 Sep 2026 (or the previous session if
    # that day was a holiday).
    as_of_day = date.fromisoformat(as_of)
    return_months = {"1m": 1, "3m": 3, "6m": 6}
    return_gidx: dict[str, int | None] = {}
    return_base_date: dict[str, str | None] = {}
    for label, months in return_months.items():
        target = shift_calendar_months(as_of_day, months).isoformat()
        gidx = bisect_right(dates, target) - 1
        if gidx < 0:
            gidx = None
        return_gidx[label] = gidx
        return_base_date[label] = dates[gidx] if gidx is not None else None
    return3m_gidx = return_gidx["3m"]
    return3m_base_date = return_base_date["3m"]

    # ---- prices grouped by symbol ------------------------------------------------
    # Each day is stored as a gzip blob of lines:
    #   symbol,series,close,prevclose,high,low
    by_symbol: dict[str, list[tuple]] = defaultdict(list)
    for day, blob in conn.execute("SELECT date, data FROM prices ORDER BY date"):
        gidx = date_index[day]
        text = gzip.decompress(blob).decode("utf-8")
        if not text:
            continue
        for line in text.split("\n"):
            symbol, series, close, prevclose, high, low = line.split(",")
            by_symbol[symbol].append(
                (gidx, series == "EQ", float(close), float(prevclose), float(high), float(low))
            )

    # ---- constituents ------------------------------------------------------------
    universe_members: dict[str, list[tuple[str, str, str]]] = {}
    for universe, symbol, company, industry in conn.execute(
        "SELECT universe, symbol, company, industry FROM constituents ORDER BY universe, symbol"
    ):
        universe_members.setdefault(universe, []).append((symbol, company, industry))

    security_info: dict[str, tuple[str, str]] = {}
    try:
        for sym, company, industry in conn.execute("SELECT symbol, company, industry FROM securities"):
            security_info[sym] = (company or sym, industry or OTHER_INDUSTRY)
    except sqlite3.OperationalError:
        pass

    # NSE symbol -> ISIN map from EQUITY_L. Symbols without an entry are
    # ETFs/funds that NSE reports under series EQ but are not companies.
    equity_isin: dict[str, str] = {}
    try:
        for sym, isin in conn.execute("SELECT symbol, isin FROM equity_master"):
            if isin:
                equity_isin[sym] = isin.strip().upper()
    except sqlite3.OperationalError:
        pass

    # BSE-only bars: one gzip blob per session with
    #   isin,close,prevclose,high,low
    # for companies not present in NSE's equity master.
    bse_by_isin: dict[str, list[tuple]] = defaultdict(list)
    bse_latest_isins: set[str] = set()
    try:
        for day, blob in conn.execute("SELECT date, data FROM bse_prices ORDER BY date"):
            gidx = date_index.get(day)
            if gidx is None or not blob:
                continue
            text = gzip.decompress(blob).decode("utf-8")
            if not text:
                continue
            day_isins: set[str] = set()
            for line in text.split("\n"):
                if not line:
                    continue
                isin, close, prevclose, high, low = line.split(",")
                bse_by_isin[isin].append(
                    (gidx, float(close), float(prevclose), float(high), float(low))
                )
                day_isins.add(isin)
            if day_isins:
                bse_latest_isins = day_isins
    except sqlite3.OperationalError:
        pass

    current_nse_eq = {
        sym
        for sym, rows in by_symbol.items()
        if rows and rows[-1][0] == latest_i and rows[-1][1]
    }
    if equity_isin:
        all_india_nse_symbols = {sym for sym in current_nse_eq if sym in equity_isin}
        nse_listed_isins = set(equity_isin.values())
        bse_only_isins = bse_latest_isins - nse_listed_isins
    else:
        # Legacy database without the NSE ISIN map: degrade gracefully to
        # NSE EQ symbols plus any stored BSE-only bars.
        all_india_nse_symbols = set(current_nse_eq)
        bse_only_isins = set(bse_latest_isins)

    symbol_info: dict[str, tuple[str, str]] = {}
    symbol_groups: dict[str, set[str]] = defaultdict(set)
    sector_keys = {s["key"] for s in SECTORS}
    for universe, members in universe_members.items():
        for symbol, company, industry in members:
            symbol_info.setdefault(symbol, (company, industry))
            if universe in sector_keys or universe in (NIFTY50, NIFTY500):
                symbol_groups[symbol].add(universe)

    # ---- index closes ------------------------------------------------------------
    index_by_date: dict[str, dict[str, tuple[float, float | None]]] = defaultdict(dict)
    for day, blob in conn.execute("SELECT date, data FROM index_closes ORDER BY date"):
        closes = json.loads(gzip.decompress(blob).decode("utf-8"))
        for name, values in closes.items():
            index_by_date[day][name] = (values[0], values[1])

    # ---- accumulators ------------------------------------------------------------
    group_keys = [NIFTY50, NIFTY500, ALL, INDIA] + [s["key"] for s in SECTORS]
    metrics = ("adv", "dec", "unch", "total", "highs", "lows", "n50", "above50", "n200", "above200")
    acc: dict[str, dict[str, list[int]]] = {
        key: {metric: [0] * n_dates for metric in metrics} for key in group_keys
    }

    latest_detail: dict[str, dict] = {}
    latest_is_eq: dict[str, bool] = {}
    template_rows: list[dict] = []

    # Every tracked sector index each symbol belongs to (in display order).
    symbol_sectors: dict[str, list[str]] = defaultdict(list)
    for sector in SECTORS:
        for sym, _, _ in universe_members.get(sector["key"], []):
            if sector["key"] not in symbol_sectors[sym]:
                symbol_sectors[sym].append(sector["key"])

    # ---- per-symbol pass: rolling averages and 52-week extremes ------------------
    for symbol, rows in by_symbol.items():
        member_groups = list(symbol_groups.get(symbol, ()))
        eq_groups = [ALL]
        if symbol in all_india_nse_symbols:
            eq_groups.append(INDIA)
        groups_eq = member_groups + [key for key in eq_groups if key not in member_groups]
        groups_non_eq = member_groups

        # Build bars on a corporate-action-adjusted basis.
        # NSE reports an adjusted previous close on ex-dates (splits, bonuses,
        # consolidations). Only large ratios are treated as corporate actions:
        # small differences can be dividend adjustments or data revisions and
        # are not worth rescaling history for.
        bars: list[dict] = []
        last_raw_close: float | None = None
        for gidx, is_eq, close, prevclose, high, low in rows:
            if last_raw_close and last_raw_close > 0 and prevclose and prevclose > 0:
                ratio = prevclose / last_raw_close
                if ratio <= 0.8 or ratio >= 1.25:
                    for old in bars:
                        old["close"] *= ratio
                        old["high"] *= ratio
                        old["low"] *= ratio
            if close > prevclose:
                direction = 1
            elif close < prevclose:
                direction = -1
            else:
                direction = 0
            bars.append(
                {
                    "idx": gidx,
                    "close": close,
                    "high": high,
                    "low": low,
                    "direction": direction,
                    "raw_close": close,
                    "raw_prev": prevclose,
                    "is_eq": is_eq,
                }
            )
            last_raw_close = close

        bar_indices = [bar["idx"] for bar in bars]
        sum50 = 0.0
        sum200 = 0.0
        max_queue: deque[int] = deque()
        min_queue: deque[int] = deque()

        for i, bar in enumerate(bars):
            close = bar["close"]
            high = bar["high"]
            low = bar["low"]

            sum50 += close
            if i >= 50:
                sum50 -= bars[i - 50]["close"]
            sum200 += close
            if i >= 200:
                sum200 -= bars[i - 200]["close"]

            # Queues hold candidate extreme bars among the previous 252 bars.
            while max_queue and max_queue[0] < i - 252:
                max_queue.popleft()
            while min_queue and min_queue[0] < i - 252:
                min_queue.popleft()

            has50 = i >= 49
            has200 = i >= 199
            has52 = i >= 252
            above50 = has50 and close > sum50 / 50.0
            above200 = has200 and close > sum200 / 200.0
            high52 = has52 and high >= bars[max_queue[0]]["high"]
            low52 = has52 and low <= bars[min_queue[0]]["low"]

            while max_queue and bars[max_queue[-1]]["high"] <= high:
                max_queue.pop()
            max_queue.append(i)
            while min_queue and bars[min_queue[-1]]["low"] >= low:
                min_queue.pop()
            min_queue.append(i)

            gidx = bar["idx"]
            direction = bar["direction"]
            # "All NSE Equities" is EQ-series only; index/sector universes also
            # include their non-EQ members (e.g. REIT units, trade-to-trade).
            for key in (groups_eq if bar["is_eq"] else groups_non_eq):
                bucket = acc[key]
                if direction > 0:
                    bucket["adv"][gidx] += 1
                elif direction < 0:
                    bucket["dec"][gidx] += 1
                else:
                    bucket["unch"][gidx] += 1
                bucket["total"][gidx] += 1
                if has50:
                    bucket["n50"][gidx] += 1
                    if above50:
                        bucket["above50"][gidx] += 1
                if has200:
                    bucket["n200"][gidx] += 1
                    if above200:
                        bucket["above200"][gidx] += 1
                if high52:
                    bucket["highs"][gidx] += 1
                if low52:
                    bucket["lows"][gidx] += 1

            if gidx == latest_i and i == len(bars) - 1:
                raw_close = bar["raw_close"]
                raw_prev = bar["raw_prev"]
                change_pct = (raw_close / raw_prev - 1.0) * 100.0 if raw_prev else 0.0
                returns: dict[str, float | None] = {}
                for label, window_gidx in (
                    ("1w", gidx_1w),
                    ("1m", return_gidx["1m"]),
                    ("3m", return_gidx["3m"]),
                    ("6m", return_gidx["6m"]),
                ):
                    value = None
                    if window_gidx is not None:
                        base_pos = bisect_right(bar_indices, window_gidx) - 1
                        if base_pos >= 0 and bars[base_pos]["close"] > 0:
                            value = round(
                                (bar["close"] / bars[base_pos]["close"] - 1.0) * 100.0, 2
                            )
                    returns[label] = value
                latest_is_eq[symbol] = bool(bar["is_eq"])
                latest_detail[symbol] = {
                    "symbol": symbol,
                    "close": round(raw_close, 2),
                    "changePct": round(change_pct, 2),
                    "return1w": returns["1w"],
                    "return1m": returns["1m"],
                    "return3m": returns["3m"],
                    "return6m": returns["6m"],
                    "above50": bool(above50),
                    "above200": bool(above200),
                    "high52": bool(high52),
                    "low52": bool(low52),
                }

    # ---- BSE-only companies: add them to the All India universe ----------------
    # Dual-listed companies are already counted through their NSE bars above;
    # bse_only_isins excludes every ISIN present in NSE's equity master.
    for isin in sorted(bse_only_isins):
        rows = bse_by_isin.get(isin, [])
        if not rows:
            continue
        bars = []
        last_raw_close: float | None = None
        for gidx, close, prevclose, high, low in rows:
            if last_raw_close and last_raw_close > 0 and prevclose and prevclose > 0:
                ratio = prevclose / last_raw_close
                if ratio <= 0.8 or ratio >= 1.25:
                    for old in bars:
                        old["close"] *= ratio
                        old["high"] *= ratio
                        old["low"] *= ratio
            if close > prevclose:
                direction = 1
            elif close < prevclose:
                direction = -1
            else:
                direction = 0
            bars.append(
                {
                    "idx": gidx,
                    "close": close,
                    "high": high,
                    "low": low,
                    "direction": direction,
                }
            )
            last_raw_close = close

        sum50 = 0.0
        sum200 = 0.0
        max_queue: deque[int] = deque()
        min_queue: deque[int] = deque()
        for i, bar in enumerate(bars):
            close = bar["close"]
            high = bar["high"]
            low = bar["low"]
            sum50 += close
            if i >= 50:
                sum50 -= bars[i - 50]["close"]
            sum200 += close
            if i >= 200:
                sum200 -= bars[i - 200]["close"]

            while max_queue and max_queue[0] < i - 252:
                max_queue.popleft()
            while min_queue and min_queue[0] < i - 252:
                min_queue.popleft()

            has50 = i >= 49
            has200 = i >= 199
            has52 = i >= 252
            above50 = has50 and close > sum50 / 50.0
            above200 = has200 and close > sum200 / 200.0
            high52 = has52 and high >= bars[max_queue[0]]["high"]
            low52 = has52 and low <= bars[min_queue[0]]["low"]

            while max_queue and bars[max_queue[-1]]["high"] <= high:
                max_queue.pop()
            max_queue.append(i)
            while min_queue and bars[min_queue[-1]]["low"] >= low:
                min_queue.pop()
            min_queue.append(i)

            bucket = acc[INDIA]
            gidx = bar["idx"]
            direction = bar["direction"]
            if direction > 0:
                bucket["adv"][gidx] += 1
            elif direction < 0:
                bucket["dec"][gidx] += 1
            else:
                bucket["unch"][gidx] += 1
            bucket["total"][gidx] += 1
            if has50:
                bucket["n50"][gidx] += 1
                if above50:
                    bucket["above50"][gidx] += 1
            if has200:
                bucket["n200"][gidx] += 1
                if above200:
                    bucket["above200"][gidx] += 1
            if high52:
                bucket["highs"][gidx] += 1
            if low52:
                bucket["lows"][gidx] += 1

    # ---- helpers to turn accumulators into rows ----------------------------------
    def series_for(key: str) -> list[dict]:
        bucket = acc[key]
        rows: list[dict] = []
        for i, day in enumerate(dates):
            total = bucket["total"][i]
            if total == 0:
                continue
            nifty_close = index_by_date.get(day, {}).get("NIFTY 50", (None, None))[0]
            rows.append(
                {
                    "date": day,
                    "adv": bucket["adv"][i],
                    "dec": bucket["dec"][i],
                    "unch": bucket["unch"][i],
                    "total": total,
                    "highs": bucket["highs"][i],
                    "lows": bucket["lows"][i],
                    "pct50": _pct(bucket["above50"][i], bucket["n50"][i]),
                    "pct200": _pct(bucket["above200"][i], bucket["n200"][i]),
                    "nifty": nifty_close,
                }
            )
        return rows

    def universe_block(key: str) -> dict:
        history_all = series_for(key)
        if not history_all:
            raise RuntimeError(f"no data for universe {key}")
        last = history_all[-1]
        prev = history_all[-2] if len(history_all) > 1 else None

        adv, dec, unch, total = last["adv"], last["dec"], last["unch"], last["total"]
        ratio = round(adv / dec, 2) if dec > 0 else None
        net_adv = adv - dec
        net_hl = last["highs"] - last["lows"]

        current = {
            "adv": adv,
            "dec": dec,
            "unch": unch,
            "total": total,
            "advPct": _pct(adv, total),
            "decPct": _pct(dec, total),
            "advDecRatio": ratio,
            "netAdvances": net_adv,
            "highs": last["highs"],
            "lows": last["lows"],
            "netHighLow": net_hl,
            "pct50": last["pct50"],
            "pct200": last["pct200"],
            "deltaPct50": _delta(last["pct50"], prev["pct50"]) if prev else None,
            "deltaPct200": _delta(last["pct200"], prev["pct200"]) if prev else None,
            "above50Count": acc[key]["above50"][latest_i],
            "dma50Count": acc[key]["n50"][latest_i],
            "above200Count": acc[key]["above200"][latest_i],
            "dma200Count": acc[key]["n200"][latest_i],
            "regime200": regime_from_pct200(last["pct200"]),
            "signal": breadth_signal(last["pct50"], last["pct200"]),
        }

        if key == INDIA:
            configured = len(all_india_nse_symbols) + len(bse_only_isins)
        elif key == ALL:
            configured = total
        else:
            configured = len(universe_members.get(key, []))

        return {
            "label": UNIVERSE_LABELS[key],
            "count": total,
            "configuredCount": configured,
            "current": current,
            "history": history_all[-HISTORY_DAYS:],
            "lastDate": last["date"],
            "prevDate": prev["date"] if prev else None,
        }

    universes = {key: universe_block(key) for key in (NIFTY50, NIFTY500, ALL, INDIA)}

    # ---- sector matrix (latest day) ---------------------------------------------
    def latest_index_close(name: str) -> tuple[str | None, float | None, float | None]:
        best_day: str | None = None
        for day in dates[: latest_i + 1][::-1]:
            if name in index_by_date.get(day, {}):
                close, change = index_by_date[day][name]
                return day, close, change
        return best_day, None, None

    sectors_out: list[dict] = []
    for sector in SECTORS:
        key = sector["key"]
        members = universe_members.get(key, [])
        member_details = [latest_detail[sym] for sym, _, _ in members if sym in latest_detail]

        advances = acc[key]["adv"][latest_i]
        declines = acc[key]["dec"][latest_i]
        unchanged = acc[key]["unch"][latest_i]
        count = acc[key]["total"][latest_i]

        idx_day, idx_close, idx_change = latest_index_close(sector["index_name"])
        change_source = "index"
        change_1d = idx_change if (idx_day == as_of and idx_change is not None) else None
        if change_1d is None:
            change_source = "constituents"
            if member_details:
                change_1d = round(
                    sum(d["changePct"] for d in member_details) / len(member_details), 2
                )

        # Sector 3-month return: official sector index close vs. its close on
        # the base session. If the index close is missing at either end (for
        # example a newly launched index), fall back to the equal-weight mean
        # 3-month return of the sector's member stocks, flagged in the payload.
        base_idx = (
            index_by_date.get(return3m_base_date, {}).get(sector["index_name"])
            if return3m_base_date
            else None
        )
        base_idx_close = base_idx[0] if base_idx else None
        if idx_day == as_of and idx_close and base_idx_close:
            change_3m = round((idx_close / base_idx_close - 1.0) * 100.0, 2)
            change_3m_source = "index"
        else:
            member_returns = [d["return3m"] for d in member_details if d["return3m"] is not None]
            change_3m = (
                round(sum(member_returns) / len(member_returns), 2) if member_returns else None
            )
            change_3m_source = "constituents"

        # Sector 1-week return: official sector index close vs. its close on the
        # session 5 stored sessions earlier. Same equal-weight fallback as 3M.
        base_1w_idx = (
            index_by_date.get(base_1w_date, {}).get(sector["index_name"])
            if base_1w_date
            else None
        )
        base_1w_close = base_1w_idx[0] if base_1w_idx else None
        if idx_day == as_of and idx_close and base_1w_close:
            change_1w = round((idx_close / base_1w_close - 1.0) * 100.0, 2)
            change_1w_source = "index"
        else:
            member_returns_1w = [
                d["return1w"] for d in member_details if d["return1w"] is not None
            ]
            change_1w = (
                round(sum(member_returns_1w) / len(member_returns_1w), 2)
                if member_returns_1w
                else None
            )
            change_1w_source = "constituents"

        # Last 22 stored sessions from the existing breadth series, paired with
        # the sector index's official close for that date (null when unavailable).
        # `total` is omitted from sector rows to keep the payload compact.
        sector_history: list[dict] = []
        for row in series_for(key)[-SECTOR_HISTORY_DAYS:]:
            idx_row = index_by_date.get(row["date"], {}).get(sector["index_name"])
            sector_history.append(
                {
                    "date": row["date"],
                    "adv": row["adv"],
                    "dec": row["dec"],
                    "unch": row["unch"],
                    "highs": row["highs"],
                    "lows": row["lows"],
                    "pct50": row["pct50"],
                    "pct200": row["pct200"],
                    "indexClose": idx_row[0] if idx_row else None,
                }
            )

        sectors_out.append(
            {
                "key": key,
                "name": sector["name"],
                "indexName": sector["index_name"],
                "indexClose": idx_close,
                "count": count,
                "configuredCount": len(members),
                "change1d": _round_or_none(change_1d, 2),
                "changeSource": change_source,
                "change1w": change_1w,
                "change1wSource": change_1w_source,
                "change3m": change_3m,
                "change3mSource": change_3m_source,
                "advances": advances,
                "declines": declines,
                "unchanged": unchanged,
                "pct50": _pct(acc[key]["above50"][latest_i], acc[key]["n50"][latest_i]),
                "pct200": _pct(acc[key]["above200"][latest_i], acc[key]["n200"][latest_i]),
                "highs": acc[key]["highs"][latest_i],
                "lows": acc[key]["lows"][latest_i],
                "netHighLow": acc[key]["highs"][latest_i] - acc[key]["lows"][latest_i],
                "history": sector_history,
            }
        )

    # ---- benchmark ----------------------------------------------------------------
    def benchmark_block(name: str) -> dict:
        day, close, change = latest_index_close(name)
        return {"date": day, "close": _round_or_none(close, 2), "changePct": _round_or_none(change, 2)}

    generated_at = datetime.now(IST).isoformat(timespec="seconds")

    # Stock-level dataset for the Screener and sector detail dialogs: every
    # NSE EQ-series stock plus any tracked-index member (even non-EQ units).
    screener_stocks: list[dict] = []
    for sym in sorted(latest_detail):
        detail = latest_detail[sym]
        member_sectors = list(symbol_sectors.get(sym, []))
        if not latest_is_eq.get(sym) and not member_sectors:
            continue
        fallback_name, fallback_industry = symbol_info.get(sym, (sym, ""))
        sec_name, sec_industry = security_info.get(sym, (None, None))
        screener_stocks.append(
            {
                "symbol": sym,
                "name": sec_name or fallback_name or sym,
                "industry": sec_industry or fallback_industry or OTHER_INDUSTRY,
                "sectors": member_sectors,
                "close": detail["close"],
                "changePct": detail["changePct"],
                "return1w": detail["return1w"],
                "return1m": detail["return1m"],
                "return3m": detail["return3m"],
                "return6m": detail["return6m"],
                "above50": detail["above50"],
                "above200": detail["above200"],
                "high52": detail["high52"],
                "low52": detail["low52"],
            }
        )
    industries = sorted(
        {s["industry"] for s in screener_stocks if s["industry"] != OTHER_INDUSTRY}
    )
    if any(s["industry"] == OTHER_INDUSTRY for s in screener_stocks):
        industries.append(OTHER_INDUSTRY)
    screener_payload = {
        "schemaVersion": 1,
        "meta": {
            "asOf": as_of,
            "generatedAt": generated_at,
            "return1wBaseDate": base_1w_date,
            "return1mBaseDate": return_base_date["1m"],
            "return3mBaseDate": return3m_base_date,
            "return6mBaseDate": return_base_date["6m"],
            "stockCount": len(screener_stocks),
            "trackedSectors": len(sectors_out),
            "industryCount": len(industries),
            "notes": [
                "Every NSE EQ-series stock is included; sector membership follows NSE's tracked sectoral index constituent lists.",
                "Industry tags come from the NSE Nifty Total Market and Nifty Microcap 250 constituent lists (and sectoral index lists); stocks without an official tag are grouped as Other / Unclassified.",
            ],
        },
        "industries": industries,
        "stocks": screener_stocks,
    }

    payload = {
        "schemaVersion": 1,
        "meta": {
            "asOf": as_of,
            "generatedAt": generated_at,
            "source": "NSE and BSE end-of-day Bhavcopy (UDiFF), NSE index closes, NSE index constituents",
            "priceHistoryStart": dates[0],
            "tradingDaysStored": n_dates,
            "historyDays": HISTORY_DAYS,
            "return1wBaseDate": base_1w_date,
            "return1mBaseDate": return_base_date["1m"],
            "return3mBaseDate": return3m_base_date,
            "return6mBaseDate": return_base_date["6m"],
            "latestIndexDate": benchmark_block("NIFTY 50")["date"],
            "notes": [
                "End-of-day data only; refreshed automatically after NSE publishes the daily Bhavcopy.",
                "Index membership is NSE's current constituent list applied across history.",
                "Indicators use at least 50 / 200 / 252 trading sessions of history per stock; counts exclude stocks with shorter history.",
                "1-week figures compare the latest session with the session 5 stored trading sessions earlier (1D = 1 session, 1W = 5 sessions, 1M = 22 sessions); holidays are skipped by stepping through stored sessions.",
                "Stock-level lists for every NSE EQ stock live in data/screener.json; data.json keeps universe and sector-index aggregates.",
                "All India Equities combines every NSE EQ-series company with BSE mainboard regular-settlement companies not listed on NSE, deduplicated by ISIN; BSE-only companies use BSE closes, and SME, trade-to-trade and fund/trust lines are excluded.",
            ],
        },
        "benchmark": {
            "nifty50": benchmark_block("NIFTY 50"),
            "nifty500": benchmark_block("NIFTY 500"),
        },
        "universes": universes,
        "sectors": sectors_out,
    }
    return payload, screener_payload


def build_payload(conn) -> dict:
    return build_payloads(conn)[0]
