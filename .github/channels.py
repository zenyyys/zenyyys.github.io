"""Refresh public metadata only. Preserve the last successful feed on network failure."""
import json
from pathlib import Path
import re
import sys
import urllib.request
from xml.etree import ElementTree

output = Path(sys.argv[1])
output.mkdir(parents=True, exist_ok=True)

def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "TheZenyx-Portfolio/1.0"})
    with urllib.request.urlopen(request, timeout=18) as response:
        return response.read(6_000_000).decode("utf-8")

def save(name, value):
    (output / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def github():
    data = json.loads(get("https://api.github.com/users/zenyyys/repos?per_page=100&sort=pushed"))
    entries = [r for r in data if not r["private"] and not r["fork"] and r["name"] not in ("zenyyys", "zenyyys.github.io")]
    if not entries:
        raise ValueError("Brak publicznych projektów")
    keys = ("name", "language", "description", "pushed_at", "stargazers_count")
    save("github.json", [{k: entry[k] for k in keys} for entry in entries[:6]])
    print("GitHub", len(entries))

def youtube():
    previous = output / "youtube.json"
    if previous.is_file():
        channel = json.loads(previous.read_text(encoding="utf-8"))["channel"]
    else:
        page = get("https://www.youtube.com/@HISTORIANAPATYKU")
        match = re.search(r'(?:channel_id=|"externalId":"|itemprop="channelId" content=")(UC[\w-]{22})', page)
        if not match:
            raise ValueError("Nie udało się rozpoznać kanału")
        channel = match[1]
    if not re.fullmatch(r'UC[\w-]{22}', channel):
        raise ValueError("Nieprawidłowy identyfikator")
    print("YouTube", channel)
    root = ElementTree.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id=" + channel))
    entries = []
    for entry in root.findall("{*}entry"):
        vid = entry.findtext("{*}videoId", "")
        if re.fullmatch(r'[\w-]{11}', vid) and entry.findtext("{*}channelId") == channel:
            entries.append(dict(id=vid, title=entry.findtext("{*}title"), date=entry.findtext("{*}published")))
    print("Publiczne filmy", len(entries))
    if entries or not previous.exists():
        save("youtube.json", {"channel": channel, "videos":entries[:6]})

for fn in (github, youtube):
    try:
        fn()
    except Exception as error:
        print(f"::warning::{fn.__name__} — {error}")

