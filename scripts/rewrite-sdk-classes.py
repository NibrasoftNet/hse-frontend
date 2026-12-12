#!/usr/bin/env python3
"""Rewrite the flat SDK calls of packages/hse to the class based SDK."""
import re
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SDK = ROOT / "packages/api-client/src/client/sdk.gen.ts"
SRC = ROOT / "packages/hse/src"

sdk = SDK.read_text()

classes = set(re.findall(r"export class (\w+)", sdk))
operations = {}
for match in re.finditer(r"export class (\w+) \{", sdk):
    name = match.group(1)
    start = match.end()
    next_class = sdk.find("\nexport class ", start)
    body = sdk[start : next_class if next_class != -1 else len(sdk)]
    for operation in re.findall(r"static (\w+)\s*[<(]", body):
        operations[operation] = name

if not operations:
    sys.exit("No operation found in the generated SDK.")

changed = []
for path in sorted(SRC.rglob("*.ts")):
    source = path.read_text()
    original = source

    # Rewrite the calls.
    def replace_call(match):
        name = match.group(2)
        owner = operations.get(name)
        if not owner:
            return match.group(0)
        return f"{match.group(1)}{owner}.{name}"

    source = re.sub(r"(?<![\w.])(\b)(\w+)(?=\s*\()", replace_call, source)

    # Rebuild the import from the generated client.
    def rebuild_import(match):
        names = [
            part.strip()
            for part in match.group(1).split(",")
            if part.strip()
        ]
        kept = []
        needed_classes = set()
        for entry in names:
            plain = entry.replace("type ", "").strip()
            if plain in classes:
                needed_classes.add(plain)
                kept.append(entry)
            elif plain in operations:
                needed_classes.add(operations[plain])
            else:
                kept.append(entry)

        lines = ["import {"] if kept else []
        for entry in kept:
            lines.append(f"  {entry},")
        if kept:
            lines.append("} from '@workspace/api-client';")
        for owner in sorted(needed_classes):
            if owner not in kept:
                lines.append(f"import {{ {owner} }} from '@workspace/api-client';")
        return "\n".join(lines)

    source = re.sub(
        r"import \{([^}]*)\} from '@workspace/api-client';",
        rebuild_import,
        source,
    )

    if source != original:
        path.write_text(source)
        changed.append(str(path.relative_to(SRC)))

print("Rewritten:", ", ".join(changed))
