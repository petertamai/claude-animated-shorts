"""python render.py still 0.5 2.3 4        -> stills/0.50.jpg ...   look at these first
python render.py video draft.mp4 6         -> fast, 6 passes
python render.py video final.mp4 28        -> slow, 28 passes
Then it looks at the film: frames that did not move, black frames, and a sheet with 3 pictures a second next to the film."""
import sys, time, base64, pathlib, platform, subprocess as sp, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(HERE))); threading.Thread(target=web.serve_forever, daemon=True).start()
def check(path):
    q = sp.run(["ffmpeg", "-hide_banner", "-i", path, "-vf", "scale=270:-2:flags=area,mpdecimate=hi=64:lo=32:frac=0.01:max=0,showinfo", "-f", "null", "-"], capture_output=True, text=True).stderr.count("pts_time")
    n = int(sp.run(["ffprobe", "-v", "error", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip(",\n "))
    b = sp.run(["ffmpeg", "-hide_banner", "-i", path, "-vf", "blackframe=99:24", "-f", "null", "-"], capture_output=True, text=True).stderr.count("pblack")
    sheet = str(pathlib.Path(path).with_suffix(".sheet.png")); sp.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", f"fps=3,scale=250:-2,tile=8x{-(-n // 80)}:padding=4", "-frames:v", "1", sheet], check=True)
    print(f"{n} frames, {n - q} without movement, {b} black. Now LOOK at {sheet}")
if len(sys.argv) < 3: sys.exit(__doc__)
with sync_playwright() as p:
    gpu = ["--use-angle=metal"] if platform.system() == "Darwin" else []
    b = p.chromium.launch(args=[*gpu, "--enable-gpu", "--ignore-gpu-blocklist"]); g = b.new_page(viewport={"width": 1080, "height": 1920}); bad = []
    g.on("pageerror", lambda e: bad.append(str(e))); g.on("console", lambda c: print(c.type, c.text[:600]) if c.type == "error" else None)
    g.goto(f"http://127.0.0.1:{web.server_port}/index.html")
    try: g.wait_for_function("window.ready", timeout=60000)
    except Exception: sys.exit("The scene did not start: " + ("; ".join(bad) or "no message. Did you run npm install?"))
    g.set_default_timeout(300000); shot = lambda t, n: base64.b64decode(g.evaluate("([t,n])=>shot(t,n)", [t, n])); t0 = time.time()
    if sys.argv[1] == "still":
        (HERE / "stills").mkdir(exist_ok=True)
        for t in map(float, sys.argv[2:]): (HERE / "stills" / f"{t:.2f}.jpg").write_bytes(shot(t, 32)); print(f"stills/{t:.2f}.jpg")
    else:
        out, passes, n = sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 24, round(g.evaluate("DUR") * 30)
        f = sp.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "30", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
                      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out], stdin=sp.PIPE)
        for i in range(n): f.stdin.write(shot(i / 30, passes))
        f.stdin.close(); assert f.wait() == 0, "ffmpeg stopped"; print(f"{n} frames in {time.time() - t0:.0f} s"); check(out)
    if bad: print("ERRORS in the page:", *bad, sep="\n")
    b.close()
