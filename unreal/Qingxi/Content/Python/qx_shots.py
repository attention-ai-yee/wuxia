"""Camera blocking in metres. Shared by the two renderers, with a common 30 fps clock."""

import math

FPS = 30
END = 414
CLIPS = [
    (0, 72, "Walk", 3),
    (72, 140, "Ready", 1),
    (140, 162, "Light1", 1),
    (162, 185, "Light2", 1),
    (185, 214, "Light3", 1),
    (214, 238, "Guard", 0.45),
    (238, 253, "Parry", 1),
    (253, 272, "DodgeRight", 1),
    (272, 297, "Pursuit", 1),
    (297, 318, "Ready", 0.35),
    (318, 363, "Finisher", 1),
    (363, END, "Ready", 0.8),
]
# [first frame, exclusive last frame, eye A, eye B, aim A, aim B, focal length, aperture]
CAMERAS = [
    (0, 72, (1.55, -12.72, 1.12), (-1.58, -4.81, 1.48), (-0.39, -1.7, 1.76), (0.23, 1.01, 1.17), 36.0, 5.6),
    (72, 140, (-2.27, 2.18, 1.31), (-0.56, 2.94, 1.5), (0.15, 0.04, 1.39), (0.045, 0.09, 1.448), 54.0, 3.5),
    (140, 214, (3.27, 3.37, 1.15), (-2.32, 4.36, 1.29), (-0.16, 0.27, 1.047), (0.07, 0.31, 1.052), 36.0, 4.8),
    (214, 297, (4.3, 0.05, 1.16), (3.54, 3.0, 1.43), (0.0, 0.18, 1.04), (0.0, 0.42, 0.98), 29.0, 4.5),
    (
        297,
        363,
        (-3.86, 2.59, 0.89),
        (-3.6, -1.16, 1.57),
        (-0.21, 0.45, 1.017),
        (0.0, 0.569, 1.073),
        32.0,
        4.0,
    ),
    (
        363,
        END,
        (-1.51, -4.46, 1.16),
        (0.814, -7.46, 1.04),
        (0.39, 1.44, 1.16),
        (-0.27, 4.73, 1.925),
        34.0,
        5.6,
    ),
]


def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def plus(a, b):
    return tuple(x + y for x, y in zip(a, b))


def ease(frame, a, b):
    u = max(0.0, min(1.0, (frame - a) / (b - a)))
    return u * u * (3.0 - 2.0 * u)


def flurry(frame):
    """A gust comes down the street, followed by the wake of the finishing cut."""
    t = frame / FPS
    wake = ease(frame, 330, 351)
    return (
        0.084 * t + 0.21 * math.sin(t * 1.3) + 0.53 * wake,
        0.14 * math.sin(t * 0.9) - 0.26 * math.cos(t * 0.54) + 0.63 * wake,
        1.35 - 0.129 * t + 0.058 * math.cos(t * 2.6) + 0.18 * math.sin(wake * math.pi),
    )


def expression(frame):
    """Store separate non-negative, mutually exclusive targets for the two eye directions."""

    def beat(a, b, c, d):
        return ease(frame, a, b) * (1.0 - ease(frame, c, d))

    lid = max(beat(t - 2, t, t + 0.4, t + 3.4) for t in (39, 99, 222, 305, 389))
    gaze = (
        0.26 * beat(63, 77, 86, 99)
        - 0.31 * beat(98, 103, 111, 123)
        + 0.14 * beat(119, 129, 139, 148)
        - 0.35 * beat(232, 238, 258, 274)
    )
    resolve = 0.075 + 0.48 * beat(59, 85, 355, 389) + 0.31 * beat(119, 140, 201, 218)
    resolve += 0.28 * beat(232, 239, 287, 297) + 0.4 * beat(312, 329, 344, 355)
    return {
        "Blink": lid,
        "Wince": 0.17 * beat(238, 242, 243, 248) + 0.098 * beat(337, 343, 345, 353),
        "Resolve": resolve,
        "GlanceL": max(-gaze, 0.0) * (1.0 - lid),
        "GlanceR": max(gaze, 0.0) * (1.0 - lid),
    }


def rest_expression(frame, last, alert=False):
    phase = frame / last
    shut_at = round(last * (0.71 if alert else 0.58))
    shut = ease(frame, shut_at - 2, shut_at) * (1.0 - ease(frame, shut_at + 0.41, shut_at + 3.36))
    look = (0.103 if alert else 0.224) * math.sin(math.tau * phase) * (1.0 - shut)
    return {
        "Blink": shut,
        "GlanceL": max(-look, 0.0),
        "GlanceR": max(look, 0.0),
        "Resolve": (0.59 if alert else 0.089) + 0.055 * math.sin(math.tau * phase),
    }


def hero(frame):
    x = 1.36 * ease(frame, 253, 271) - 0.48 * ease(frame, 272, 286)
    y = min(0.0, (frame - 72) * 2.18 / FPS)
    y += 0.22 * ease(frame, 143, 153) + 0.13 * ease(frame, 171, 179) + 0.26 * ease(frame, 191, 202)
    y += 1.35 * ease(frame, 272, 285) + 0.38 * ease(frame, 327, 343)
    return (x, y, 0.008)


def camera(shot, frame):
    a, b, eye0, eye1, look0, look1, lens, iris = shot
    t = (frame - a) / (b - a)
    t = 0.38 * t + 0.62 * ease(frame, a, b)
    eye = lerp(eye0, eye1, t)
    look = lerp(look0, look1, t)
    # Leave space above the higher topknot, especially in the close portrait.
    lift = .165 if a==72 else .096
    eye = plus(eye,(0.,0.,lift*.73))
    look = plus(look,(0.,0.,lift))
    if a >= 140:
        # Smoothly follow the ground trajectory and let the sword move freely.
        move = hero(frame)
        eye = plus(eye, tuple(0.63 * v for v in move) if a == 214 else move)
        look = plus(look, move)
    return eye, look, lens, iris
