"""Read the Swizzle visual rework queue from the versioned review ledgers."""

import argparse
import csv
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LEDGER = ROOT / "docs/work-plans/ledger"
GAMES = ROOT / "src/ai/code/games"


def read_rows(filename):
    with (LEDGER / filename).open(encoding="utf-8", newline="") as source:
        rows = list(csv.DictReader(source))
    files = {row["file"] for row in rows}
    if len(files) != len(rows):
        raise SystemExit(f"Duplicate title in {filename}")
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--genre", help="Limit the work queue to one game directory")
    parser.add_argument("--limit", type=int, default=12, help="Maximum titles to show")
    args = parser.parse_args()
    if args.limit < 0:
        parser.error("--limit must be non-negative")

    audited = read_rows("codex-playability.csv")
    reviewed = {row["file"]: row for row in read_rows("codex-visual-rework.csv")}
    inventory = {path.relative_to(GAMES).as_posix() for path in GAMES.glob("*/*.js")}
    if {row["file"] for row in audited} != inventory:
        raise SystemExit("The playability ledger and current game inventory have different titles")
    if reviewed.keys() - inventory:
        raise SystemExit("The visual rework ledger contains a title outside the current inventory")

    selected = [
        row for row in audited
        if args.genre is None or row["file"].split("/", 1)[0] == args.genre
    ]
    status_counts = Counter(
        reviewed[row["file"]]["visual_status"] if row["file"] in reviewed else "untouched"
        for row in selected
    )
    print(f"Total: {len(selected)}")
    for status, count in sorted(status_counts.items()):
        print(f"{status}: {count}")

    pending = [row for row in selected if row["file"] not in reviewed]
    pending.sort(key=lambda row: (
        row["assessment"] != "goal_not_verified",
        int(row["demo_cursor_positions"] or 0) >= 2,
        row["mechanic"],
        row["file"],
    ))
    if pending and args.limit:
        print("\nNext titles to inspect")
        for row in pending[:args.limit]:
            print(f'{row["file"]}\t{row["mechanic"]}\t{row["assessment"]}')


if __name__ == "__main__":
    main()
