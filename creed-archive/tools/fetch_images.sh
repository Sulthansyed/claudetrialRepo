#!/bin/sh
# One-shot, low-volume fetch of the public-domain scans from Wikimedia Commons (metadata in research/meta_all.json).
cd "$(dirname "$0")/.." || exit 1
UA="CreedFilmResearch/1.0 (https://example.org; low-volume archive research)"
mkdir -p img research
T='File:Allan Ramsay - King George III in coronation robes - Google Art Project.jpg|File:George III in Coronation Robes.jpg|File:Queen Victoria by Bassano.jpg|File:Queen Victoria 1887.jpg|File:Empress Eugénie.jpg|File:Eugénie de Montijo.jpg|File:Franz Xaver Winterhalter - Empress Eugénie - Google Art Project.jpg|File:Winterhalter - Kaiserin Eugénie 1854.jpg|File:Eugénie de Montijo, Empress of the French.jpg|File:Empress Eugénie by Disdéri.jpg|File:Henry James Creed.jpg|File:Henry Creed & Co. invoice 1902.jpg'
curl -s -A "$UA" --max-time 60 -G "https://commons.wikimedia.org/w/api.php" --data-urlencode action=query --data-urlencode format=json --data-urlencode prop=imageinfo --data-urlencode "iiprop=url|size|extmetadata" --data-urlencode iiurlwidth=1400 --data-urlencode "titles=$T" -o research/meta_all.json -w "api %{http_code}\n"
python3 - <<'PY' > research/urls.txt
import json
d=json.load(open('research/meta_all.json'))
for p in d['query']['pages'].values():
    if 'imageinfo' in p:
        ii=p['imageinfo'][0]
        u = ii['url'] if ii['width']<=1400 else ii.get('thumburl', ii['url'])
        print(p['title'].replace(' ','_').replace('File:','') + '\t' + u)
PY
cat research/urls.txt
while IFS="$(printf '\t')" read -r name url; do
  sleep 4
  curl -s -A "$UA" --max-time 90 -o "img/$name" -w "$name %{http_code}\n" "$url"
done < research/urls.txt
file img/*
