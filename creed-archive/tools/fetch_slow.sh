#!/bin/sh
# Fetch the remaining scans one at a time, backing off when Wikimedia rate-limits.
cd "$(dirname "$0")/../img" || exit 1
UA="CreedFilmResearch/1.0 (https://example.org; low-volume archive research)"
get() { # out url
  n=0
  while [ $n -lt 8 ]; do
    code=$(curl -s -A "$UA" --max-time 120 -o "$1.part" -w "%{http_code}" "$2")
    if [ "$code" = 200 ] && file "$1.part" | grep -q JPEG; then mv "$1.part" "$1"; echo "$1 ok"; sleep 90; return 0; fi
    rm -f "$1.part"; n=$((n+1)); echo "$1 $code, waiting"; sleep 300
  done
  echo "$1 FAILED"
}
get invoice.jpg "https://upload.wikimedia.org/wikipedia/commons/0/0e/Henry_Creed_%26_Co._invoice_1902.jpg"
get henry.jpg "https://upload.wikimedia.org/wikipedia/commons/d/d9/Henry_James_Creed.jpg"
get george.jpg "https://upload.wikimedia.org/wikipedia/commons/b/b1/George_III_in_Coronation_Robes.jpg"
get eugenie.jpg "https://upload.wikimedia.org/wikipedia/commons/b/b7/Franz_Xaver_Winterhalter_-_Empress_Eug%C3%A9nie_-_Google_Art_Project.jpg"
ls -la
