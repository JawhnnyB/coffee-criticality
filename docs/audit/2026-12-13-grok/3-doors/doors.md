# Doors a person can walk through

Every door in `ROOMS`, two starts, real keys, at most two keys, six seconds on the try. `bootPlay` first so a room beat does not freeze the walk. Warps stay in the script as setup (they only place the start). No game file changed.

The first key aims at the door's center line. The second key, if the first one gets there, walks into the door. A try that is still moving when the six seconds end is **short**, not stuck. The lot is 70 px/s, so a straight line longer than about 420 px cannot finish. Those four are open.

The reactor's middle `(176, 128)` is inside the vessel hit. Maintenance's middle is inside `pipe_v`. The break room's middle is inside the kettle. Those three starts never take a step. The arrival walks are the fair ones.

A player stops one step short of a hit (the step would land inside it), so the point in the table is beside the box, not inside it.

| room → door | start | keys | reached | time | stuck at | proposal |
|---|---|---|---|---|---|---|
| cafe → lot | arrive via parlor | up, then right | yes | 3.7s | | |
| cafe → lot | middle | right | yes | 2.4s | | |
| cafe → parlor | arrive via lot | left | no | 2.4s | 146,126 on the counter `{x:56, y:96, w:80, h:48}`, Mabel on that face | Leave the counter. It is the counter. The middle start reaches the parlor. She is a person, not a hit. `content.ts` cafe counter; native size in `artSpec.ts`. Screenshot `cafe-to-parlor-arrive via Lot.png` |
| cafe → parlor | middle | down | yes | 1.8s | | |
| parlor → cafe | just inside the door | up | yes | 0.6s | | |
| parlor → cafe | middle | up | yes | 1.8s | | |
| gate → cafe | arrive via hall | left | short | 6.1s | still walking | Leave it. The lot is longer than six seconds. |
| gate → cafe | middle | up, then left | short | 8.1s | still walking | Leave it. |
| gate → hall | arrive via cafe | right | short | 6.1s | still walking | Leave it. |
| gate → hall | middle | up, then right | yes | 3.2s | | |
| corridor → lot | arrive via control | down, then left | yes | 4.1s | | |
| corridor → lot | middle | left | yes | 2.9s | | |
| corridor → control | arrive via lot | right | yes | 5.1s | | |
| corridor → control | middle | up | yes | 1.8s | | |
| corridor → engineering | arrive via lot | right | yes | 5.1s | | |
| corridor → engineering | middle | down | yes | 1.8s | | |
| corridor → break | arrive via lot | right | yes | 5.1s | | |
| corridor → break | middle | right | yes | 2.8s | | |
| control → hall | arrive via core | left | no | 0.8s | 284,128 on the console `{x:224, y:80, w:50, h:50}` | Leave the console. It is the Academy terminal, and the middle start reaches this door. The cabinet `{x:288, y:144, w:34, h:50}` stands beside the same lane but the feet stopped on the console. `content.ts:1636` and `:1640`. Screenshot `control-to-corridor-arrive via Core.png` |
| control → hall | middle | down | yes | 1.8s | | |
| control → core | arrive via hall | up, then right | yes | 3.9s | | |
| control → core | middle | right | no | 1.2s | 214,128 on the same console | Leave it. The arrival walk reaches the door. |
| engineering → hall | arrive via maint | left | no | 1.2s | 267,128 on the ΔT bench `{x:192, y:94, w:66, h:52}` | Same shrink as the east door, below. The middle start reaches the hall. |
| engineering → hall | middle | up | yes | 1.8s | | |
| engineering → maint | arrive via hall | down, then right | no | 1.8s | 183,120 on the bench `{x:192, y:94, w:66, h:52}` | Shrink the bench hit to its near edge, `{x:192, y:136, w:66, h:12}`, so the east door's center line (y 128) gets past. `content.ts:1670` |
| engineering → maint | middle | right | no | 0.6s | 183,128 on the same bench | Same. |
| break → hall | arrive via core | down, then left | no | 3.1s | 156,109 on the kettle `{x:96, y:87, w:50, h:43}` | Shrink the kettle to its feet, `{x:104, y:116, w:34, h:14}`. The hit fills the middle of a small room and closes both doors. `content.ts:1703` |
| break → hall | middle | left | no | 0.4s | 144,112, middle is inside the kettle | Same. |
| break → core | arrive via hall | right | no | 1.2s | 86,112 on the kettle | Same. |
| break → core | middle | right | no | 0.4s | 144,112, inside the kettle | Same. |
| reactor → control | arrive via break | up | no | 1.0s | 40,188 on the cabinet `{x:32, y:128, w:34, h:50}` | Shrink the cabinet to its feet, `{x:32, y:162, w:34, h:16}`, and the valve to its base, `{x:81, y:115, w:14, h:14}`. The two of them close the west door except along the top wall near y 80. `content.ts:1743` and `:1739`. Screenshot `reactor-to-control-arrive via Break.png` |
| reactor → control | middle | left | no | 0.4s | 176,128, middle is inside the vessel `{x:146, y:92, w:74, h:46}` | Leave the vessel. `content.ts:1732` |
| reactor → break | arrive via control | down | no | 0.4s | 38,128 on the same cabinet | Same feet shrink as the west door. |
| reactor → break | middle | left | no | 0.4s | inside the vessel | Leave the vessel. |
| reactor → maint | arrive via control | right | no | 0.4s | 38,128 on the same cabinet | Same. |
| reactor → maint | middle | down | no | 0.4s | inside the vessel | Leave the vessel. |
| maintenance → core | arrive via eng | right | no | 2.4s | 169,121 on `pipe_v` `{x:178, y:96, w:12, h:64}` | The north door's center (x 176) is under the pipes. The only gap is about x 200–210. Move `pipe_corner` and `pipe_v` 24 pixels east (x 172 → 196, x 178 → 202) and cut `pipe_h` to `{x:144, y:82, w:16, h:12}` so the door center is in the gap. `content.ts:1772`–`1775`. Screenshot `maintenance-to-reactor-arrive via Eng.png` |
| maintenance → core | middle | up | no | 0.4s | 176,128 inside `pipe_v` `{x:178, y:96, w:12, h:64}` | Same move. The middle point starts inside that pipe. |
| maintenance → eng | arrive via core | down | no | 1.0s | 176,73 on `pipe_h` `{x:144, y:82, w:32, h:12}` | Same. You cannot come back down through the door center either. |
| maintenance → eng | middle | left | no | 0.4s | 176,128 inside `pipe_v` | Same. |
| maintenance, dose sticker (not a door) | west door, one key right | right | no | 2.4s | 169,121 on the same `pipe_v` | The sticker `{x:225, y:129, w:14, h:14}` sits behind that pipe, and Tommy is on the far side of it. Leave the pipe. Move the sticker about 80 pixels west, to the open floor before the valve (around x 145, y 129), or leave it and come down from the north gap. `content.ts:1777`. Screenshot `maintenance-dose-from-west.png` |

Twenty doors, forty walks, plus the sticker. Stuck shots are in this folder, player in view. Corridor doors all reached. The three C's script stopped on are the maintenance pipes, the reactor cabinet (with the valve beside it), and the dose sticker.
