"""Summarise the engine's development profiling run. The reported wall time excludes start-up."""

import argparse
import csv
import json
import math
import re
import statistics
from pathlib import Path

BASE = Path(__file__).resolve().parents[2]
PROJECT = BASE / "unreal/Qingxi"
LOGS = PROJECT / "Saved/Profiling/CSV"
DEST = BASE / "dist/unreal/Unreal"
FIELDS = ("FrameTime", "GameThreadTime", "RenderThreadTime", "GPUTime", "RHIThreadTime")


def samples(path):
    csv.field_size_limit(32 * 1024 * 1024)
    with path.open("r", encoding="utf-8-sig", errors="replace", newline="") as f:
        names = {}
        data = []
        for row in csv.reader(f):
            if "FrameTime" in row:
                names = {k: row.index(k) for k in FIELDS if k in row}
                continue
            if not names or not row or row[0].startswith("["):
                continue
            try:
                rec = {k: float(row[i]) for k, i in names.items()}
            except (IndexError, ValueError):
                continue
            if rec["FrameTime"] > 0 and all(math.isfinite(v) for v in rec.values()):
                data.append(rec)
    if len(data) < 350:
        raise ValueError(f"Only {len(data)} readable frames captured")
    return data


def summarize(data, warm=300):
    tail = data[warm:]
    if len(tail) < 50:
        raise ValueError("Insufficient samples for these warmup settings")
    fields = {}
    for key in tail[0]:
        v = sorted(sample[key] for sample in tail)
        pct = lambda n: v[math.ceil(len(v) * n / 100.0) - 1]
        fields[key] = dict(
            mean=round(statistics.fmean(v), 3),
            median=round(statistics.median(v), 3),
            p95=round(pct(95), 3),
            p99=round(pct(99), 3),
            max=round(max(v), 3),
        )
    total = sum(sample["FrameTime"] for sample in tail)
    return dict(
        mode="UnrealEditor -game -RenderOffscreen -NoVSync -NoSound",
        output=[1600, 900],
        frames=len(data),
        warm_up=warm,
        sampled_frames=len(tail),
        seconds=round(total / 1000.0, 3),
        fps=round(1000.0 * len(tail) / total, 2),
        milliseconds=fields,
        stalls_over_50ms=sum(sample["FrameTime"] > 50 for sample in tail),
    )


def last_capture():
    report = PROJECT / "Saved/Jianyin/Benchmark.log"
    if report.exists():
        log = report.read_text(encoding="utf-8-sig", errors="replace")
        paths = re.findall(r"Writing CSV to file : (.+?\.csv)\s*$", log, re.MULTILINE)
        if paths and Path(paths[-1]).is_file():
            return Path(paths[-1])
    return max(LOGS.glob("*.csv"), key=lambda p: p.stat().st_mtime)


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("csv_path", nargs="?", type=Path)
    parsed = args.parse_args()
    path = parsed.csv_path or last_capture()
    result = summarize(samples(path))
    print(json.dumps(result, indent=2))
    DEST.mkdir(exist_ok=True, parents=True)
    (DEST / "performance.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf8")
