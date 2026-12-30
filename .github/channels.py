"""Refresh public metadata only. Preserve the last successful feed on network failure."""
import json
import os
from pathlib import Path
import sys
import urllib.request
from xml.etree import ElementTree

output = Path(sys.argv[1])
output.mkdir(parents=True, exist_ok=True)

def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "TheZenyx-Portfolio/1.0"})
    if url.startswith("https://api.github.com/") and os.environ.get("GH_TOKEN"):
        request.add_unredirected_header("Authorization", "Bearer " + os.environ["GH_TOKEN"])
    with urllib.request.urlopen(request, timeout=18) as response:
        return response.read(6_000_000).decode("utf-8")

def save(name, value):
    (output / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def github():
    data = json.loads(get("https://api.github.com/users/zenyyys/repos?per_page=100&sort=pushed"))
    entries = [r for r in data if not r["private"] and not r["fork"]
               and r["name"] not in ("zenyyys", "zenyyys.github.io")
               and (r["language"] or r["name"] == "voxora-tts")]
    if not entries:
        raise ValueError("Brak publicznych projektów")
    keys = ("name", "language", "description", "pushed_at", "stargazers_count")
    save("github.json", [{k: entry[k] for k in keys} for entry in entries[:6]])
    print("GitHub", len(entries))

def youtube():
    # Only the selected channel episodes may be published. Never import new uploads blindly.
    selected = ["lHO0KONyvvM", "Evg91k7qWAk", "s1qufXxTc0I", "sbKmHynzbuo", "UZyONGbIqQA", "Pswd2wU6FoA"]
    previous = output / "youtube.json"
    channel = "UC1FQ9wwShbtecjkbpC9zQFQ"
    print("YouTube", channel)
    root = ElementTree.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id=" + channel))
    old = json.loads(previous.read_text(encoding="utf-8")) if previous.is_file() else {"videos":[]}
    known = {v["id"]: v for v in old["videos"] if v["id"] in selected}
    for entry in root.findall("{*}entry"):
        vid = entry.findtext("{*}videoId", "")
        if vid in selected and entry.findtext("{*}channelId") == channel:
            known[vid] = dict(id=vid, title=entry.findtext("{*}title"), date=entry.findtext("{*}published"))
    entries = [known[vid] for vid in selected if vid in known]
    print("Publiczne filmy", len(entries))
    save("youtube.json", {"channel": channel, "videos":entries})

for fn in (github, youtube):
    try:
        fn()
    except Exception as error:
        print(f"::warning::{fn.__name__} — {error}")

