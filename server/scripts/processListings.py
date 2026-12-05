#!/usr/bin/env python3
"""
Process server/data/chamanknit-listings-2026-11-12.xlsx to compute expanded
size arrays (`sizes`) for every product—supporting both numeric ranges
(e.g. 24-28 -> ["24", "26", "28"]) and alphabetical ranges/lists
(e.g. "M to xxl" -> ["M", "L", "XL", "XXL"])—and sync the JSON data files.
"""

import json
import re
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
XLSX_PATH = ROOT / "server" / "data" / "chamanknit-listings-2026-11-12.xlsx"
SERVER_PRODUCTS_PATH = ROOT / "server" / "data" / "products.json"
CLIENT_PRODUCTS_PATH = ROOT / "client" / "src" / "data" / "products.json"
CATALOGUE_CATEGORIES_PATH = ROOT / "client" / "src" / "data" / "catalogueCategories.json"
DEALS_MAP_PATH = ROOT / "client" / "src" / "data" / "dealsMap.json"

ALPHA_SCALE = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"]
ALPHA_ALIASES = {
    "XS": "XS",
    "S": "S",
    "M": "M",
    "L": "L",
    "XL": "XL",
    "XXL": "XXL",
    "2XL": "XXL",
    "3XL": "3XL",
    "XXXL": "3XL",
    "4XL": "4XL",
    "XXXXL": "4XL",
    "5XL": "5XL",
    "XXXXXL": "5XL",
}


def normalize_alpha_token(token: str) -> str | None:
    key = re.sub(r"[\s.]+", "", token.strip().upper())
    return ALPHA_ALIASES.get(key)


def expand_sizes(size_str: str) -> list[str]:
    if not size_str or not str(size_str).strip():
        return ["S", "M", "L", "XL"]

    raw = str(size_str).strip()

    # Alphabetical range: e.g. "M to xxl", "M -2XL", "M to 3xl", "L TO  XL", "M/2xl"
    alpha_range = re.match(
        r"^([A-Za-z0-9.]+)\s*(?:to|-|–|/)\s*([A-Za-z0-9.]+)$", raw, re.IGNORECASE
    )
    if alpha_range:
        start_tok = normalize_alpha_token(alpha_range.group(1))
        end_tok = normalize_alpha_token(alpha_range.group(2))
        if start_tok and end_tok:
            start_idx = ALPHA_SCALE.index(start_tok)
            end_idx = ALPHA_SCALE.index(end_tok)
            if start_idx <= end_idx:
                return ALPHA_SCALE[start_idx : end_idx + 1]

    # Explicit alphabetical list: e.g. "L-XL-2XL", "M-L-XL", "S-M-L"
    if re.search(r"[-–,/]", raw) and raw.upper() != "O/S":
        parts = [p.strip() for p in re.split(r"[-–,/]+", raw) if p.strip()]
        normalized = [normalize_alpha_token(p) for p in parts]
        if parts and all(tok is not None for tok in normalized):
            return [tok for tok in normalized if tok is not None]

    # Single alphabetical token
    single_alpha = normalize_alpha_token(raw)
    if single_alpha:
        return [single_alpha]

    # Explicit numeric list of 3+ numbers: e.g. "16-18-20"
    if re.match(r"^\d+(?:\s*[-–]\s*\d+){2,}$", raw):
        return [p.strip() for p in re.split(r"\s*[-–]\s*", raw)]

    # Numeric range: e.g. "16-32", "24-28"
    num_range = re.match(r"^(\d+)\s*[-–]\s*(\d+)$", raw)
    if num_range:
        start = int(num_range.group(1))
        end = int(num_range.group(2))
        if end >= start and end - start <= 40:
            step = (
                2
                if ((start >= 10 and start % 2 == 0 and end % 2 == 0) or (end - start >= 8))
                else 1
            )
            values = [str(s) for s in range(start, end + 1, step)]
            if values[-1] != str(end):
                values.append(str(end))
            return values

    if raw.upper() == "O/S":
        return ["O/S"]

    if "," in raw or "/" in raw:
        return [p.strip() for p in re.split(r"[,/]+", raw) if p.strip()]

    return [raw]


