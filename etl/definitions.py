# Single source of truth for universes, sectors and remote NSE file names.
# Used by both the downloader (update.py) and the metrics engine (compute.py).

# NSE moved its daily Bhavcopy to the "UDiFF" format on 8 July 2024.
# The downloader below targets that format, so history cannot start earlier.
UDIFF_START_DATE = "2024-07-08"

NIFTY50 = "nifty50"
NIFTY500 = "nifty500"
ALL = "all"
INDIA = "india"

# BSE mainboard groups in normal rolling settlement. T / XT / Z / P / R etc.
# trade on a trade-to-trade basis; M / MT / MS / TS are the SME platform; E / F /
# G / IF are funds, debt and trusts. Only A, B and X are regular mainboard
# equity companies (X is BSE-only but still normal rolling settlement).
BSE_REGULAR_GROUPS = frozenset({"A", "B", "X"})

# Market-cap based universes downloaded from NSE index constituent files.
UNIVERSES = [
    {"key": NIFTY50, "label": "NIFTY 50", "file": "nifty50", "source_name": "Nifty 50"},
    {"key": NIFTY500, "label": "NIFTY 500", "file": "nifty500", "source_name": "Nifty 500"},
]

# The 11 sectoral indices shown in the dashboard, in display order.
#   key          : internal identifier (also the `universe` value in the constituents table)
#   name         : label shown on screen
#   index_name   : canonical name stored in the index_closes table
#   source_name  : exact "Index Name" found in NSE's ind_close_all_*.csv
#   file         : NSE constituent file is ind_<file>list.csv
SECTORS = [
    {"key": "bank", "name": "NIFTY Bank", "index_name": "NIFTY BANK", "source_name": "Nifty Bank", "file": "niftybank"},
    {"key": "it", "name": "NIFTY IT", "index_name": "NIFTY IT", "source_name": "Nifty IT", "file": "niftyit"},
    {"key": "auto", "name": "NIFTY Auto", "index_name": "NIFTY AUTO", "source_name": "Nifty Auto", "file": "niftyauto"},
    {"key": "pharma", "name": "NIFTY Pharma", "index_name": "NIFTY PHARMA", "source_name": "Nifty Pharma", "file": "niftypharma"},
    {"key": "fmcg", "name": "NIFTY FMCG", "index_name": "NIFTY FMCG", "source_name": "Nifty FMCG", "file": "niftyfmcg"},
    {"key": "metal", "name": "NIFTY Metal", "index_name": "NIFTY METAL", "source_name": "Nifty Metal", "file": "niftymetal"},
    {"key": "energy", "name": "NIFTY Energy", "index_name": "NIFTY ENERGY", "source_name": "Nifty Energy", "file": "niftyenergy"},
    {"key": "realty", "name": "NIFTY Realty", "index_name": "NIFTY REALTY", "source_name": "Nifty Realty", "file": "niftyrealty"},
    {"key": "infra", "name": "NIFTY Infra", "index_name": "NIFTY INFRA", "source_name": "Nifty Infrastructure", "file": "niftyinfra"},
    {"key": "psubank", "name": "NIFTY PSU Bank", "index_name": "NIFTY PSU BANK", "source_name": "Nifty PSU Bank", "file": "niftypsubank"},
    {"key": "media", "name": "NIFTY Media", "index_name": "NIFTY MEDIA", "source_name": "Nifty Media", "file": "niftymedia"},
    {"key": "healthcare", "name": "NIFTY Healthcare", "index_name": "NIFTY HEALTHCARE", "source_name": "Nifty Healthcare Index", "file": "niftyhealthcare"},
    {"key": "finance", "name": "NIFTY Financial Services", "index_name": "NIFTY FINANCIAL SERVICES", "source_name": "Nifty Financial Services", "file": "niftyfinance"},
    {"key": "consumerdurables", "name": "NIFTY Consumer Durables", "index_name": "NIFTY CONSUMER DURABLES", "source_name": "Nifty Consumer Durables", "file": "niftyconsumerdurables"},
    {"key": "oilgas", "name": "NIFTY Oil & Gas", "index_name": "NIFTY OIL & GAS", "source_name": "Nifty Oil & Gas", "file": "niftyoilgas"},
]

# NSE index constituent files that carry the official Industry tag for stocks.
# Nifty Total Market covers the top ~750 companies and Nifty Microcap 250 adds
# the next tier; together they classify roughly a thousand stocks. Every other
# EQ stock is reported as "Other / Unclassified" rather than guessed.
INDUSTRY_FILES = [
    {"key": "niftytotalmarket", "file": "niftytotalmarket_list"},
    {"key": "niftymicrocap250", "file": "niftymicrocap250_list"},
]
OTHER_INDUSTRY = "Other / Unclassified"

# Canonical index names we keep from NSE's daily "all indices" close file.
BENCHMARK_NAMES = {
    "nifty 50": "NIFTY 50",
    "nifty 500": "NIFTY 500",
}

# Lower-cased source index name -> canonical name.
INDEX_NAME_MAP = {
    **BENCHMARK_NAMES,
    **{s["source_name"].lower(): s["index_name"] for s in SECTORS},
}
