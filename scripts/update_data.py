#!/usr/bin/env python3
"""
Rebuild src/data/maritimeData.json from:
  1. IMO Status of Treaties Excel workbook (downloaded from IMO's fixed URL to a
     temporary file outside the repo, validated, parsed, and deleted; or read from
     a local path via --xlsx)
  2. Live UN Treaty Collection Chapter XXI tables (UNCLOS 1982, Part XI 1994,
     UN Fish Stocks 1995, and BBNJ High Seas Agreement 2023)

Uses only the Python 3 standard library so it runs anywhere with zero pip installs.
"""

import argparse
import datetime
import html as htmllib
import json
import os
import re
import sys
import tempfile
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(ROOT, "src", "data", "maritimeData.json")

DEFAULT_XLSX_URL = (
    "https://wwwcdn.imo.org/localresources/en/About/Conventions/StatusOfConventions/x-Status.xlsx"
)
BROWSER_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
DOWNLOAD_TIMEOUT = 60

UN_TREATIES = [
    ("UNCLOS 1982 (Law of the Sea)", "https://treaties.un.org/Pages/ViewDetails.aspx?chapter=21&clang=_en&mtdsg_no=XXI-6&src=TREATY"),
    ("UNCLOS Part XI Agreement 1994", "https://treaties.un.org/Pages/ViewDetails.aspx?chapter=21&clang=_en&mtdsg_no=XXI-6-a&src=TREATY"),
    ("UN Fish Stocks Agreement 1995", "https://treaties.un.org/Pages/ViewDetails.aspx?chapter=21&clang=_en&mtdsg_no=XXI-7&src=TREATY"),
    ("BBNJ Agreement 2023 (High Seas)", "https://treaties.un.org/Pages/ViewDetails.aspx?chapter=21&clang=_en&mtdsg_no=XXI-10&src=TREATY"),
]

UN_ALIASES = {
    "antigua and barbuda": "antigua & barbuda",
    "bahamas (the)": "bahamas",
    "bosnia and herzegovina": "bosnia & herzegovina",
    "côte d'ivoire": "cote d'ivoire",
    "czech republic": "czechia",
    "democratic people's republic of korea": "dem. people's rep. korea",
    "democratic republic of the congo": "dem. rep. of the congo",
    "eswatini": "eswatini (former swaziland)",
    "lao people's democratic republic": "lao people's dem. rep.",
    "micronesia (federated states of)": "micronesia (fed. states of)",
    "naoero": "nauru",
    "netherlands (kingdom of the)": "netherlands (kingdom of)",
    "saint vincent and the grenadines": "st. vincent & grenadines",
    "sao tome and principe": "sao tome & principe",
    "st. kitts and nevis": "saint kitts and nevis",
    "st. lucia": "saint lucia",
    "st. vincent and the grenadines": "st. vincent & grenadines",
    "trinidad and tobago": "trinidad & tobago",
    "united kingdom of great britain and northern ireland": "united kingdom",
    "united republic of tanzania": "united rep. of tanzania",
    "united states of america": "united states",
    "venezuela (bolivarian republic of)": "venezuela",
}


def col_to_idx(col_str: str) -> int:
    idx = 0
    for ch in col_str:
        idx = idx * 26 + (ord(ch) - ord("A") + 1)
    return idx


def classify_imo(name: str) -> str:
    u = name.upper()
    if "IMO CONVENTION" in u:
        return "Governance"
    if any(k in u for k in ["SOLAS", "LOAD LINES", "TONNAGE", "COLREG", "CSC", "SFV", "CAPE TOWN", "STCW", "SAR", "STP", "IMSO", "INMARSAT"]):
        return "Safety & Navigation"
    if any(k in u for k in ["MARPOL", "LONDON", "INTERVENTION", "OPRC", "ANTI FOULING", "BALLASTWATER", "HONG KONG"]):
        return "Marine Environment"
    if any(k in u for k in ["CLC", "FUND", "NUCLEAR", "PAL", "LLMC", "HNS", "BUNKERS", "NAIROBI"]):
        return "Liability & Compensation"
    return "Security, Salvage & Facilitation"


def validate_xlsx(path: str) -> None:
    """Verify the file has a ZIP signature and contains a recognised worksheet."""
    with open(path, "rb") as f:
        sig = f.read(4)
    if sig != b"PK\x03\x04":
        raise RuntimeError("Downloaded file is not a valid .xlsx (missing ZIP signature)")

    try:
        with zipfile.ZipFile(path) as z:
            names = set(z.namelist())
            if "xl/worksheets/sheet1.xml" not in names:
                raise RuntimeError("Workbook is missing xl/worksheets/sheet1.xml")
            sheet_root = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
            ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
            if sheet_root.find(".//m:sheetData/m:row", ns) is None:
                raise RuntimeError("Workbook sheet1.xml contains no recognisable rows")
    except zipfile.BadZipFile as exc:
        raise RuntimeError(f"File is not a valid ZIP/.xlsx archive: {exc}") from exc


