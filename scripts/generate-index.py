#!/usr/bin/env python3
"""Generate index.json from blueprints/*/manifest.json and verify structure."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BLUEPRINTS_DIR = ROOT / "blueprints"


def extract_outline(source: str) -> list[dict[str, object]]:
    items: list[dict[str, object]] = []
    for idx, line in enumerate(source.splitlines(), 1):
        section_match = re.match(r"^//\s*[-=]{3,}\s*(.+?)\s*[-=]*$", line)
        if section_match and section_match.group(1).strip("-= "):
            items.append({"line": idx, "kind": "section", "name": section_match.group(1).strip("-= ")})
            continue
        fn_match = re.match(r"^(?:export\s+default\s+)?function\s+([A-Z]\w*)\s*\(", line)
        if fn_match:
            kind = "entrypoint" if line.startswith("export default") else "component"
            items.append({"line": idx, "kind": kind, "name": fn_match.group(1)})
            continue
        cfg_match = re.match(r"^(?:export\s+)?const\s+(COMPANY_CONFIG|DEFAULT_\w+|SEED_\w+|INITIAL_\w+)\b", line)
        if cfg_match:
            items.append({"line": idx, "kind": "config", "name": cfg_match.group(1)})
    return items


def main() -> None:
    entries: list[dict[str, object]] = []
    for folder in sorted(BLUEPRINTS_DIR.iterdir()):
        if not folder.is_dir() or folder.name.startswith("."):
            continue
        manifest_path = folder / "manifest.json"
        app_path = folder / "App.tsx"
        if not manifest_path.is_file() or not app_path.is_file():
            raise SystemExit(f"Blueprint {folder.name} must contain manifest.json and App.tsx")

        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        source = app_path.read_text(encoding="utf-8")
        outline = extract_outline(source)
        manifest["lines"] = len(source.splitlines())
        manifest["bytes"] = len(source.encode("utf-8"))
        manifest["outline"] = outline
        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

        entries.append(
            {
                "slug": manifest["slug"],
                "category": manifest.get("category", "general"),
                "industries": manifest.get("industries", []),
                "title": manifest["title"],
                "description": manifest["description"],
                "kind": manifest.get("kind", "react_tsx"),
                "path": f"blueprints/{folder.name}/App.tsx",
                "manifestPath": f"blueprints/{folder.name}/manifest.json",
                "hasCustomizationGuide": (folder / "AGENT_CUSTOMIZATION.md").is_file(),
                "hasCompanyConfig": bool(manifest.get("hasCompanyConfig")),
                "modules": manifest.get("modules", []),
                "dbTables": manifest.get("dbTables", []),
                "connectors": manifest.get("connectors", []),
                "companyBrain": bool(manifest.get("companyBrain")),
                "locales": manifest.get("locales", ["en", "es"]),
                "themes": manifest.get("themes", ["light", "dark"]),
                "lines": manifest["lines"],
                "bytes": manifest["bytes"],
            }
        )

    payload = {
        "schemaVersion": 1,
        "repository": "OasisVault-io/mist-apps",
        "license": "MIT",
        "blueprints": entries,
    }
    (ROOT / "index.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote index.json with {len(entries)} blueprints.")


if __name__ == "__main__":
    main()
