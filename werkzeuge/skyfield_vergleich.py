# Rechnet tests/skyfield.json: unabhängige Vergleichswerte mit Skyfield und JPL DE421.
# Nötig: pip install skyfield skyfield-data; Aufruf: python3 werkzeuge/skyfield_vergleich.py > tests/skyfield.json
import json,sys,warnings;warnings.filterwarnings("ignore")
from skyfield_data import get_skyfield_data_path
from skyfield.api import Loader,wgs84
from skyfield import almanac
load=Loader(get_skyfield_data_path(),verbose=False);eph=load('de421.bsp');ts=load.timescale(builtin=True)
orte={'Hannover':(52.37,9.72),'Tromsoe':(69.65,18.96),'Sydney':(-33.87,151.21),'Quito':(-0.21,-78.5),'Reykjavik':(64.15,-21.95),'Anchorage':(61.22,-149.9)}
tage=[(2026,12,25),(2026,6,21),(2026,3,20),(1950,9,10),(2040,4,5)]
B={'sonne':'sun','mond':'moon','merkur':'mercury','venus':'venus','mars':'mars','jupiter':'JUPITER BARYCENTER','saturn':'SATURN BARYCENTER'}
out=[]
for on,(la,lo) in orte.items():
  ort=wgs84.latlon(la,lo);obs=eph['earth']+ort
  for d in tage:
    t0=ts.ut1_jd(ts.ut1(*d).ut1 - lo/360);t1=ts.ut1_jd(t0.ut1+1)
    e={'ort':on,'breite':la,'laenge':lo,'von':t0.ut1,'koerper':{}}
    for k,n in B.items():
      b=eph[n];hz={'sonne':-0.8333}.get(k,None)
      a,ya=almanac.find_risings(obs,b,t0,t1);s,ys=almanac.find_settings(obs,b,t0,t1);tr=almanac.find_transits(obs,b,t0,t1)
      ap=[obs.at(x).observe(b).apparent().altaz() for x in tr]
      e['koerper'][k]={'auf':[round(float(x),6) for x,y in zip(a.ut1,ya) if y],'unter':[round(float(x),6) for x,y in zip(s.ut1,ys) if y],'oben':[round(float(x),6) for x in tr.ut1],'hoehe':[round(p[0].degrees,3) for p in ap],'richtung':[round(p[1].degrees,2) for p in ap]}
    f=almanac.dark_twilight_day(eph,ort);tt,yy=almanac.find_discrete(t0,t1,f)
    e['stufen']=[int(f(t0))]+[[round(float(x),6),int(y)] for x,y in zip(tt.ut1,yy)]
    out.append(e)
tt,yy=almanac.find_discrete(ts.ut1(2026,12,25),ts.ut1(2027,1,30),almanac.moon_phases(eph))
json.dump({'orte':out,'phasen':[[round(float(x),5),int(y)] for x,y in zip(tt.ut1,yy)]},sys.stdout,separators=(',',':'))
print()
