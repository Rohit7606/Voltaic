"""Build Voltaic fixtures from cached OSRM JSON and Terrarium tiles. See regional.md."""
import json
import math
from functools import lru_cache
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

cache = Path(sys.argv[1])
root = Path(__file__).resolve().parent.parent
source = root / 'web/src/data'


def xy(lng, lat, z):
    n = 2**z
    return ((lng+180)/360*n, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)


@lru_cache(maxsize=80)
def tile(z, x, y):
    file = cache / f'tile-{z}-{x}-{y}.png'
    rgb = np.array(Image.open(file).convert("RGB"), dtype=np.float32)
    return rgb[:,:,0]*256 + rgb[:,:,1] + rgb[:,:,2]/256 - 32768


def height(p, z):
    x, y = xy(*p,z)
    return round(float(tile(z,int(x),int(y))[int(256*y)%256,int(256*x)%256]), 1)


def simplify(points, tolerance=10):
    # Douglas-Peucker, local metre scale in southern India.
    if len(points) <= 2:
        return points
    arr = (np.asarray(points) - points[0]) * [108500,111195]
    end = arr[-1]
    fraction = np.clip((arr@end)/max(end@end,1e-10),0,1)
    gaps = np.linalg.norm(arr-fraction[:,None]*end,axis=1)
    cut = int(gaps.argmax())
    if gaps[cut] <= tolerance:
        return [points[0],points[-1]]
    return simplify(points[:cut+1],tolerance)[:-1]+simplify(points[cut:],tolerance)


def length(a,b):
    x1,y1,x2,y2=map(math.radians,[*a,*b])
    h=math.sin((y2-y1)/2)**2+math.cos(y1)*math.cos(y2)*math.sin((x2-x1)/2)**2
    return 12742000*math.asin(math.sqrt(h))


def sample(coords, distance):
    lengths=np.cumsum([0]+[length(a,b) for a,b in zip(coords,coords[1:])])
    offsets=np.arange(5000,distance,5000)*lengths[-1]/distance
    u,v=np.array(coords).T
    return list(zip(np.interp(offsets,lengths,u),np.interp(offsets,lengths,v)))+[coords[-1]]


def process(key,groups):
    data=json.loads((cache/(key+'.json')).read_bytes())
    assert data['code']=='Ok'
    r=data['routes'][0]
    assert sum(groups)==len(r['legs'])
    out={'seconds':r['duration'],'legs':[]}
    z=12 if key in ['up','down'] else 11
    start=0
    for n in groups:
        parts=r['legs'][start:start+n]
        start+=n
        dist=round(sum(l['distance'] for l in parts),1)
        coords=simplify([c for l in parts for step in l['steps'] for c in step['geometry']['coordinates']])
        out['legs'].append({'distance':dist,'coords':coords})
        if 'elevations' not in out:
            out['elevations']=[height(coords[0],z)]
        out['elevations'].extend(height(p,z) for p in sample(coords,dist))
    print(key, r['distance'],len(out['elevations']),out['elevations'][0],out['elevations'][-1])
    return out


def build_routes():
    groups={'trichy':[1],'trichy0':[1,1],'trichy1':[1,1],'trichy01':[1,1,1],
            'up':[1],'down':[1],'vellore':[1],'vellore3':[1,1],
            'via':[3],'via2':[2,2],'via3':[1,2],'via32':[1,1,2]}
    data={key:process(key,counts) for key,counts in groups.items()}
    (source/'regional.json').write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf8')


def relief():
    # Local equirectangular grid, x = (longitude - 74) * 320, y = (15 - latitude) * 326.
    width,height=2560,2608
    x=np.arange(width)/320+74
    y=15-np.arange(height)/326
    level=8
    a,b=xy(x[0],y[0],level)
    c,d=xy(x[-1],y[-1],level)
    grid=np.block([[tile(level,i,j) for i in range(int(a),int(c)+1)] for j in range(int(b),int(d)+1)])
    u=np.array([int(xy(lon,0,level)[0]*256) for lon in x])-int(a)*256
    v=np.array([int(xy(0,lat,level)[1]*256) for lat in y])-int(b)*256
    elev=grid[np.ix_(v,u)]
    gy,gx=np.gradient(elev)
    shade=np.clip(29 + np.arctan((gy+gx)/70)*15 + np.minimum(elev/220,10),16,61)
    land=Image.fromarray(shade.astype('uint8')).filter(ImageFilter.GaussianBlur(.75))
    earth=Image.new('L',(width,height),9)
    mask=Image.new('L',earth.size)
    lines=[]
    for item in json.loads((cache/'states.geojson').read_bytes())['features']:
        if item['properties']['adm0_a3'] not in ['IND','LKA']:continue
        geo=item['geometry']
        for poly in geo['coordinates'] if geo['type']=='MultiPolygon' else [geo['coordinates']]:
            points=[(round((lon-74)*320),round((15-lat)*326)) for lon,lat in poly[0]]
            if min(y for x,y in points)>height or max(y for x,y in points)<0:continue
            ImageDraw.Draw(mask).polygon(points,fill=255)
            lines.append(points)
    earth.paste(land,(0,0),mask)
    for p in lines:ImageDraw.Draw(earth).line(p,fill=86,width=2)
    earth.convert('RGB').save(root/'web/public/south-india.webp',quality=92)


if __name__=='__main__':
    if 'map' in sys.argv:relief()
    if 'routes' in sys.argv:build_routes()
