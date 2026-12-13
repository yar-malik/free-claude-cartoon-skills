# "Easy Door" — vertical Short (1080x1920, ~20 s)

**Characters**
- **Noob**: classic yellow square head, sky-blue shirt with a white stripe, green trousers, dark shoes. Prop: an orange
  plastic safety hard hat with a white stripe and a little headlamp (he is *playing it safe*). Big hopeful eyes.
  Voice: `say -v Junior`.
- **Pro**: pale tan head, spiky black hair (stacked blocks), black sunglasses, black hoodie with a red stripe and a red
  lightning print, grey trousers, white sneakers. Always calm, hands in pockets. Voice: `say -v Daniel`.

**Places**
1. **The Door Hall** (golden hour): a stone castle wall with three big wooden doors, each with a glowing sign:
   **EASY** (green), **HARD** (orange), **IMPOSSIBLE** (red, with skulls, chains and warning stripes). Torches with
   flames, banners, crates, barrels, potted plants, rocks, bunting, lamp posts, floating dust, blocky mountains and clouds
   behind.
2. **Behind EASY**: a dark volcanic cavern, a tiny ledge, then a GIANT lava gap with a far-away ledge and a checkpoint flag.
   Lava light from below, embers rising, rock pillars.
3. **Behind IMPOSSIBLE**: a short, cosy, carpeted hallway, three steps long, warm lamps, and a gold trophy on a pedestal.

## Hook (first second)
A red **"CHOOSE WISELY"** stamp slams onto the screen as the camera punches in low on the three doors, the IMPOSSIBLE door
glowing red, the noob in the foreground.

## Shots
| # | Shot | Camera | Action | Dialogue |
|---|------|--------|--------|----------|
| 1 | Hook | Low push-in on the three doors, noob in the foreground | Stamp slams, noob looks from door to door | **NOOB:** "Easy, Hard, or Impossible?" |
| 2 | Safe choice | Three-quarter close-up of the noob, slow push | Noob taps his hard hat, points at EASY, then runs into the Easy door | **NOOB:** "Easy. I'm playing it safe!" |
| 3 | The reveal | Crane up and back over the noob at the ledge to show the giant lava gap | Noob skids to a stop, arms flailing; stamp **"EASY???"** | **NOOB:** "THAT is Easy?!" |
| 4 | Pro's turn | Low angle on the pro at the IMPOSSIBLE door, then follow him through | Pro strolls in, hands in pockets; it's a three-step hallway; he lifts the trophy, confetti, fanfare | **PRO:** "Impossible? Oh. It's just a hallway." |
| 5 | The jump | Side view at the lava gap, then tilt down | Noob runs and jumps, falls way short, drops into the lava, sizzle, poof | **NOOB:** "Here goes nothing!" |
| 6 | Twist ending | Back in the Door Hall, two-shot, push in on the noob | Noob respawns black and smoking next to the pro holding the trophy; the EASY sign flickers and changes to **"EASY (TO FALL)"** | **PRO:** "Should've picked Impossible." |

## Sound
Voices from `say`; ffmpeg-made effects: a stamp hit for both stamps, whooshes on the cuts, running footsteps, a skid, a
boing for the jump, a falling whistle, a lava sizzle and a poof, a door creak, a fanfare and confetti pop for the trophy, a
respawn pop and a sad trombone at the end. A low hum/crackle under the lava shots.

## Rules
- No real game names or logos. Door signs, stamps and captions are the only words on screen.
- Every spoken line appears as a big caption.
- Shot lengths come from the real audio lengths (`build.mjs` writes `timeline.js`).
