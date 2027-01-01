import glob,pickle
import xml.etree.ElementTree as ET
N={};W={};R={}
for f in glob.glob('osm_*.xml'):
    for e in ET.parse(f).getroot():
        t={x.get('k'):x.get('v') for x in e.findall('tag')}
        if e.tag=='node': N[e.get('id')]=(float(e.get('lon')),float(e.get('lat')),t)
        elif e.tag=='way': W[e.get('id')]=([x.get('ref') for x in e.findall('nd')],t)
        elif e.tag=='relation': R[e.get('id')]=([(x.get('type'),x.get('ref'),x.get('role')) for x in e.findall('member')],t)
pickle.dump((N,W,R),open('osm.pkl','wb'))
