import json, re, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit

FEEDS = [["SBS", "https://news.sbs.co.kr/news/newsflashRssFeed.do"], ["매일경제", "https://www.mk.co.kr/rss/30000001/"], ["한국경제", "https://www.hankyung.com/feed/all-news"], ["경향신문", "https://www.khan.co.kr/rss/rssdata/total_news.xml"], ["동아일보", "https://rss.donga.com/total.xml"]]
KST = timezone(timedelta(hours=9))
PATH = Path("news.json")
def local(tag):
    return tag.rsplit("}", 1)[-1].lower()
def value(node, names):
    for child in node:
        if local(child.tag) in names:
            return "".join(child.itertext()).strip()
    return ""
def parse_date(raw):
    try:
        d = parsedate_to_datetime(raw)
    except (ValueError, TypeError, OverflowError):
        d = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    if d.tzinfo is None:
        raise ValueError("timezone unknown")
    return d
def collect(feed):
    name, url = feed
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "FRAMECHECK RSS reader/1.0"})
        with urllib.request.urlopen(req, timeout=20) as r:
            raw = r.read(8000001)
            if len(raw)>8000000: raise ValueError("RSS too large")
        root=ET.fromstring(raw)
        if local(root.tag) not in ("rss","rdf","feed"): raise ValueError("Not RSS")
        articles=[]
        for node in root.iter():
            if local(node.tag) not in ("item","entry"): continue
            title=value(node, {"title"})
            link=value(node, {"link"})
            for child in node:
                if local(child.tag)=="link" and child.get("rel","alternate")=="alternate" and child.get("href"):
                    link=child.get("href");break
            if not title or not link: continue
            link=urljoin(url,link)
            if urlsplit(link).scheme not in ("http","https"): continue
            try: d=parse_date(value(node,{"pubdate","published","date","issued"}))
            except (ValueError,TypeError,OverflowError): continue
            if d.astimezone(KST).year!=2026 or d>datetime.now(timezone.utc): continue
            articles.append(dict(title=title,url=link,domain=name,date=d.astimezone(timezone.utc).isoformat()))
        return dict(name=name,success=True,count=len(articles)),articles
    except Exception as e:
        return dict(name=name,success=False,count=0,error=str(e)),[]
def main():
    old=json.loads(PATH.read_text(encoding="utf-8")) if PATH.exists() else {"articles":[]}
    archive={a["url"]:a for a in old["articles"]}
    with ThreadPoolExecutor(max_workers=3) as pool:
        results=list(pool.map(collect,FEEDS))
    for status, articles in results:
        print(status)
        for a in articles: archive[a["url"]]=a
    data=dict(updated=datetime.now(timezone.utc).isoformat(), articles=sorted(archive.values(),key=lambda a:a["date"],reverse=True),results=[x[0] for x in results])
    tmp=PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False),encoding="utf-8")
    tmp.replace(PATH)
if __name__=="__main__": main()
