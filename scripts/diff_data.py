#!/usr/bin/env python3
"""
Compare two maritimeData.json files (old vs new) and emit a readable Markdown
changes report for data-update pull requests.

Usage:
  python3 scripts/diff_data.py <old.json> <new.json> [--unmatched <unmatched.json>]
"""

import argparse
import json
import os
import sys


def load_json(path: str):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def load_treaty_short_names():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    path = os.path.join(root, "src", "data", "treatyNames.json")
    if os.path.isfile(path):
        return {t["i"]: t["short"] for t in load_json(path)}
    return {}


def compute_totals(data):
    convs = data.get("conventions", [])
    entities = data.get("entities", [])
    total_rat = 0
    total_den = 0
    per_treaty = {}
    for c in convs:
        idx = c["i"]
        rat_sr = 0
        den_sr = 0
        states_x = 0
        eu_x = 0
        assoc_x = 0
        for e in entities:
            s = e["s"]
            ch = s[idx] if idx < len(s) else "."
            t = e.get("t", "S")
            if ch == "x":
                total_rat += 1
                if t == "A":
                    assoc_x += 1
                else:
                    rat_sr += 1
                    if t == "R":
                        eu_x += 1
                    else:
                        states_x += 1
            elif ch == "d":
                total_den += 1
                if t != "A":
                    den_sr += 1
        per_treaty[c["n"]] = {
            "ratified": rat_sr,
            "denounced": den_sr,
            "states_x": states_x,
            "eu_x": eu_x,
            "assoc_x": assoc_x,
        }
    return {
        "conventions": len(convs),
        "entities": len(entities),
        "ratifications": total_rat,
        "denunciations": total_den,
        "per_treaty": per_treaty,
    }


def fmt_delta(before: int, after: int) -> str:
    diff = after - before
    if diff > 0:
        return f"+{diff}"
    return str(diff)