def download_imo_xlsx(url: str) -> str:
    """Download IMO x-Status.xlsx to a temporary file outside the repo and validate it."""
    tmp_path = None
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": BROWSER_USER_AGENT,
                "Accept": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream,*/*",
            },
        )
        with tempfile.NamedTemporaryFile(prefix="imo-x-status-", suffix=".xlsx", delete=False) as tmp:
            tmp_path = tmp.name
            with urllib.request.urlopen(req, timeout=DOWNLOAD_TIMEOUT) as resp:
                data = resp.read()
            if not data:
                raise RuntimeError("Empty response body")
            tmp.write(data)

        validate_xlsx(tmp_path)
        return tmp_path
    except Exception as exc:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
        raise RuntimeError(f"Could not download x-Status.xlsx from IMO ({url}): {exc}") from exc


def parse_imo_xlsx(path: str):
    validate_xlsx(path)
    with zipfile.ZipFile(path) as z:
        ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
        ss = []
        if "xl/sharedStrings.xml" in z.namelist():
            sst = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in sst.findall("m:si", ns):
                ss.append("".join(t.text or "" for t in si.findall(".//m:t", ns)))

        root = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
        grid = {}
        max_col = 0
        for row in root.findall(".//m:sheetData/m:row", ns):
            r = int(row.attrib["r"])
            grid[r] = {}
            for c in row.findall("m:c", ns):
                m = re.match(r"([A-Z]+)(\d+)", c.attrib["r"])
                col = col_to_idx(m.group(1))
                max_col = max(max_col, col)
                t = c.attrib.get("t")
                v_el = c.find("m:v", ns)
                val = v_el.text if v_el is not None else None
                if t == "s" and val is not None:
                    val = ss[int(val)]
                elif t == "inlineStr":
                    val = "".join(x.text or "" for x in c.findall(".//m:t", ns))
                grid[r][col] = val

    header_a1 = grid.get(1, {}).get(1) or ""
    date_match = re.search(r"As at\s+([0-9]{1,2}\s+[A-Za-z]+\s+[0-9]{4})", header_a1)
    as_of_imo = date_match.group(1) if date_match else datetime.date.today().strftime("%-d %B %Y")

    conventions = []
    conv_cols = []
    for c in range(2, max_col + 1):
        val = (grid.get(1, {}).get(c) or "").strip()
        if val:
            conventions.append(re.sub(r"\s+", " ", val))
            conv_cols.append(c)

    entities = []
    in_assoc = False
    for r in sorted(grid.keys()):
        if r == 1:
            continue
        raw_name = grid[r].get(1)
        if not raw_name or not raw_name.strip():
            continue
        name = re.sub(r"\s+", " ", raw_name.strip())
        low = name.lower()
        if low.startswith("x=") or low.startswith("d=") or "ratification" in low:
            break
        if "associate" in low and "member" in low:
            in_assoc = True
            continue
        etype = "S"
        if low == "european union":
            etype = "R"
        elif in_assoc:
            etype = "A"
        chars = []
        for col in conv_cols:
            v = (grid[r].get(col) or "").strip().lower()
            chars.append("x" if v == "x" else "d" if v == "d" else ".")
        entities.append({"n": name, "t": etype, "s": "".join(chars)})

    if not conventions or not entities:
        raise RuntimeError(
            "Workbook sheet1.xml did not contain recognisable IMO conventions and entities"
        )

    return as_of_imo, conventions, entities


def clean_html(s: str) -> str:
    s = re.sub(r"<sup[^>]*>.*?</sup>", "", s, flags=re.S | re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", htmllib.unescape(s)).strip()


def fetch_un_parties(url: str) -> tuple[set[str], int | None]:
    req = urllib.request.Request(url, headers={"User-Agent": "MaritimeTreatiesAtlas/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read().decode("utf-8", errors="ignore")
    pub_m = re.search(r"Parties\s*:\s*(\d+)", raw, re.I)
    published_parties = int(pub_m.group(1)) if pub_m else None
    m = re.search(r'<table[^>]*id="[^"]*tblgrid[^"]*"[^>]*>(.*?)</table>', raw, re.S | re.I)
    if not m:
        raise RuntimeError(f"Could not locate participant table at {url}")
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", m.group(1), re.S | re.I)
    parties = set()
    for r in rows[1:]:
        cols = [clean_html(c) for c in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", r, re.S | re.I)]
        if len(cols) >= 3 and cols[0] and cols[-1]:
            parties.add(cols[0])
    return parties, published_parties


def parse_args():
    parser = argparse.ArgumentParser(
        description="Rebuild src/data/maritimeData.json from IMO x-Status.xlsx and UN Treaty Collection."
    )
    parser.add_argument(
        "--xlsx",
        metavar="PATH",
        help="Path to a local IMO x-Status.xlsx workbook (fallback instead of downloading from IMO).",
    )
    parser.add_argument(
        "--xlsx-url",
        default=DEFAULT_XLSX_URL,
        metavar="URL",
        help=f"URL to download IMO x-Status.xlsx from (default: {DEFAULT_XLSX_URL}).",
    )
    parser.add_argument(
        "--unmatched-out",
        metavar="PATH",
        help="Optional path to write unmatched UN party names as JSON.",
    )
    parser.add_argument(
        "--audit-out",
        metavar="PATH",
        help="Optional path to write IMO/UN published-vs-parsed party count audit JSON.",
    )
    return parser.parse_args()


def main():
    args = parse_args()

    tmp_xlsx = None
    try:
        if args.xlsx:
            if not os.path.isfile(args.xlsx):
                raise RuntimeError(f"Local workbook not found: {args.xlsx}")
            xlsx_path = args.xlsx
            print(f"Using local IMO workbook: {xlsx_path}")
        else:
            print(f"Downloading IMO workbook from {args.xlsx_url} ...")
            tmp_xlsx = download_imo_xlsx(args.xlsx_url)
            xlsx_path = tmp_xlsx

        as_of_imo, imo_convs, imo_entities = parse_imo_xlsx(xlsx_path)
    finally:
        if tmp_xlsx and os.path.exists(tmp_xlsx):
            try:
                os.unlink(tmp_xlsx)
            except OSError:
                pass

    # Ensure State of Palestine is present for UNCLOS / Part XI / BBNJ coverage
    if not any(e["n"].lower() == "state of palestine" for e in imo_entities):
        imo_entities.append({"n": "State of Palestine", "t": "S", "s": "." * len(imo_convs)})

    ent_by_lower = {e["n"].lower(): i for i, e in enumerate(imo_entities)}

    un_convs = []
    un_party_sets = []
    un_audit = []
    unmatched = []
    for idx, (title, url) in enumerate(UN_TREATIES):
        raw_parties, published_parties = fetch_un_parties(url)
        matched = set()
        for p in sorted(raw_parties):
            k = p.lower()
            target = UN_ALIASES.get(k, k)
            if target in ent_by_lower:
                matched.add(ent_by_lower[target])
            else:
                print(f"Warning: unmatched UN party '{p}' in {title}")
                unmatched.append({"treaty": title, "name": p})
        un_convs.append({"i": idx, "n": title, "c": "UN Law of the Sea", "o": "UN"})
        un_party_sets.append(matched)
        un_audit.append(
            {
                "i": idx,
                "name": title,
                "published_parties": published_parties,
                "parsed_rows": len(raw_parties),
                "matched_parties": len(matched),
            }
        )
        print(f"Loaded {title}: {len(matched)} parties (UNTC published: {published_parties})")

    if args.unmatched_out:
        with open(args.unmatched_out, "w", encoding="utf-8") as uf:
            json.dump(unmatched, uf, indent=2)

    if args.audit_out:
        imo_audit = []
        for offset, cname in enumerate(imo_convs):
            states_x = sum(1 for e in imo_entities if e["t"] == "S" and e["s"][offset] == "x")
            eu_x = sum(1 for e in imo_entities if e["t"] == "R" and e["s"][offset] == "x")
            assoc_x = sum(1 for e in imo_entities if e["t"] == "A" and e["s"][offset] == "x")
            den_sr = sum(1 for e in imo_entities if e["t"] != "A" and e["s"][offset] == "d")
            imo_audit.append(
                {
                    "i": offset + len(un_convs),
                    "name": cname,
                    "imo_states_rows": states_x,
                    "eu_rows": eu_x,
                    "assoc_rows": assoc_x,
                    "denounced_sr": den_sr,
                }
            )
        audit_payload = {
            "asOfIMO": as_of_imo,
            "asOfUN": datetime.date.today().strftime("%-d %B %Y"),
            "imo_workbook_has_summary_counts": False,
            "imo_counts": imo_audit,
            "un_counts": un_audit,
        }
        with open(args.audit_out, "w", encoding="utf-8") as af:
            json.dump(audit_payload, af, indent=2)

    merged_convs = un_convs + [
        {"i": i + len(un_convs), "n": n, "c": classify_imo(n), "o": "IMO"}
        for i, n in enumerate(imo_convs)
    ]

    merged_entities = []
    for e_idx, e in enumerate(imo_entities):
        prefix = "".join("x" if e_idx in ps else "." for ps in un_party_sets)
        merged_entities.append({"n": e["n"], "t": e["t"], "s": prefix + e["s"]})

    payload = {
        "asOfIMO": as_of_imo,
        "asOfUN": datetime.date.today().strftime("%-d %B %Y"),
        "conventions": merged_convs,
        "entities": merged_entities,
    }
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"))
    print(f"Wrote {OUT_PATH} ({len(merged_convs)} conventions, {len(merged_entities)} entities)")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        sys.exit(1)
