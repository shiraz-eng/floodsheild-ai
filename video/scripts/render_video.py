"""Reproducible renderer for the FloodShield AI competition demo (295 s).
Inputs : video/raw/*.webm (Playwright recordings, real-mode build), presentation deck PDF (research slides), assets/approved-brand,
         video/raw/evidence/*.png, video/scripts/narration.json
Voice  : Windows SAPI 'Microsoft Zira Desktop' (synthetic; NOT a human voice). No music (none licensed).
Needs  : python with pymupdf + pillow, ffmpeg/ffprobe on PATH, Windows PowerShell for TTS.
Usage  : python video/scripts/render_video.py      (run from the repo root)
"""
import json, os, re, subprocess, shutil, wave
import pymupdf
from PIL import Image, ImageDraw, ImageFont

ROOT = os.getcwd()
W = os.path.join(ROOT, "video", "_work")
for d in ("seg", "aud", "slides"):
    os.makedirs(os.path.join(W, d), exist_ok=True)
FF = shutil.which("ffmpeg") or "ffmpeg"
NAR = json.load(open("video/scripts/narration.json", encoding="utf-8"))
DUR = [s["dur"] for s in NAR]
assert sum(DUR) == 295, sum(DUR)
NAVY = (11, 41, 66)

def run(a):
    r = subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error"] + a, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("FFERR " + r.stderr[-800:])

# ---- slides from the research deck
doc = pymupdf.open("presentation/FloodShield_AI_Competition_Deck.pdf")
for n in (3, 4, 7, 8, 17, 18):
    doc[n - 1].get_pixmap(dpi=144).save(os.path.join(W, "slides", f"slide{n}.png"))

# ---- brand title + closing cards (working mark, ADR-0024; not an approved brand asset)
def font(sz, bold=False):
    return ImageFont.truetype("C:/Windows/Fonts/" + ("calibrib.ttf" if bold else "calibri.ttf"), sz)
