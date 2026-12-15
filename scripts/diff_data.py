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


def compute_totals(data):
    convs = data.get("conventions", [])
    entities = data.get("entities", [])
    total_rat = 0
    total_den = 0
    per_treaty = {}
    for c in convs:
        idx = c["i"]
        rat = 0
        den = 0
        for e in entities:
            s = e["s"]
            ch = s[idx] if idx < len(s) else "."
            if ch == "x":
                rat += 1
            elif ch == "d":
                den += 1
        total_rat += rat
        total_den += den
        per_treaty[c["n"]] = {"ratified": rat, "denounced": den}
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


def build_report(old_data, new_data, unmatched=None) -> str:
    old_totals = compute_totals(old_data)
    new_totals = compute_totals(new_data)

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
                    "name": cname,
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
    args = parser.parse_args()

    old_data = load_json(args.old_json)
    new_data = load_json(args.new_json)

    unmatched = None
    if args.unmatched and os.path.isfile(args.unmatched):
        unmatched = load_json(args.unmatched)

    sys.stdout.write(build_report(old_data, new_data, unmatched))


if __name__ == "__main__":
    main()
