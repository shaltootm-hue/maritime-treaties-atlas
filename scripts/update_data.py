#!/usr/bin/env python3
"""
Rebuild src/data/maritimeData.json from:
  1. data/x-Status.xlsx (IMO Status of Treaties Excel workbook)
  2. Live UN Treaty Collection Chapter XXI tables (UNCLOS 1982, Part XI 1994,
     UN Fish Stocks 1995, and BBNJ High Seas Agreement 2023)

Uses only the Python 3 standard library so it runs anywhere with zero pip installs.
"""

import datetime
import html as htmllib
import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX_PATH = os.path.join(ROOT, "data", "x-Status.xlsx")
OUT_PATH = os.path.join(ROOT, "src", "data", "maritimeData.json")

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


def parse_imo_xlsx(path: str):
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

    return as_of_imo, conventions, entities


def clean_html(s: str) -> str:
    s = re.sub(r"<sup[^>]*>.*?</sup>", "", s, flags=re.S | re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", htmllib.unescape(s)).strip()


def fetch_un_parties(url: str) -> set[str]:
    req = urllib.request.Request(url, headers={"User-Agent": "MaritimeTreatiesAtlas/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read().decode("utf-8", errors="ignore")
    m = re.search(r'<table[^>]*id="[^"]*tblgrid[^"]*"[^>]*>(.*?)</table>', raw, re.S | re.I)
    if not m:
        raise RuntimeError(f"Could not locate participant table at {url}")
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", m.group(1), re.S | re.I)
    parties = set()
    for r in rows[1:]:
        cols = [clean_html(c) for c in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", r, re.S | re.I)]
        if len(cols) >= 3 and cols[0] and cols[-1]:
            parties.add(cols[0])
    return parties


def main():
    as_of_imo, imo_convs, imo_entities = parse_imo_xlsx(XLSX_PATH)

    # Ensure State of Palestine is present for UNCLOS / Part XI / BBNJ coverage
    if not any(e["n"].lower() == "state of palestine" for e in imo_entities):
        imo_entities.append({"n": "State of Palestine", "t": "S", "s": "." * len(imo_convs)})

    ent_by_lower = {e["n"].lower(): i for i, e in enumerate(imo_entities)}

    un_convs = []
    un_party_sets = []
    for idx, (title, url) in enumerate(UN_TREATIES):
        raw_parties = fetch_un_parties(url)
        matched = set()
        for p in raw_parties:
            k = p.lower()
            target = UN_ALIASES.get(k, k)
            if target in ent_by_lower:
                matched.add(ent_by_lower[target])
            else:
                print(f"Warning: unmatched UN party '{p}' in {title}")
        un_convs.append({"i": idx, "n": title, "c": "UN Law of the Sea", "o": "UN"})
        un_party_sets.append(matched)
        print(f"Loaded {title}: {len(matched)} parties")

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
    main()