def read_xlsx_rows(path: Path) -> list[dict[str, str]]:
    ns_uri = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    ns = {"main": ns_uri}

    with zipfile.ZipFile(path) as zf:
        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            ss_root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in ss_root.findall("main:si", ns):
                shared_strings.append(
                    "".join(t.text or "" for t in si.iter(f"{{{ns_uri}}}t"))
                )

        ws_root = ET.fromstring(zf.read("xl/worksheets/sheet1.xml"))
        all_rows: list[dict[str, str]] = []
        for row_el in ws_root.iter(f"{{{ns_uri}}}row"):
            row_map: dict[str, str] = {}
            for cell in row_el.findall("main:c", ns):
                ref_match = re.match(r"([A-Z]+)", cell.attrib.get("r", ""))
                if not ref_match:
                    continue
                col = ref_match.group(1)
                cell_type = cell.attrib.get("t")
                v_el = cell.find("main:v", ns)
                val = v_el.text if v_el is not None and v_el.text is not None else ""
                if cell_type == "s" and val != "":
                    val = shared_strings[int(val)]
                elif cell_type == "inlineStr":
                    is_el = cell.find("main:is", ns)
                    val = (
                        "".join(t.text or "" for t in is_el.iter(f"{{{ns_uri}}}t"))
                        if is_el is not None
                        else ""
                    )
                row_map[col] = val
            all_rows.append(row_map)

    if not all_rows:
        return []

    headers = all_rows[0]
    records: list[dict[str, str]] = []
    for raw_row in all_rows[1:]:
        record = {
            headers[col]: raw_row.get(col, "")
            for col in headers
            if headers.get(col)
        }
        if record.get("Product ID"):
            records.append(record)
    return records


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", str(text or "").lower()).strip("-")


def base_url_parts(item: dict) -> tuple[str, str, str]:
    brand = slugify(item.get("brand") or "chaman-knit") or "chaman-knit"
    category = slugify(item.get("category") or item.get("gender") or "collection") or "collection"
    art = slugify(item.get("artNo") or item.get("productId") or item.get("id") or "item") or "item"
    return (brand, category, art)


def build_product_url(item: dict, dup_counts: Counter) -> str:
    brand, category, art = base_url_parts(item)
    key = (brand, category, art)
    if dup_counts[key] > 1:
        pid = slugify(item.get("id") or item.get("productId") or "")
        if pid:
            return f"/{brand}/{category}/{art}-{pid}"
    return f"/{brand}/{category}/{art}"


def sync_product_item(
    item: dict, xlsx_by_id: dict[str, dict[str, str]], dup_counts: Counter
) -> dict:
    pid = str(item.get("productId") or "").strip()
    if not pid and str(item.get("id", "")).startswith("ck-"):
        pid = str(item["id"])[3:]

    xlsx_row = xlsx_by_id.get(pid)
    raw_size = (
        xlsx_row.get("Size", item.get("size", ""))
        if xlsx_row is not None
        else item.get("size", "")
    )
    updated = dict(item)
    updated["size"] = str(raw_size).strip()
    updated["sizes"] = expand_sizes(updated["size"])
    updated["url"] = build_product_url(updated, dup_counts)
    return updated


def main() -> None:
    xlsx_records = read_xlsx_rows(XLSX_PATH)
    xlsx_by_id = {str(r["Product ID"]).strip(): r for r in xlsx_records}
    print(f"Loaded {len(xlsx_by_id)} rows from {XLSX_PATH.name}")

    with SERVER_PRODUCTS_PATH.open("r", encoding="utf-8") as fh:
        base_products = json.load(fh)
    dup_counts = Counter(base_url_parts(item) for item in base_products)

    for path in (SERVER_PRODUCTS_PATH, CLIENT_PRODUCTS_PATH, CATALOGUE_CATEGORIES_PATH):
        if not path.exists():
            continue
        with path.open("r", encoding="utf-8") as fh:
            items = json.load(fh)
        synced = [sync_product_item(item, xlsx_by_id, dup_counts) for item in items]
        with path.open("w", encoding="utf-8") as fh:
            json.dump(synced, fh, indent=2, ensure_ascii=False)
            fh.write("\n")
        print(f"Updated {path.relative_to(ROOT)} ({len(synced)} items)")

    if DEALS_MAP_PATH.exists():
        with DEALS_MAP_PATH.open("r", encoding="utf-8") as fh:
            deals_map = json.load(fh)
        synced_deals = {
            key: sync_product_item(val, xlsx_by_id, dup_counts)
            for key, val in deals_map.items()
        }
        with DEALS_MAP_PATH.open("w", encoding="utf-8") as fh:
            json.dump(synced_deals, fh, indent=2, ensure_ascii=False)
            fh.write("\n")
        print(f"Updated {DEALS_MAP_PATH.relative_to(ROOT)} ({len(synced_deals)} items)")


if __name__ == "__main__":
    main()
