"""Add the website + social links block to YouTube video descriptions.

Usage:
  python yt_links.py --ids VIDEOID [VIDEOID ...]   # specific videos
  python yt_links.py --all --limit 150             # next N videos that don't have the block yet

Idempotent: videos that already contain the marker URL are skipped.
Costs 50 quota units per updated video (+1 per 50 listed), so keep --limit
well under the daily 10,000 so uploads still have room.
Uses ..\\..\\token_manage.json (read only; the token file is never written).
"""
import argparse, json, re, sys
from pathlib import Path
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

sys.stdout.reconfigure(encoding="utf-8")
TOKEN = Path(__file__).resolve().parents[2] / "token_manage.json"
MARKER = "theoneplaythrough.github.io"
BLOCK = (
    "━━━━━━━━━━━━━━━\n"
    "🌐 Website: https://theoneplaythrough.github.io\n"
    "🎵 TikTok: https://www.tiktok.com/@theoneplaythrough\n"
    "𝕏 X: https://x.com/OnePlayThrough"
)
LOG = Path(__file__).with_name("yt_links_log.json")


def new_description(desc: str) -> str:
    desc = desc.rstrip()
    lines = desc.split("\n")
    # keep a trailing hashtag-only line (Shorts) at the very end
    if lines and re.fullmatch(r"(#\w+\s*)+", lines[-1].strip() or "x"):
        tags = lines.pop()
        body = "\n".join(lines).rstrip()
        return f"{body}\n\n{BLOCK}\n\n{tags}"
    return f"{desc}\n\n{BLOCK}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", nargs="*")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--limit", type=int, default=150)
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()

    creds = Credentials.from_authorized_user_file(str(TOKEN))
    if not creds.valid:
        creds.refresh(Request())
    yt = build("youtube", "v3", credentials=creds)

    ids = a.ids or []
    if a.all:
        up = yt.channels().list(part="contentDetails", mine=True).execute()["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
        tok = None
        while True:
            r = yt.playlistItems().list(part="contentDetails", playlistId=up, maxResults=50, pageToken=tok).execute()
            ids += [i["contentDetails"]["videoId"] for i in r["items"]]
            tok = r.get("nextPageToken")
            if not tok:
                break

    log = json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else {}
    done = 0
    for i in range(0, len(ids), 50):
        for v in yt.videos().list(part="snippet", id=",".join(ids[i:i + 50])).execute()["items"]:
            sn = v["snippet"]
            if MARKER in sn.get("description", ""):
                continue
            if done >= a.limit:
                break
            body = {k: sn[k] for k in ("title", "description", "categoryId", "tags", "defaultLanguage", "defaultAudioLanguage") if k in sn}
            body["description"] = new_description(sn.get("description", ""))
            if len(body["description"]) > 5000:
                print("SKIP too long", v["id"]); continue
            if a.dry:
                print("=====", v["id"], sn["title"]); print(body["description"]); done += 1; continue
            yt.videos().update(part="snippet", body={"id": v["id"], "snippet": body}).execute()
            log[v["id"]] = sn["title"]
            done += 1
            print("updated", v["id"], sn["title"])
    if not a.dry:
        LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    print("done:", done, "total logged:", len(log))


if __name__ == "__main__":
    main()
