"""Maintenance, the reactor hall and the lot keep their calm floors.

The measured pass restepped these three atlases: a 16px mow line on the grass,
and plank grain on the asphalt, the steel deck and the reactor deck. That
stripe is out. The paint underneath is the calm floor again — grass, asphalt,
parking lines, deck plates. Stamp positions do not move. The reactor vessel
stays the code drawing. The lot stays daylight; render.ts still tints it by
season.

Do not restep these rooms. Running this script does not rewrite the atlases.
"""
import sys

# Flat colours that own the calm floors. Left here so a later pass does not
# map them back onto a ramp.
ROOMS = {
    "maintenance": ("#8a9aa0", "#7a8488"),
    "reactor": ("#6a8a8e", "#5f7779"),
    "gate": ("#8cb85c", "#84b258", "#6a9a50", "#4a8040", "#78747c"),
}

if __name__ == "__main__":
    room = sys.argv[1] if len(sys.argv) > 1 else "gate"
    if room not in ROOMS:
        raise SystemExit(f"unknown room {room}")
    raise SystemExit(f"{room} stays calm. This script no longer resteps floors.")
