#!/usr/bin/env python3
"""Lightweight public-content privacy self-check (Python 3 stdlib only)."""

from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", "dist", ".local", ".build"}
SKIP_FILES = {".env", "pnpm-lock.yaml", "check-public-content.py"}

PATTERNS = [
    ("absolute_local_path", re.compile(r"(/Users/|/home/|C:\\\\Users\\\\)")),
    ("google_api_key", re.compile(r"AIza[0-9A-Za-z_-]{20,}")),
    ("openai_or_gh_token", re.compile(r"(sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{20,})")),
    ("private_key_block", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("personal_email", re.compile(r"[A-Za-z0-9._%+-]+@(gmail|qq|163|icloud)\.com")),
]


def main() -> int:
    findings: list[str] = []
    for path in ROOT.rglob("*"):
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if not path.is_file() or path.name in SKIP_FILES:
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue

        rel = path.relative_to(ROOT)
        for lineno, line in enumerate(text.splitlines(), start=1):
            for rule_name, regex in PATTERNS:
                if regex.search(line):
                    findings.append(f"{rel}:{lineno} [{rule_name}] {line.strip()[:120]}")

    if findings:
        print("Public content privacy check FAILED:")
        for item in findings:
            print(f"  - {item}")
        return 1

    print("Public content privacy check PASSED.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
