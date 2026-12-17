"""Render the original Qingxi score and sound effects from checked-in sources.

Requires Python 3.11+, NumPy, SciPy and FFmpeg on PATH. No synthesizer,
network connection, external sample library or game process is required.
"""

import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent / "audio"))
import foley
import songbook


def main():
    pieces = {
        "valley": songbook.valley,
        "bamboo": songbook.bamboo,
        "highlands": songbook.highlands,
        "encounter": songbook.duel,
        "summit": lambda: songbook.duel(True),
    }
    parser = argparse.ArgumentParser(description=__doc__)
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument("--track", choices=pieces, help="Render a single score cue")
    scope.add_argument("--music-only", action="store_true")
    scope.add_argument("--foley-only", action="store_true")
    scope.add_argument("--duel-only", action="store_true", help="Render blade and combat cues")
    opts = parser.parse_args()
    if opts.track:
        pieces[opts.track]()
        return
    if opts.duel_only:
        foley.edges()
        return
    if not opts.foley_only:
        for piece in pieces.values():
            piece()
    if not opts.music_only:
        foley.edges()
        foley.movement()
        foley.ambience()
        foley.foley_ui()


if __name__ == "__main__":
    main()
