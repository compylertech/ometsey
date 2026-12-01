"""OME-05: product name and size parity, old site vs new site.

    ADMIN_EMAIL=... ADMIN_PASSWORD=... python3 -I scripts/parity_report.py

Reads scripts/data/old-site-products.txt (the old site's list) and the new site's products,
variants and collections from the backend, compares them, and writes
docs/reports/ome-05-product-parity.xlsx and .csv.

Read-only: it never writes to the backend. Defaults: API_BASE_URL http://localhost:8083, TENANT_ID ometsey.
"""
import csv
import difflib
import json
import os
import re
import sys
import urllib.request
from collections import Counter
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
API = os.environ.get("API_BASE_URL", "http://localhost:8083")
TENANT = os.environ.get("TENANT_ID", "ometsey")
OUT = ROOT / "docs" / "reports"


# ---------- backend (reads only) ----------

def call(method, path, body=None, token=None):
    req = urllib.request.Request(
        API + path, method=method, data=json.dumps(body).encode() if body else None,
        headers={"Content-Type": "application/json", "User-Agent": "ometsey-parity-report", "X-Tenant-Id": TENANT, **({"Authorization": f"Bearer {token}"} if token else {})},
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        out = json.loads(r.read())
    return out.get("data", out)


def new_site():
    token = call("POST", "/api/v1/auth/login", {"email": os.environ["ADMIN_EMAIL"], "password": os.environ["ADMIN_PASSWORD"]})["accessToken"]
    rows = call("GET", "/api/v1/admin/storefront/products?includeHidden=true", token=token)
    # Collections per product come from the public grid, which lists the live ones.
    grid = call("GET", "/api/v1/storefront/products?currency=GHS&size=100")["items"]
    cats = {g["slug"]: [c["name"] for c in g["categories"]] for g in grid}
    # A size is sold out when it is tracked with nothing left (inventory status OUT), even though its variant is switched on.
    out_of_stock, page = set(), 0
    while True:
        view = call("GET", f"/api/v1/admin/storefront/inventory?size=200&page={page}", token=token)
        rows_ = view.get("rows") or view.get("content") or view.get("items") or []
        out_of_stock |= {r["sku"] for r in rows_ if r.get("status") == "OUT"}
        page += 1
        if not rows_ or page * 200 >= view.get("total", 0):
            break
    products = []
    for p in rows:
        variants = call("GET", f"/api/v1/catalog/variants/by-product/{p['id']}", token=token)
        variants = variants if isinstance(variants, list) else variants.get("content", [])
        sizes = {}
        for v in variants:
            size = (v.get("optionValues") or {}).get("size")
            if size and v.get("active", True):
                sizes[size] = v["sku"] not in out_of_stock
        products.append({
            "name": p["name"], "code": p["code"], "slug": p["slug"], "live": bool(p.get("visible")),
            "price": p.get("minPrice"), "sizes": sizes, "categories": cats.get(p["slug"], []),
        })
    return products


# ---------- old site ----------

def old_site():
    products = []
    for line in (ROOT / "scripts/data/old-site-products.txt").read_text().splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        name, categories, price, in_stock, status, notes = [c.strip() for c in line.split("|")]
        nums = lambda s: [] if s.lower() in ("", "none") else [x.strip() for x in s.split(",")]
        out_match = re.search(r"out of stock:\s*([\d, ]+)", notes, re.I)
        out = [x.strip() for x in out_match.group(1).replace(".", "").split(",") if x.strip()] if out_match else []
        products.append({
            "name": name, "categories": [c.strip() for c in categories.split(",")], "price": float(price.replace(",", "")),
            "in_stock": nums(in_stock), "out_of_stock": out, "status": status, "notes": notes,
        })
    return products


# ---------- comparison ----------

squash = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
size_key = lambda s: int(s) if s.isdigit() else 999
fmt_sizes = lambda xs: ", ".join(sorted(xs, key=size_key)) or "none"


def same_category(a, b):
    """'Dress' and 'Dresses' are the same category; the old site is singular, the new one plural."""
    a, b = squash(a), squash(b)
    return a == b or a + "s" == b or a + "es" == b or b + "s" == a or b + "es" == a


def name_note(old, new):
    if old == new:
        return "", "match"
    if old.lower() == new.lower():
        return "Capitalisation differs only", "match"
    return "Spelling or punctuation differs", "differs"


def compare(old, new):
    """One-to-one: exact matches (ignoring case, spaces and punctuation) claim their products first;
    only the leftovers are tried for a close spelling match, so a different product is never taken."""
    free = {squash(n["name"]): n for n in new}
    hits = {}
    for o in old:
        n = free.pop(squash(o["name"]), None)
        if n:
            hits[o["name"]] = n
    for o in old:
        if o["name"] in hits:
            continue
        close = difflib.get_close_matches(squash(o["name"]), list(free), n=1, cutoff=0.88)
        if close:
            hits[o["name"]] = free.pop(close[0])
    return [(o, hits.get(o["name"])) for o in old], list(free.values())


def build_rows(results, only_new):
    rows = []
    for o, n in results:
        offered = set(o["in_stock"]) | set(o["out_of_stock"])
        row = {"Old name": o["name"], "New name": n["name"] if n else "", "Old price (GHS)": o["price"],
               "New price (GHS)": n["price"] if n else "", "Old sizes offered": fmt_sizes(offered),
               "Old sizes in stock": fmt_sizes(o["in_stock"]), "Old stock status": o["status"],
               "New sizes": fmt_sizes(n["sizes"]) if n else "", "New sizes switched on": fmt_sizes([s for s, a in n["sizes"].items() if a]) if n else "",
               "Old categories": ", ".join(o["categories"]), "New collections": ", ".join(n["categories"]) if n else "",
               "New site status": ("Live" if n["live"] else "Draft") if n else "", "Old site notes": o["notes"], "Details": []}
        if not n:
            row["Status"] = "missing on new"
            row["Name check"] = row["Sizes check"] = row["Price check"] = row["Categories check"] = ""
        else:
            note, name_state = name_note(o["name"], n["name"])
            sizes_equal = offered == set(n["sizes"]) and set(o["in_stock"]) == {s for s, a in n["sizes"].items() if a}
            row["Name check"] = ("match (" + note.lower() + ")" if note else "match") if name_state == "match" else note
            row["Sizes check"] = "match" if sizes_equal else "differs"
            row["Price check"] = "match" if n["price"] is not None and abs(float(n["price"]) - o["price"]) < 0.005 else "differs"
            missing = [c for c in o["categories"] if not any(same_category(c, x) for x in n["categories"])]
            row["Categories check"] = "match" if not missing else "missing: " + ", ".join(missing)
            row["Status"] = "name differs" if name_state == "differs" else "sizes differ" if not sizes_equal else "match"
            if not sizes_equal:
                missing_sizes = sorted(offered - set(n["sizes"]), key=size_key)
                extra_sizes = sorted(set(n["sizes"]) - offered, key=size_key)
                if missing_sizes:
                    row["Details"].append("Not on new: " + ", ".join(missing_sizes))
                if extra_sizes:
                    row["Details"].append("Only on new: " + ", ".join(extra_sizes))
        rows.append(row)
    for n in only_new:
        rows.append({"Old name": "", "New name": n["name"], "Old price (GHS)": "", "New price (GHS)": n["price"], "Old sizes offered": "",
                     "Old sizes in stock": "", "Old stock status": "", "New sizes": fmt_sizes(n["sizes"]), "New sizes switched on": fmt_sizes([s for s, a in n["sizes"].items() if a]),
                     "Old categories": "", "New collections": ", ".join(n["categories"]), "New site status": "Live" if n["live"] else "Draft",
                     "Old site notes": "", "Status": "only on new", "Name check": "", "Sizes check": "", "Price check": "", "Categories check": "", "Details": []})
    for r in rows:
        r["Details"] = "; ".join(r["Details"])
    return rows


COLUMNS = ["Status", "Old name", "New name", "Name check", "Old sizes offered", "Old sizes in stock", "New sizes", "New sizes switched on", "Sizes check", "Details",
           "Old price (GHS)", "New price (GHS)", "Price check", "Old categories", "New collections", "Categories check", "Old stock status", "New site status", "Old site notes"]
ORDER = ["missing on new", "only on new", "name differs", "sizes differ", "match"]
FILL = {"match": "C6EFCE", "sizes differ": "FFEB9C", "name differs": "FFEB9C", "missing on new": "FFC7CE", "only on new": "DDEBF7"}


def write(rows, old, new):
    OUT.mkdir(parents=True, exist_ok=True)
    rows.sort(key=lambda r: (ORDER.index(r["Status"]), (r["Old name"] or r["New name"]).lower()))
    with open(OUT / "ome-05-product-parity.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)

    wb = Workbook()
    counts = Counter(r["Status"] for r in rows)
    ws = wb.active
    ws.title = "Summary"
    bold = Font(bold=True)
    ws.append(["OME-05 · Product name and size parity: old site vs new site"]); ws["A1"].font = Font(bold=True, size=14)
    ws.append(["Old site products", len(old)]); ws.append(["New site products", len(new)]); ws.append([])
    ws.append(["Status", "Count"]); ws["A5"].font = ws["B5"].font = bold
    for s in ORDER:
        ws.append([s, counts.get(s, 0)])
        ws.cell(ws.max_row, 1).fill = PatternFill("solid", fgColor=FILL[s])
    ws.append(["Total rows", sum(counts.values())]); ws.cell(ws.max_row, 1).font = bold
    matched = [r for r in rows if r["Old name"] and r["New name"]]
    ws.append([]); ws.append(["Checks across the products found on both sites", "Match", "Differ"]);
    for c in range(1, 4): ws.cell(ws.max_row, c).font = bold
    for label in ["Name check", "Sizes check", "Price check", "Categories check"]:
        same = sum(1 for r in matched if r[label].startswith("match"))
        ws.append([label, same, len(matched) - same])
    ws.append([]); ws.append(["Nothing has been changed on either site. Corrections are applied only after Ometsey approves this report."])
    ws.column_dimensions["A"].width = 52; ws.column_dimensions["B"].width = 12; ws.column_dimensions["C"].width = 12

    data = wb.create_sheet("Parity")
    data.append(COLUMNS)
    for c in range(1, len(COLUMNS) + 1):
        data.cell(1, c).font = bold
        data.cell(1, c).fill = PatternFill("solid", fgColor="D9D9D9")
    for r in rows:
        data.append([r.get(c, "") for c in COLUMNS])
        data.cell(data.max_row, 1).fill = PatternFill("solid", fgColor=FILL[r["Status"]])
    data.freeze_panes = "C2"
    data.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}{data.max_row}"
    widths = {"Status": 16, "Old name": 30, "New name": 28, "Name check": 26, "Details": 34, "Old categories": 38, "New collections": 38, "Old site notes": 44}
    for i, c in enumerate(COLUMNS, 1):
        data.column_dimensions[get_column_letter(i)].width = widths.get(c, 18)
        for cell in data[get_column_letter(i)][1:]:
            cell.alignment = Alignment(vertical="top", wrap_text=c in ("Details", "Old site notes", "Old categories", "New collections"))

    notes = wb.create_sheet("How to read this")
    for line in [
        "Statuses (one per product, worst first): missing on new > name differs > sizes differ > match. 'only on new' is a product the old list does not have.",
        "Matching: names are compared ignoring case, spaces and punctuation; where that finds nothing, a close spelling match (88% or better) is used.",
        "Name check: 'Capitalisation differs only' is counted as a match; any other spelling or punctuation difference is 'name differs'.",
        "Sizes: the old site's offered sizes are those in stock plus those out of stock. A product is 'sizes differ' if the offered sizes differ, or the sizes in stock differ from the sizes switched on at the new site.",
        "Price, categories and old-site stock notes are shown as a bonus and do not change the status. A category is flagged only if an old-site category is missing from the product's new collections; extra new collections are not flagged.",
        "Old-site notes such as '20% Off badge' or 'Only 5 left' have no new-site equivalent yet (no sale price or stock counts are stored), so they are listed for review, not compared.",
        "Source of the old list: the client, 30 Nov 2026. Source of the new list: the OMETSEY tenant in the backend, read-only.",
    ]:
        notes.append([line])
    notes.column_dimensions["A"].width = 140
    wb.save(OUT / "ome-05-product-parity.xlsx")
    return counts, matched


if __name__ == "__main__":
    if not os.environ.get("ADMIN_EMAIL") or not os.environ.get("ADMIN_PASSWORD"):
        sys.exit("Set ADMIN_EMAIL and ADMIN_PASSWORD")
    old, new = old_site(), new_site()
    results, only_new = compare(old, new)
    counts, matched = write(build_rows(results, only_new), old, new)
    print(f"old {len(old)} · new {len(new)}")
    for s in ORDER:
        print(f"  {s:15} {counts.get(s, 0)}")
    print("wrote", OUT / "ome-05-product-parity.xlsx")
