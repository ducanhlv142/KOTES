"""Sinh fixture đối chiếu từ thư viện thiên văn `ephem` (pip install ephem).
Ra: src/core/lunar/fixtures/astro-1900-2100.json
  - newMoons: ngày dương (giờ VN, UTC+7) của mọi điểm Sóc 1899–2101
  - solarTerms: ngày dương (giờ VN) vào mỗi tiết khí (kinh độ bội 15°) 1900–2100
"""
import ephem, json, math, datetime as dt
VN = dt.timedelta(hours=7)

def vn_date(e, with_minute=False):
    d = ephem.Date(e).datetime() + VN
    r = [d.year, d.month, d.day]
    return r + [d.hour * 60 + d.minute] if with_minute else r

moons = []
d = ephem.Date('1899/12/1')
while d < ephem.Date('2101/2/1'):
    d = ephem.next_new_moon(d)
    moons.append(vn_date(d, True))

def sun_lon(t):
    s = ephem.Sun(); s.compute(ephem.Date(t), epoch=ephem.Date(t))  # ngày hiện tại (apparent)
    return math.degrees(ephem.Ecliptic(s).lon) % 360

terms = []
# Quét theo ngày, tìm lúc kinh độ Mặt Trời vượt bội số 15°, rồi chia đôi.
t = ephem.Date('1899/12/25')
end = ephem.Date('2101/1/5')
prev = int(sun_lon(t) // 15)
while t < end:
    nxt = t + 1
    cur = int(sun_lon(nxt) // 15)
    if cur != prev:
        lo, hi = t, nxt
        for _ in range(50):
            mid = (lo + hi) / 2
            if int(sun_lon(mid) // 15) == prev: lo = mid
            else: hi = mid
        terms.append([cur, *vn_date(hi, True)])
        prev = cur
    t = nxt

import os
os.makedirs('src/core/lunar/fixtures', exist_ok=True)
json.dump({'newMoons': moons, 'solarTerms': terms}, open('src/core/lunar/fixtures/astro-1900-2100.json', 'w'), separators=(',', ':'))
print(len(moons), len(terms))
