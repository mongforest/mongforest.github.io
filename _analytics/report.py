"""Read aggregate counts via the operator's Wrangler session. Never publish a report."""
import argparse
import base64
import json
import os
from datetime import datetime, timezone, timedelta
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
KST = timezone(timedelta(hours=9))
OUTPUT = Path.home() / "Downloads/mongforest.com/analytics"
# Do not export sparse combinations to the dashboard. Read totals per dimension.
QUERY = """WITH recent AS (
  SELECT * FROM daily WHERE day >= date('now','+9 hours','-89 days')
)
SELECT day, action AS metric, SUM(hits) AS n, SUM(firsts) AS f FROM recent GROUP BY day,action
UNION ALL SELECT day, 'from_'||source,
 SUM(CASE WHEN action='view' THEN hits ELSE 0 END),
 SUM(CASE WHEN action IN ('play_card','play_help') THEN firsts ELSE 0 END)
 FROM recent WHERE action IN ('view','play_card','play_help') GROUP BY day,source
UNION ALL SELECT day, 'size_'||screen, SUM(hits), 0 FROM recent WHERE action='view' GROUP BY day,screen
UNION ALL SELECT day, 'lang_'||lang, SUM(hits), 0 FROM recent WHERE action='view' GROUP BY day,lang
ORDER BY day,metric"""


def query(local):
    flags = ["--local", "--persist-to", str(local.resolve())] if local else ["--remote"]
    if not local and "00000000-0000-0000-0000-000000000000" in (ROOT / "wrangler.jsonc").read_text():
        raise SystemExit("아직 수집 서버를 배포하지 않았습니다. 실제 통계는 연결한 뒤부터 볼 수 있습니다.")
    cmd = ["wrangler", "d1", "execute", "DB", "--config", str(ROOT / "wrangler.jsonc"),
           *flags, "--command", " ".join(QUERY.split()), "--json"]
    raw = subprocess.check_output(cmd, cwd=ROOT, timeout=60, env={**os.environ, "WRANGLER_SEND_METRICS": "false"})
    result = json.loads(raw)
    if len(result) != 1 or not result[0].get("success"):
        raise SystemExit("통계 조회 실패. 이전 보고서를 유지합니다.")
    return result[0]["results"]


def render(rows, target, demo=False):
    target = target.resolve()
    if ROOT.parent in target.parents:
        raise ValueError("통계는 공개 저장소 밖에 저장해 주세요.")
    now = datetime.now(KST)
    payload = dict(rows=rows, day=now.date().isoformat(), asof=now.strftime("%Y. %m. %d. %H:%M"), demo=demo)
    css = (Path.home() / "puzzle-studio/production/mongforest/studio.css").read_text()
    logo = (ROOT.parent / "brand/mongforest-logo-transparent.png").read_bytes()
    html = (ROOT / "dashboard.template").read_text().replace("@@STYLE@@", css)
    html = html.replace("@@LOGO@@", base64.b64encode(logo).decode())
    html = html.replace("@@DATA@@", json.dumps(payload, ensure_ascii=True).replace("<", r"\u003c"))
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=target.parent, delete=False, encoding="utf-8") as temp:
        temp.write(html)
    os.replace(temp.name, target)
    return target


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--local", type=Path, help="Read a local Wrangler test database")
    parser.add_argument("--open", action="store_true")
    args = parser.parse_args()
    data = query(args.local)
    path = render(data, OUTPUT / ("test.html" if args.local else "visits.html"), bool(args.local))
    print("일별 집계", len(data), "행", path)
    if args.open:
        subprocess.run(["open", str(path)], check=True)
