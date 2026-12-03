import json, re, urllib.request, xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit

FEEDS = [["경향신문", "https://www.khan.co.kr/rss/rssdata/total_news.xml"], ["국민일보", "https://www.kmib.co.kr/rss/data/kmibRssAll.xml"], ["동아일보", "https://rss.donga.com/total.xml"], ["서울신문", "https://www.seoul.co.kr/xml/rss/google_plan.xml"], ["세계일보", "http://www.segye.com/Articles/RSSList/segye_recent.xml"], ["조선일보", "https://www.chosun.com/arc/outboundfeeds/rss/?outputType=xml"], ["한겨레", "https://www.hani.co.kr/rss/"], ["EBN", "https://cdn.ebn.co.kr/rss/gns_allArticle.xml"], ["매일경제", "https://www.mk.co.kr/rss/30000001/"], ["머니투데이", "http://rss.mt.co.kr/mt_news.xml"], ["메트로", "https://www.metroseoul.co.kr/news/rss"], ["브릿지경제", "https://www.viva100.com/rssAll.xml"], ["서울경제", "https://www.sedaily.com/rss/newsall"], ["서울파이낸스", "https://cdn.seoulfn.com/rss/gn_rss_allArticle.xml"], ["아시아경제", "https://view.asiae.co.kr/rss/all.htm"], ["아주경제", "https://www.ajunews.com/rss/sokbo.xml"], ["이데일리", "http://rss.edaily.co.kr/edaily_news.xml"], ["이투데이", "https://rss.etoday.co.kr/eto/etoday_news_all.xml"], ["조선비즈", "https://biz.chosun.com/arc/outboundfeeds/rss/?outputType=xml"], ["조세일보", "https://www.joseilbo.com/Contents/rss/rss_total.php"], ["파이낸셜뉴스", "https://www.fnnews.com/rss/r20/fn_realnews_all.xml"], ["프라임경제", "https://www.newsprime.co.kr/data/rss/news.xml"], ["한국경제", "https://www.hankyung.com/feed/all-news"], ["헤럴드경제", "https://biz.heraldcorp.com/rss/google/newsAll"], ["IT동아", "https://it.donga.com/feeds/rss/"], ["바이라인네트워크", "https://byline.network/feed/"], ["보안뉴스", "https://www.boannews.com/media/news_rss.xml"], ["블로터", "https://cdn.bloter.net/rss/gns_allArticle.xml"], ["아이뉴스24", "https://www.inews24.com/rss/news_all.xml"], ["전자신문", "https://rss.etnews.com/Section901.xml"], ["지디넷코리아", "https://feeds.feedburner.com/zdkorea"], ["코메디닷컴", "https://kormedi.com/feed/"], ["테크M", "https://www.techm.kr/rss/allArticle.xml"], ["뉴시스", "https://www.newsis.com/RSS/sokbo.xml"], ["연합뉴스", "https://www.yna.co.kr/rss/news.xml"], ["JTBC", "https://fs.jtbc.co.kr/RSS/newsflash.xml"], ["MBN", "https://www.mbn.co.kr/rss/politics/"], ["SBS", "https://news.sbs.co.kr/news/newsflashRssFeed.do"], ["TV조선", "https://news.tvchosun.com/site/data/rss/rss.xml"], ["연합뉴스TV", "https://www.yonhapnewstv.co.kr/browse/feed/"], ["노컷뉴스", "https://rss.nocutnews.co.kr/news/news.xml"], ["데일리NK", "https://www.dailynk.com/feed/"], ["미디어오늘", "http://www.mediatoday.co.kr/rss/allArticle.xml"], ["시사IN", "https://www.sisain.co.kr/rss/allArticle.xml"], ["시사저널", "https://www.sisajournal.com/rss/allArticle.xml"], ["오마이뉴스", "http://rss.ohmynews.com/rss/ohmynews.xml"], ["주간경향", "https://weekly.khan.co.kr/rss/rssdata/world_news.xml"], ["폴리뉴스", "https://www.polinews.co.kr/rss/allArticle.xml"], ["프레시안", "https://www.pressian.com/api/v3/site/rss/news"], ["한겨레21", "https://h21.hani.co.kr/rss/"], ["금융소비자뉴스", "https://www.newsfc.co.kr/rss/allArticle.xml"], ["대한금융신문", "https://www.kbanker.co.kr/rss/allArticle.xml"], ["보험매일", "https://www.fins.co.kr/rss/allArticle.xml"], ["보험저널", "https://www.insjournal.co.kr/rss/allArticle.xml"], ["파이낸셜투데이", "https://www.ftoday.co.kr/rss/allArticle.xml"], ["한국보험신문", "https://www.insnews.co.kr/rss/allArticle.xml"], ["라포르시안", "https://www.rapportian.com/rss/allArticle.xml"], ["의협신문", "https://www.doctorsnews.co.kr/rss/allArticle.xml"], ["청년의사", "https://www.docdocdoc.co.kr/rss/allArticle.xml"], ["팜뉴스", "https://www.pharmnews.com/rss/allArticle.xml"], ["히트뉴스", "https://www.hitnews.co.kr/rss/allArticle.xml"], ["그린포스트코리아", "https://www.greenpostkorea.co.kr/rss/allArticle.xml"], ["대한전문건설신문", "https://www.koscaj.com/rss/allArticle.xml"], ["이투뉴스", "https://www.e2news.com/rss/allArticle.xml"], ["투데이에너지", "https://www.todayenergy.kr/rss/allArticle.xml"], ["하우징헤럴드", "https://www.housingherald.co.kr/rss/allArticle.xml"], ["모터그래프", "https://www.motorgraph.com/rss/allArticle.xml"], ["오토헤럴드", "https://www.autoherald.co.kr/rss/allArticle.xml"], ["매일노동뉴스", "https://www.labortoday.co.kr/rss/allArticle.xml"], ["법률신문", "https://cdn.lawtimes.co.kr/rss/gn_rss_allArticle.xml"], ["베리타스알파", "https://www.veritas-a.com/rss/allArticle.xml"], ["한국교육신문", "https://www.hangyo.com/data/rss/news.xml"], ["농수축산신문", "https://www.aflnews.co.kr/rss/allArticle.xml"], ["한국농정신문", "https://www.ikpnews.net/rss/allArticle.xml"], ["OSEN", "https://rss.mt.co.kr/osen_news.xml"], ["스포츠조선", "https://www.sportschosun.com/rss/index_all.htm"], ["일간스포츠", "https://isplus.com/rss"], ["텐아시아", "https://www.tenasia.co.kr/rss/music/"], ["강원도민일보", "https://www.kado.net/rss/allArticle.xml"], ["경남도민일보", "https://www.idomin.com/rss/allArticle.xml"], ["대전일보", "https://www.daejonilbo.com/rss/allArticle.xml"], ["인천일보", "https://www.incheonilbo.com/rss/allArticle.xml"], ["전남일보", "https://cdn.jnilbo.com/rss/gn_rss_allArticle.xml"], ["전북일보", "https://www.jjan.kr/news/rssAll"], ["제주일보", "https://www.jejunews.com/rss/allArticle.xml"], ["충청투데이", "https://www.cctoday.co.kr/rss/allArticle.xml"], ["한라일보", "https://www.ihalla.com/rss.php?section=73"], ["코리아헤럴드", "https://www.koreaherald.com/rss/newsAll"], ["코리아타임스", "https://feed.koreatimes.co.kr/k/allnews.xml"]]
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
        total=0
        invalid=0
        for node in root.iter():
            if local(node.tag) not in ("item","entry"): continue
            total += 1
            title=value(node, {"title"})
            link=value(node, {"link"})
            for child in node:
                if local(child.tag)=="link" and child.get("rel","alternate")=="alternate" and child.get("href"):
                    link=child.get("href");break
            if not title or not link: continue
            link=urljoin(url,link)
            if urlsplit(link).scheme not in ("http","https"): continue
            try: d=parse_date(value(node,{"pubdate","published","date","issued"}))
            except (ValueError,TypeError,OverflowError):
                invalid += 1
                continue
            if d.astimezone(KST).year!=2026 or d>datetime.now(timezone.utc): continue
            articles.append(dict(title=title,url=link,domain=name,date=d.astimezone(timezone.utc).isoformat()))
        return dict(name=name,success=True,count=len(articles),items=total,invalid_dates=invalid),articles
    except Exception as e:
        return dict(name=name,success=False,count=0,error=str(e)),[]
def main():
    old=json.loads(PATH.read_text(encoding="utf-8")) if PATH.exists() else {"articles":[]}
    archive={a["url"]:a for a in old["articles"]}
    with ThreadPoolExecutor(max_workers=8) as pool:
        results=list(pool.map(collect,FEEDS))
    before = len(archive)
    for status, articles in results:
        status["new"] = sum(a["url"] not in archive for a in {a["url"]:a for a in articles}.values())
        for a in articles: archive[a["url"]]=a
        print(status, flush=True)
    data=dict(version="11.0", target_count=len(FEEDS), new_count=len(archive)-before, connected=sum(x[0]["success"] for x in results), source_counts=dict(Counter(a["domain"] for a in archive.values())), updated=datetime.now(timezone.utc).isoformat(), articles=sorted(archive.values(),key=lambda a:a["date"],reverse=True),results=[x[0] for x in results])
    print(f"Targets: {len(FEEDS)} | Connected: {data['connected']} | New: {data['new_count']} | Archive: {len(archive)}", flush=True)
    tmp=PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False),encoding="utf-8")
    tmp.replace(PATH)
if __name__=="__main__": main()
