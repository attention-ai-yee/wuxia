"""Validate the record of a real Unreal game process, keeping only gameplay observations."""

import argparse
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parents[2]
DEST = BASE / "dist/unreal/Unreal"
PATTERN = re.compile(r"QX\.CHECK (\w+) X=([0-9.\-]+) Y=([0-9.\-]+) Z=([0-9.\-]+) Pose=(\d+) Chain=(\d+)")


def read_events(path):
    log = path.read_text(encoding="utf-8-sig", errors="replace")
    events = {}
    for m in PATTERN.finditer(log):
        label, x, y, z, pose, chain = m.groups()
        events[label] = dict(
            x=float(x) / 100.0, y=-float(y) / 100.0, z=float(z) / 100.0, pose=int(pose), combo=int(chain)
        )
    if re.search(
        r"Accessed None|Blueprint Runtime Error|LogScript: (Warning|Error)|\[VSM\] Non-Nanite Marking Job Queue overflow|missing usage flag Nanite|Fatal error:",
        log,
    ):
        raise ValueError("Unexpected runtime warning. Inspect " + str(path))
    if "Qingxi.Player.Ready" not in log or "LogExit: Exiting" not in log:
        raise ValueError("Missing BeginPlay or a clean exit")
    return events


def verify(events, route):
    def field(key, axis):
        return events[key][axis]

    if route in ("Inn", "Shop"):
        current = events["standing"]
        sign = -1 if route == "Inn" else 1
        assert 5.7 < sign * current["x"] < 14.4, current
        assert abs(current["y"]) < 4.8
        assert abs(current["z"] - field("roof", "z")) < 0.03
        elevation = current["z"] - field("awake", "z")
        assert 6.55 < elevation < 8.79 if route == "Inn" else 3.20 < elevation < 5.41, elevation
        return dict(roof=route, height_m=round(elevation, 3))
    assert field("walking", "y") - field("awake", "y") > 1.23
    first = field("jump", "z") - field("idle", "z")
    full = max(field(n, "z") for n in ("air", "lift", "glide")) - field("idle", "z")
    assert 1.03 < first < 1.56
    assert 7.5 < full < 10.8
    assert field("jump", "pose") == 4 and field("lift", "pose") == 5 and field("glide", "pose") == 6
    assert abs(field("landed", "z") - field("idle", "z")) < 0.1
    assert [field(f"sword{n}", "combo") for n in (1, 2, 3)] == [1, 2, 0]
    assert field("guard", "pose") == 7
    assert field("evade", "x") - field("guard", "x") > 0.43
    assert field("heavy", "pose") == 8 and field("ultimate", "pose") == 8
    assert field("running", "pose") == 3 and field("stop", "pose") == 0
    assert field("bridge", "y") > 37.8 and field("stop", "y") > 39.0
    return dict(
        first_jump_sample_m=round(first, 3),
        air_step_sample_m=round(full, 3),
        distance_to_bridge_m=round(field("stop", "y") - field("awake", "y"), 3),
    )


def check(log, route):
    events = read_events(log)
    result = verify(events, route)
    print(route, result)
    DEST.mkdir(exist_ok=True, parents=True)
    (DEST / ("play-" + route + ".json")).write_text(
        json.dumps(dict(summary=result, samples=events), indent=2) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("path", type=Path)
    p.add_argument("route", choices=["Street", "Inn", "Shop"])
    args = p.parse_args()
    check(args.path, args.route)