def card(path, headline, sub, foot):
    im = Image.new("RGB", (1920, 1080), NAVY)
    d = ImageDraw.Draw(im)
    mark = Image.open("assets/approved-brand/floodshield-mark.png").convert("RGBA")
    mark.thumbnail((200, 200))
    im.paste(mark, (960 - mark.width // 2, 230), mark)
    for y, t, f, c in ((480, headline, font(96, True), "white"), (600, sub, font(46), (190, 215, 240)), (960, foot, font(30), (240, 190, 60))):
        w = d.textlength(t, font=f)
        d.text((960 - w / 2, y), t, font=f, fill=c)
    im.save(path)
card(os.path.join(W, "slides", "title.png"), "FloodShield AI", "Predict. Prevent. Protect. Rescue. Recover.", "PROTOTYPE · SIMULATED DATA · NO LIVE FLOOD FEED · NO FLOOD PREDICTION")
card(os.path.join(W, "slides", "closing.png"), "FloodShield AI", "One platform. Connected communities. Coordinated response.", "A more resilient future · Prototype with simulated data")
for n in ("title", "closing"):
    shutil.copy(os.path.join(W, "slides", f"{n}.png"), f"video/graphics/{'title_cards' if n=='title' else 'closing_cards'}/{n}.png")

FIT = "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x0B2942,fps=30,format=yuv420p"
def img(name, sec, out):
    run(["-loop", "1", "-framerate", "30", "-i", os.path.join(W, "slides", name + ".png"), "-t", str(sec),
         "-vf", "scale=2400:-1,zoompan=z='min(zoom+0.0003,1.05)':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1920x1080:fps=30,format=yuv420p",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-an", out])
def vid(name, sec, out, speed=1.0, ss=0.8):
    run(["-ss", str(ss), "-i", f"video/raw/{name}.webm", "-vf", f"setpts=PTS/{speed},tpad=stop_mode=clone:stop_duration=12,{FIT}",
         "-t", str(sec), "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-an", out])
def still(path, sec, out):
    run(["-loop", "1", "-framerate", "30", "-i", path, "-t", str(sec), "-vf", FIT, "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-an", out])
def montage(sec, out):
    # desktop screenshot + the real mobile recording on navy
    run(["-f", "lavfi", "-i", f"color=c=0x0B2942:s=1920x1080:r=30:d={sec}", "-loop", "1", "-framerate", "30", "-i", "video/raw/evidence/02-gov-command-center.png",
         "-ss", "1.5", "-i", "video/raw/09_mobile.webm",
         "-filter_complex", "[1:v]scale=1180:-1[a];[2:v]scale=-2:940,fps=30[m];[0:v][a]overlay=70:200[b];[b][m]overlay=1380:70:shortest=0,format=yuv420p",
         "-t", str(sec), "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-an", out])

S = lambda n: os.path.join(W, "seg", n)
# scene durations come from narration.json (sum 295); clean old segments first so stale parts are not concatenated
for f in os.listdir(S("")):
    if re.fullmatch(r"v\d+_\d\.mp4", f):
        os.remove(S(f))
doc[1].get_pixmap(dpi=144).save(os.path.join(W, "slides", "slide2.png"))
img("slide2", 14, S("v1_0.mp4"))
img("slide3", 13, S("v2_0.mp4")); img("slide4", 13, S("v2_1.mp4"))
img("slide7", 9, S("v3_0.mp4")); img("slide8", 9, S("v3_1.mp4"))
still(os.path.join(W, "slides", "title.png"), 4, S("v4_0.mp4")); montage(8, S("v4_1.mp4"))
vid("03_geographic_map", 30, S("v5_0.mp4"), 1.9)           # full map workspace (search, province/district, layers, marker tooltip)
vid("11_alert_publish", 21, S("v6_0.mp4"), 1.9)             # government drafts, authorizes and publishes an official alert
vid("12_alert_citizen", 6, S("v6_1.mp4"), 1.8, ss=0.5)      # the citizen sees it
vid("04_citizen", 20, S("v6_2.mp4"), 1.365, ss=11.5)         # request submission and tracking
vid("10_shelters", 13, S("v6_3.mp4"), 2.3, ss=0.5)         # citizen shelter finder + map
vid("02_government", 32, S("v7_0.mp4"), 1.19)
vid("06_ngo", 20, S("v8_0.mp4"), 1.15)
vid("07_donor", 16, S("v9_0.mp4"), 1.0)
vid("08_ai_planner", 42, S("v10_0.mp4"), 0.8)
img("slide18", 8, S("v11_0.mp4")); img("slide17", 7, S("v11_1.mp4"))
still(os.path.join(W, "slides", "closing.png"), 10, S("v12_0.mp4"))

# ---- voice (SAPI Zira), faster until it fits the scene
for s in NAR:
    i = s["n"]; d = s["dur"]
    parts_ = s.get("parts") or [{"text": s["text"], "delay": 0.3}]
    wavs = []
    for j, pt in enumerate(parts_):
        limit = (parts_[j + 1]["delay"] if j + 1 < len(parts_) else d) - pt["delay"] - 0.5
        txt = os.path.join(W, "aud", f"s{i}_{j}.txt"); wav = os.path.join(W, "aud", f"s{i}_{j}.wav")
        open(txt, "w", encoding="utf-8").write(pt["text"])
        rate = -3
        while True:
            ps = (f"Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SelectVoice('Microsoft Zira Desktop'); "
                  f"$s.Rate={rate}; $s.SetOutputToWaveFile('{wav}'); $s.Speak([IO.File]::ReadAllText('{txt}')); $s.Dispose()")
            subprocess.run(["powershell", "-NoProfile", "-Command", ps], check=True)
            w = wave.open(wav); sec = w.getnframes() / w.getframerate(); w.close()
            if sec <= limit or rate >= 4:
                break
            rate += 1
        pt["tts"] = round(sec, 1)
        print(i, j, "slot", round(limit, 1), "tts", pt["tts"], "rate", rate)
        dl = int(pt["delay"] * 1000)
        run(["-i", wav, "-af", f"adelay={dl}|{dl},apad=whole_dur={d},aresample=48000", "-t", str(d), "-ac", "2", S(f"a{i}_{j}.wav")])
        wavs.append(S(f"a{i}_{j}.wav"))
    s["parts"] = parts_
    if len(wavs) == 1:
        shutil.copy(wavs[0], S(f"a{i}.wav"))
    else:
        ins = []
        for w_ in wavs: ins += ["-i", w_]
        run(ins + ["-filter_complex", f"amix=inputs={len(wavs)}:normalize=0,atrim=0:{d}", "-ac", "2", S(f"a{i}.wav")])


# ---- concat
parts = []
for i in range(1, 13):
    parts += sorted(f for f in os.listdir(S("")) if re.fullmatch(rf"v{i}_\d\.mp4", f))
open(S("vlist.txt"), "w").write("".join(f"file '{S(p)}'\n" for p in parts))
run(["-f", "concat", "-safe", "0", "-i", S("vlist.txt"), "-c", "copy", S("video_nosub.mp4")])
open(S("alist.txt"), "w").write("".join(f"file '{S(f'a{i}.wav')}'\n" for i in range(1, 13)))
run(["-f", "concat", "-safe", "0", "-i", S("alist.txt"), "-c", "copy", S("audio.wav")])
shutil.copy(S("audio.wav"), "video/audio/voiceover.wav")

# ---- subtitles (aligned to the synthetic voiceover)
def ts(t):
    return f"{int(t//3600):02d}:{int(t%3600//60):02d}:{int(t%60):02d},{int(round((t-int(t))*1000)):03d}"
cues = []; n = 0; start = 0.0
for s in NAR:
    for pt in s["parts"]:
        ws = pt["text"].split(); ch = []; cur = []
        for x in ws:
            cur.append(x)
            if len(cur) >= 10 or (x.endswith((".", ",")) and len(cur) >= 6):
                ch.append(" ".join(cur)); cur = []
        if cur: ch.append(" ".join(cur))
        tot = sum(len(c) for c in ch); t = start + pt["delay"]
        for c in ch:
            dd = pt["tts"] * len(c) / tot; n += 1
            cues.append(f"{n}\n{ts(t)} --> {ts(t+dd-0.05)}\n{c}\n"); t += dd
    start += s["dur"]
open("video/SUBTITLES.srt", "w", encoding="utf-8").write("\n".join(cues))
shutil.copy("video/SUBTITLES.srt", S("subs.srt"))
os.chdir(S(""))
out = os.path.join(ROOT, "video", "final", "FloodShield_AI_Competition_Demo.mp4")
run(["-i", "video_nosub.mp4", "-i", "audio.wav", "-vf",
     "subtitles=subs.srt:original_size=1920x1080:force_style='FontName=Arial,FontSize=8,PrimaryColour=&HFFFFFF&,OutlineColour=&H000000&,Outline=1,Alignment=2,MarginV=6'",
     "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out])
print("done", out)
