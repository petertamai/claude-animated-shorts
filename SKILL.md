---
name: animated-shorts
description: Use when asked for a short animated video, a funny 3D cartoon clip, a vertical animation for Reels, TikTok or YouTube Shorts, or a character animation made with code (three.js, GSAP, Playwright, ffmpeg) without downloaded models or AI video tools.
---

# Animated shorts with code

A 5 to 10 second vertical 3D cartoon, rendered frame by frame. Claude can already draw. What makes the clip good is one clear joke, acting, and **looking at your own pictures again and again**.

`starter/` is a complete small film (a robot and a button). Copy it, keep `engine.js` and `render.py`, make your own characters, colours and joke. Its look is a starting point, not a limit: fur, water, smoke, a full set are all possible.

## 0. Before the first clip: install what is missing

Nothing here works without these. Check first, install only what is missing, and tell the user what you install:

```bash
node -v; npm -v; ffmpeg -version; ffprobe -version; python --version
```

| Needed | For | Mac | Ubuntu / Debian | Windows |
|---|---|---|---|---|
| Node 18 or newer, with npm | gets three.js and GSAP | `brew install node` | `sudo apt install nodejs npm` | `winget install OpenJS.NodeJS.LTS` |
| ffmpeg, with ffprobe | makes the film and checks it | `brew install ffmpeg` | `sudo apt install ffmpeg` | `winget install Gyan.FFmpeg` |
| Python 3.9 or newer | runs `render.py` | `brew install python` | `sudo apt install python3 python3-venv` | `winget install Python.Python.3.12` |

Then start every clip like this. It brings the libraries: **three.js**, **GSAP**, **Playwright** and its **Chromium**.

```bash
cp -r ~/.claude/skills/animated-shorts/starter my-clip && cd my-clip     # the folder of this file + /starter
npm install                                                              # three and gsap, from package.json
python -m venv .venv && source .venv/bin/activate                        # Windows: .venv\Scripts\activate
pip install playwright && playwright install chromium                    # Linux: playwright install --with-deps chromium
python render.py still 1.0                                               # test: stills/1.00.jpg must show the robot
```

- `python` not found on a Mac or Linux: it is called `python3` there. After `activate`, plain `python` works.
- Every new terminal needs `source .venv/bin/activate` again, or call `.venv/bin/python render.py ...`.
- `brew` is missing, or a command wants the admin password: ask the user to run it.
- The speech bubbles use the font Arial Rounded MT Bold, which comes with every Mac. On Linux and Windows install the free font Nunito, or they fall back to plain Arial.
- Another library you want to use: `npm install <name>` **and** add it to the `importmap` in `index.html`, or the page does not find it.

## 1. The joke, before any code

Write these five lines and show them to the user when the idea is not theirs:

| Part | Question |
|---|---|
| Set-up | What does he want? Clear by second 1, something interesting already in frame 0 |
| Worse | How does it get worse, in one or two steps? |
| Pause | Where does everything stop, just before the surprise? |
| Surprise | What happens that nobody expects, but everybody understands? |
| Last beat | His face after it. Then cut |

It must work without sound and without explaining. If a stranger needs a sentence to get it, choose another joke. At most 5 speech bubbles, 1 to 4 easy words each, on screen at least 0.7 s.

## 2. Build

- **Every frame is a function of time.** No state from the frame before, no `Math.random`, so any second can be rendered alone and looks the same every time.
- **24 to 32 drawings per frame**, averaged, with sun, lens and time moved a little (`engine.js`): soft shadows, depth of field and motion blur in one trick.
- **The sharp point sits on the eyes** of whoever acts, and moves with them (`CAM.focus`).
- **Animate numbers, not meshes.** The character has a state `P` and a `pose()`; a GSAP timeline changes the numbers.
- **Acting:** a small move the other way first, then the move, then a hold. One thing moves at a time. Eyes go first, the body follows. Nobody stands dead still.
- **Shapes:** `paint()` only works on `rbox()`, `tube()`, or a shape wrapped in `edged()`. Pupils, lids and cheeks sit on a round surface: check that nothing pokes through it from the side.
- **Safe area:** faces, hands and text between y 220 and y 1560 of 1920, left of x 960 in the lower half. The apps cover the rest.
- **Own work only:** no company logos, no characters or designs that belong to somebody else, no copy of a picture found online.

## 3. Look, fix, repeat: at least three rounds

```bash
python render.py still 0.3 1.8 2.9      # single pictures, seconds
python render.py video draft.mp4 6      # fast film + draft.sheet.png
python render.py video final.mp4 28     # the real one
```

Open the pictures and look. The numbers that `render.py` prints are not enough: a film can have 0 bad frames and a character without a face. In every round:

1. **The sheet:** is the joke clear from these small pictures alone?
2. **The moment of the surprise, every frame:** `ffmpeg -ss 2.6 -i draft.mp4 -vf "scale=330:-2,tile=8x2" -frames:v 1 hit.png`
3. **Full size, at every important second,** answer each question:

| Question | Usual fix |
|---|---|
| Can I see both eyes when the face matters? | move the prop or the camera |
| Are the eyes sharp, not the hands? | `CAM.focus` on the eyes |
| Does the hand really touch the thing? | move the hand target, look again |
| Is anything cut off at the edge, floating, or passing through? | camera back, fix the position |
| Is something doubled in one frame? | a jump inside the open shutter: start the move from zero |
| Does a bubble cover a face? | move the bubble |

Write down what you saw, fix it, render again. Tell the user what is still weak.

## Common mistakes

| Mistake | Do |
|---|---|
| Looking only at a few stills | the sheet, plus every frame of the surprise |
| Two things happen at once | the viewer sees one of them: put them after each other |
| The surprise comes with no pause before it | hold 0.3 to 0.5 s, let him look at us |
| The clip ends on the surprise | one more beat: his face |
| Every colour strong | one quiet background, one strong colour for what matters |
