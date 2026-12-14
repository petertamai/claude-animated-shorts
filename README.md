# Animated shorts with Claude

Funny 3D cartoon clips, made only with code. No 3D program, no downloaded models, no AI video tool. You say the joke, Claude builds the characters, animates them, looks at its own pictures and fixes them.

![The button: a small robot presses the button it should not press](media/the-button.gif)

This one is in the `starter` folder. Claude Opus 5.5 wrote every line of it.

## How to use it

You need [Claude Code](https://claude.com/claude-code). Get the skill:

```bash
git clone https://github.com/petertamai/claude-animated-shorts ~/.claude/skills/animated-shorts
```

Then open Claude Code in an empty folder and write:

> Use the animated-shorts skill. Make a funny 5-second clip: a toaster that is afraid of bread.

Claude checks what is missing on your computer and installs it before the first clip.

## What it needs

| Library or program | What it does |
|---|---|
| [Node](https://nodejs.org) 18 or newer | gets the next two |
| [three.js](https://threejs.org) | 3D |
| [GSAP](https://gsap.com) | movement |
| [Python](https://www.python.org) 3.9 or newer | runs the render script |
| [Playwright](https://playwright.dev/python/) and its Chromium | draws every frame |
| [ffmpeg](https://ffmpeg.org) | turns the frames into a film |

By hand on a Mac: `brew install node python ffmpeg`, then the steps below. The commands for Linux and Windows are in [SKILL.md](SKILL.md).

## Try the example first

```bash
cp -r ~/.claude/skills/animated-shorts/starter my-clip && cd my-clip
npm install
python -m venv .venv && source .venv/bin/activate
pip install playwright && playwright install chromium
python render.py video final.mp4 28
```

`python` not found? On a Mac or Linux it can be called `python3`.

Less than half a minute on a fast Mac. It also makes `final.sheet.png`, the whole film in small pictures:

![The film in small pictures](media/sheet.png)

## What makes it work

1. **One joke, written down first.** Set-up, it gets worse, a pause, the surprise, the face after it.
2. **28 drawings for every single frame,** each with the light, the lens and the time moved a tiny bit, then mixed. That gives the soft shadows, the blur and the cinema look.
3. **Claude looks at its own pictures.** It renders, opens them, finds what is wrong, fixes it, and does it again. This matters more than any code here.

| File | What it is |
|---|---|
| `SKILL.md` | what Claude reads: the joke, the acting, the checks |
| `starter/engine.js` | camera, light, film look, speech bubbles |
| `starter/kit.js` | round shapes and worn paint |
| `starter/bot.js` | the small robot |
| `starter/scene.js` | the joke: start here and change it |
| `starter/render.py` | pictures, film and checks |

The clips on my channel also have my own character, voice and sounds. Those are not in here: make your own.

Built by [Piotr Tamulewicz](https://www.instagram.com/piotrtampro/) with Claude Opus 5.5.
