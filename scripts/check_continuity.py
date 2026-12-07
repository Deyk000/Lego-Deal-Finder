"""Validate the recovery documents and roadmap from the checkout alone."""
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
for name in (
    "AGENTS.md PROJECT_SPEC.md TASKS.md PROGRESS.md HANDOFF.md ARCHITECTURE.md "
    "DESIGN.md DATA_SOURCES.md DECISIONS.md KNOWN_ISSUES.md CHANGELOG.md README.md "
    ".env.example docs/screenshots/README.md docs/research/README.md"
).split():
    if not (root / name).read_text().strip():
        raise SystemExit(f"Empty recovery file: {name}")

ledger = (root / "TASKS.md").read_text()
spec = (root / "PROJECT_SPEC.md").read_text()
phases = list(re.finditer(r"^## PHASE (\d\d) — (.*)$", spec, re.M))
if len(phases) != 15:
    raise SystemExit("Expected phases 00 through 14")
ids = re.findall(r"^\| (T\d\d\.\d\d) \|", ledger, re.M)
if len(ids) != len(set(ids)):
    raise SystemExit("Duplicate task ID")
for phase in phases:
    prefix = "T" + phase[1] + "."
    if sum(value.startswith(prefix) for value in ids) < 2:
        raise SystemExit(f"Incomplete breakdown for {prefix}")
print(f"Verified recovery files and {len(ids)} unique tasks across {len(phases)} phases")
