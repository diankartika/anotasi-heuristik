#!/usr/bin/env python3
"""
Menghitung kesepakatan antar-anotator dari hasil ekspor query A di supabase/export.sql.

Pakai:
  python scripts/kesepakatan.py label.csv            → tulis kesepakatan.csv
  python scripts/kesepakatan.py label.csv -o hasil.csv

Keluaran per pasangan anotator × heuristik (+ baris "Semua"):
  n, persen sepakat, Cohen's kappa 3 kategori (status), Cohen's kappa biner (ada_masalah vs lainnya)

Tidak butuh paket tambahan (cukup Python 3.9+).
"""
from __future__ import annotations

import argparse
import csv
import itertools
from pathlib import Path


def cohen_kappa(a: list[str], b: list[str]) -> float | None:
    n = len(a)
    if n == 0:
        return None
    po = sum(x == y for x, y in zip(a, b)) / n
    pe = sum((a.count(c) / n) * (b.count(c) / n) for c in set(a) | set(b))
    if pe == 1:
        return 1.0 if po == 1 else None  # tidak terdefinisi kalau semua jawaban satu kategori
    return (po - pe) / (1 - pe)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("label_csv", type=Path)
    ap.add_argument("-o", "--output", type=Path, default=Path("kesepakatan.csv"))
    args = ap.parse_args()

    status: dict[tuple[str, str, str], str] = {}
    with args.label_csv.open(newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            status[(row["annotator_email"], row["screen_id"], row["heuristic"])] = row["status"]

    annotators = sorted({k[0] for k in status})
    heuristics = sorted({k[2] for k in status}, key=lambda h: int(h))
    out = []
    for a1, a2 in itertools.combinations(annotators, 2):
        for h in heuristics + ["Semua"]:
            pairs = [
                (st, status[(a2, s, hh)])
                for (ann, s, hh), st in status.items()
                if ann == a1 and (h == "Semua" or hh == h) and (a2, s, hh) in status
            ]
            x = [p[0] for p in pairs]
            y = [p[1] for p in pairs]
            k3 = cohen_kappa(x, y)
            k2 = cohen_kappa([str(v == "ada_masalah") for v in x], [str(v == "ada_masalah") for v in y])
            out.append({
                "anotator_1": a1,
                "anotator_2": a2,
                "heuristik": h if h == "Semua" else f"H{h}",
                "n": len(pairs),
                "persen_sepakat": round(100 * sum(i == j for i, j in pairs) / len(pairs), 1) if pairs else "",
                "kappa_status_3_kategori": "" if k3 is None else round(k3, 3),
                "kappa_pelanggaran_biner": "" if k2 is None else round(k2, 3),
            })

    with args.output.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(out[0].keys()) if out else ["anotator_1"])
        w.writeheader()
        w.writerows(out)
    print(f"{len(out)} baris → {args.output}")


if __name__ == "__main__":
    main()