def build_report(old_data, new_data, unmatched=None, audit=None) -> str:
    old_totals = compute_totals(old_data)
    new_totals = compute_totals(new_data)
    short_names = load_treaty_short_names()

    old_convs = {c["n"]: c["i"] for c in old_data.get("conventions", [])}
    new_convs = {c["n"]: c["i"] for c in new_data.get("conventions", [])}
    old_ents = {e["n"]: e["s"] for e in old_data.get("entities", [])}
    new_ents = {e["n"]: e["s"] for e in new_data.get("entities", [])}

    all_ent_names = sorted(set(old_ents.keys()) | set(new_ents.keys()))
    all_conv_names = [c["n"] for c in new_data.get("conventions", [])]
    for c in old_data.get("conventions", []):
        if c["n"] not in new_convs:
            all_conv_names.append(c["n"])

    lines = []
    lines.append("## Maritime Treaties Atlas — Data Update Report")
    lines.append("")
    lines.append("### Source \"As Of\" Dates")
    lines.append("")
    lines.append("| Source | Previous | New |")
    lines.append("| --- | --- | --- |")
    lines.append(f"| IMO Status of Treaties (`x-Status.xlsx`) | {old_data.get('asOfIMO', '—')} | {new_data.get('asOfIMO', '—')} |")
    lines.append(f"| UN Treaty Collection (Ch. XXI) | {old_data.get('asOfUN', '—')} | {new_data.get('asOfUN', '—')} |")
    lines.append("")

    lines.append("### Summary Totals (Before vs. After)")
    lines.append("")
    lines.append("| Metric | Before | After | Change |")
    lines.append("| --- | ---: | ---: | ---: |")
    lines.append(
        f"| Tracked treaties | {old_totals['conventions']} | {new_totals['conventions']} | {fmt_delta(old_totals['conventions'], new_totals['conventions'])} |"
    )
    lines.append(
        f"| Tracked States & entities | {old_totals['entities']} | {new_totals['entities']} | {fmt_delta(old_totals['entities'], new_totals['entities'])} |"
    )
    lines.append(
        f"| Active ratifications (`x`) | {old_totals['ratifications']} | {new_totals['ratifications']} | {fmt_delta(old_totals['ratifications'], new_totals['ratifications'])} |"
    )
    lines.append(
        f"| Denunciations (`d`) | {old_totals['denunciations']} | {new_totals['denunciations']} | {fmt_delta(old_totals['denunciations'], new_totals['denunciations'])} |"
    )
    lines.append("")

    # Per-treaty changes
    treaty_changes = []
    for cname in all_conv_names:
        oi = old_convs.get(cname)
        ni = new_convs.get(cname)
        became_parties = []
        new_denunciations = []
        removals = []

        for ename in all_ent_names:
            old_ch = "."
            if oi is not None and ename in old_ents and oi < len(old_ents[ename]):
                old_ch = old_ents[ename][oi]
            new_ch = "."
            if ni is not None and ename in new_ents and ni < len(new_ents[ename]):
                new_ch = new_ents[ename][ni]

            if old_ch == new_ch:
                continue
            if new_ch == "x":
                became_parties.append(ename)
            elif new_ch == "d":
                new_denunciations.append(ename)
            elif new_ch == "." and old_ch in ("x", "d"):
                prev_label = "party" if old_ch == "x" else "denunciation"
                removals.append(f"{ename} (was {prev_label})")

        if became_parties or new_denunciations or removals:
            old_p = old_totals["per_treaty"].get(cname, {"ratified": 0, "denounced": 0})
            new_p = new_totals["per_treaty"].get(cname, {"ratified": 0, "denounced": 0})
            treaty_changes.append(
                {
                    "name": short_names.get(ni, cname),
                    "old_rat": old_p["ratified"],
                    "new_rat": new_p["ratified"],
                    "old_den": old_p["denounced"],
                    "new_den": new_p["denounced"],
                    "became_parties": became_parties,
                    "new_denunciations": new_denunciations,
                    "removals": removals,
                }
            )

    lines.append("### Parties per Treaty (Changed Treaties)")
    lines.append("")
    if treaty_changes:
        lines.append("| Treaty | Parties Before | Parties After | Change | Denunciations (Before → After) |")
        lines.append("| --- | ---: | ---: | ---: | ---: |")
        for tc in treaty_changes:
            lines.append(
                f"| {tc['name']} | {tc['old_rat']} | {tc['new_rat']} | {fmt_delta(tc['old_rat'], tc['new_rat'])} | {tc['old_den']} → {tc['new_den']} |"
            )
    else:
        lines.append("No treaty status changes detected (only metadata/dates updated).")
    lines.append("")

    lines.append("### Detailed Changes by Treaty")
    lines.append("")
    if treaty_changes:
        for tc in treaty_changes:
            lines.append(f"#### {tc['name']}")
            if tc["became_parties"]:
                lines.append(f"- **Became parties ({len(tc['became_parties'])}):** {', '.join(tc['became_parties'])}")
            if tc["new_denunciations"]:
                lines.append(f"- **New denunciations ({len(tc['new_denunciations'])}):** {', '.join(tc['new_denunciations'])}")
            if tc["removals"]:
                lines.append(f"- **Removals ({len(tc['removals'])}):** {', '.join(tc['removals'])}")
            lines.append("")
    else:
        lines.append("No individual State status changes.")
        lines.append("")

    # Added / removed entities
    added_ents = sorted(set(new_ents.keys()) - set(old_ents.keys()))
    removed_ents = sorted(set(old_ents.keys()) - set(new_ents.keys()))
    if added_ents or removed_ents:
        lines.append("### Entity List Changes")
        lines.append("")
        if added_ents:
            lines.append(f"- **Added entities ({len(added_ents)}):** {', '.join(added_ents)}")
        if removed_ents:
            lines.append(f"- **Removed entities ({len(removed_ents)}):** {', '.join(removed_ents)}")
        lines.append("")

    # Our parties vs IMO's Contracting States (all 60 IMO instruments)
    lines.append("### Our parties vs IMO's Contracting States (60 IMO instruments)")
    lines.append("")
    lines.append(
        "> Note: IMO's `x-Status.xlsx` workbook has no summary sheet or totals row (`Sheet1` and `Sheet2` are empty); "
        "IMO's Contracting States count below is tallied directly from the per-State rows in `STATUS` (excluding the "
        "3 Associate Member rows and the European Union row)."
    )
    lines.append("")
    lines.append("| # | IMO Instrument | Our Parties (S+R) | IMO Contracting States (per-State rows) | Diff | Assoc. Members | Note |")
    lines.append("| ---: | --- | ---: | ---: | ---: | ---: | --- |")
    audit_imo_by_i = {item["i"]: item for item in (audit.get("imo_counts", []) if audit else [])}
    imo_mismatches = 0
    for c in new_data.get("conventions", []):
        if c.get("o") != "IMO":
            continue
        ci = c["i"]
        label = short_names.get(ci, c["n"])
        pt = new_totals["per_treaty"][c["n"]]
        our_parties = pt["ratified"]
        if ci in audit_imo_by_i:
            imo_states = audit_imo_by_i[ci]["imo_states_rows"]
            eu_rows = audit_imo_by_i[ci]["eu_rows"]
            assoc_rows = audit_imo_by_i[ci]["assoc_rows"]
        else:
            imo_states = pt["states_x"]
            eu_rows = pt["eu_x"]
            assoc_rows = pt["assoc_x"]
        diff = our_parties - imo_states
        note = ""
        if diff != 0:
            imo_mismatches += 1
            if diff == eu_rows and eu_rows > 0:
                note = "FLAG: +1 EU (regional organization party)"
            else:
                note = f"FLAG: mismatch ({fmt_delta(imo_states, our_parties)})"
        lines.append(
            f"| {ci} | {label} | {our_parties} | {imo_states} | {fmt_delta(imo_states, our_parties)} | {assoc_rows} | {note or 'Match'} |"
        )
    lines.append("")
    lines.append(f"Total flagged IMO mismatches: **{imo_mismatches}** of 60.")
    lines.append("")

    # UN Treaty Collection published Parties comparison
    if audit and audit.get("un_counts"):
        lines.append("### Our parties vs UN Treaty Collection published Parties (4 UN instruments)")
        lines.append("")
        lines.append("| # | UN Instrument | Our Parties (S+R) | UNTC Published Parties | Diff | Note |")
        lines.append("| ---: | --- | ---: | ---: | ---: | --- |")
        un_mismatches = 0
        for item in audit["un_counts"]:
            ci = item["i"]
            label = short_names.get(ci, item["name"])
            our_parties = item["matched_parties"]
            pub = item.get("published_parties")
            if pub is None:
                lines.append(f"| {ci} | {label} | {our_parties} | — | — | Published count unavailable |")
            else:
                diff = our_parties - pub
                note = "Match"
                if diff != 0:
                    un_mismatches += 1
                    note = f"FLAG: mismatch ({fmt_delta(pub, our_parties)})"
                lines.append(f"| {ci} | {label} | {our_parties} | {pub} | {fmt_delta(pub, our_parties)} | {note} |")
        lines.append("")
        lines.append(f"Total flagged UN mismatches: **{un_mismatches}** of 4.")
        lines.append("")

    # Unmatched UN party names
    lines.append("### Unmatched UN Treaty Collection State Names")
    lines.append("")
    if unmatched:
        for item in unmatched:
            lines.append(f"- **{item['name']}** (in *{item['treaty']}*)")
    else:
        lines.append("None — all UN Treaty Collection participants matched an entity in the dataset.")
    lines.append("")

    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="Generate a Markdown diff report for maritimeData.json.")
    parser.add_argument("old_json", help="Path to previous maritimeData.json")
    parser.add_argument("new_json", help="Path to updated maritimeData.json")
    parser.add_argument("--unmatched", help="Optional path to JSON list of unmatched UN party names")
    parser.add_argument("--audit", help="Optional path to audit counts JSON from update_data.py")
    args = parser.parse_args()

    old_data = load_json(args.old_json)
    new_data = load_json(args.new_json)

    unmatched = None
    if args.unmatched and os.path.isfile(args.unmatched):
        unmatched = load_json(args.unmatched)

    audit = None
    if args.audit and os.path.isfile(args.audit):
        audit = load_json(args.audit)

    sys.stdout.write(build_report(old_data, new_data, unmatched, audit))


if __name__ == "__main__":
    main()
