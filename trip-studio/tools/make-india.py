"""Builds geo/india.json from GeoNames (CC BY 4.0).
Usage: make-india.py cities500.json admin1.json   (from the geonamescache and cities.json packages)"""
import json,re,sys,unicodedata as U,math,os
here=os.path.dirname(os.path.abspath(__file__));geo=os.path.join(here,'..','geo')
flat=lambda s:''.join(c for c in U.normalize('NFD',s) if not U.combining(c) or 0x900<=ord(c)<0x980)
km=lambda a,b,c,d:math.hypot((a-c)*111,(b-d)*111*math.cos(math.radians(a)))
st={x['code'].split('.')[1] if '.' in x['code'] else x['code']:flat(x['name']) for x in json.load(open(sys.argv[2])) if x.get('country','IN')=='IN' and (x['code'].startswith('IN.') or 'country' in x)}
world=json.load(open(os.path.join(geo,'world.json')));w=[p for p in world['place'] if world['country'][p[4]]=='India']
# holiday places too small for the population list; positions are approximate (about 2 km)
extra='''Palolem|15.010|74.023|Goa|
Agonda|15.045|73.988|Goa|
Arambol|15.687|73.704|Goa|Harmal
Morjim|15.629|73.737|Goa|
Vagator|15.599|73.744|Goa|
Baga|15.556|73.752|Goa|Baga Beach
Dudhsagar Falls|15.314|74.314|Goa|Dudhsagar
Kasol|32.010|77.315|Himachal Pradesh|
Tosh|32.013|77.452|Himachal Pradesh|
Malana|32.063|77.260|Himachal Pradesh|
Manikaran|32.028|77.347|Himachal Pradesh|
Jibhi|31.592|77.347|Himachal Pradesh|
Solang Valley|32.316|77.157|Himachal Pradesh|Solang
Rohtang Pass|32.372|77.248|Himachal Pradesh|Rohtang
McLeod Ganj|32.242|76.321|Himachal Pradesh|McLeodganj|Mcleodganj
Triund|32.259|76.353|Himachal Pradesh|
Bir|32.044|76.722|Himachal Pradesh|Bir Billing
Kaza|32.227|78.072|Himachal Pradesh|Spiti|Spiti Valley
Chitkul|31.351|78.437|Himachal Pradesh|
Kalpa|31.537|78.255|Himachal Pradesh|Kinnaur
Kufri|31.098|77.268|Himachal Pradesh|
Khajjiar|32.546|76.058|Himachal Pradesh|
Auli|30.529|79.566|Uttarakhand|
Chopta|30.486|79.203|Uttarakhand|
Tungnath|30.489|79.216|Uttarakhand|
Kedarnath|30.735|79.067|Uttarakhand|
Badrinath|30.744|79.493|Uttarakhand|
Gangotri|30.994|78.941|Uttarakhand|
Yamunotri|31.014|78.460|Uttarakhand|
Valley of Flowers|30.728|79.605|Uttarakhand|
Mukteshwar|29.472|79.648|Uttarakhand|
Kausani|29.843|79.603|Uttarakhand|
Dhanaulti|30.427|78.238|Uttarakhand|
Jim Corbett National Park|29.530|78.775|Uttarakhand|Corbett|Jim Corbett
Pangong Lake|33.755|78.650|Ladakh|Pangong Tso|Pangong
Nubra Valley|34.548|77.564|Ladakh|Hunder|Nubra|Diskit
Tso Moriri|32.900|78.310|Ladakh|
Khardung La|34.279|77.605|Ladakh|
Sonamarg|34.303|75.293|Jammu and Kashmir|Sonmarg
Gulmarg|34.048|74.380|Jammu and Kashmir|
Pelling|27.301|88.234|Sikkim|
Lachung|27.689|88.743|Sikkim|
Lachen|27.717|88.558|Sikkim|
Gurudongmar Lake|28.025|88.710|Sikkim|
Mawlynnong|25.202|91.916|Meghalaya|
Dawki|25.186|92.019|Meghalaya|
Kaziranga|26.577|93.171|Assam|Kaziranga National Park
Majuli|26.950|94.170|Assam|
Dzukou Valley|25.553|94.080|Nagaland|
Havelock Island|12.010|92.985|Andaman and Nicobar|Havelock|Swaraj Dweep
Neil Island|11.832|93.040|Andaman and Nicobar|Shaheed Dweep
Kumarakom|9.617|76.430|Kerala|
Thekkady|9.603|77.161|Kerala|Periyar
Wayanad|11.605|76.083|Kerala|
Vagamon|9.686|76.905|Kerala|
Marari Beach|9.601|76.298|Kerala|Mararikulam
Athirappilly Falls|10.285|76.570|Kerala|Athirappilly
Coorg|12.421|75.740|Karnataka|Kodagu
Hampi|15.335|76.462|Karnataka|
Murudeshwar|14.094|74.485|Karnataka|
Jog Falls|14.229|74.812|Karnataka|
Dandeli|15.249|74.617|Karnataka|
Nandi Hills|13.370|77.684|Karnataka|
Araku Valley|18.327|82.876|Andhra Pradesh|Araku
Dhanushkodi|9.178|79.417|Tamil Nadu|
Auroville|12.007|79.811|Tamil Nadu|
Mahabalipuram|12.617|80.193|Tamil Nadu|Mamallapuram
Chilika Lake|19.720|85.320|Odisha|Chilika
Ajanta Caves|20.552|75.700|Maharashtra|Ajanta
Ellora Caves|20.026|75.179|Maharashtra|Ellora
Tarkarli|16.036|73.466|Maharashtra|
Ganpatipule|17.145|73.266|Maharashtra|
Bhandardara|19.527|73.754|Maharashtra|
Lavasa|18.409|73.507|Maharashtra|
Kolad|18.411|73.320|Maharashtra|
Rann of Kutch|23.835|69.505|Gujarat|Dhordo|White Rann
Gir National Park|21.135|70.797|Gujarat|Gir|Sasan Gir
Statue of Unity|21.838|73.719|Gujarat|Kevadia
Ranthambore|26.017|76.502|Rajasthan|Ranthambhore
Sam Sand Dunes|26.833|70.505|Rajasthan|Sam
Kanha National Park|22.334|80.611|Madhya Pradesh|Kanha
Bandhavgarh|23.722|81.024|Madhya Pradesh|
Bhedaghat|23.130|79.801|Madhya Pradesh|
Sundarbans|21.950|88.900|West Bengal|
Mirik|26.887|88.187|West Bengal|'''
S=[];si=lambda n:S.index(n) if n in S else (S.append(n),len(S)-1)[1]
out=[]
for v in json.load(open(sys.argv[1])).values():
    if v['countrycode']!='IN':continue
    n=flat(v['name']);la,lo=v['latitude'],v['longitude']
    ok=[a for a in v['alternatenames'] if a and re.fullmatch(r"[A-Za-z\u00c0-\u024f\u1e00-\u1eff .'-]{3,40}|[\u0900-\u097f ]{2,40}",a)]
    A=[]
    for a in map(flat,ok):
        if not re.fullmatch(r'[A-Z]{3}',a) and a.lower() not in [x.lower() for x in A+[n]]:A.append(a)
    m=[p for p in w if km(la,lo,p[2],p[1])<12 and flat(p[0]).lower() in [x.lower() for x in A]]   # the everyday name, as on the map
    if m:A=[x for x in A if x.lower()!=flat(m[0][0]).lower()]+[n];n=flat(m[0][0])
    out.append([n,round(la,3),round(lo,3),round(v['population']/1000,1),si(st.get(v['admin1code'],'')),'|'.join(A)])
for o in out:   # the names people use today
    b={'Madgaon':'Margao','Darjiling':'Darjeeling','Lonavla':'Lonavala','Abu':'Mount Abu','Gurgaon':'Gurugram','Allahabad':'Prayagraj','Tawang Town':'Tawang','Dharamsala':'Dharamshala'}.get(o[0])
    if b and b.lower() in o[5].lower().split('|'):o[5]='|'.join([x for x in o[5].split('|') if x.lower()!=b.lower()]+[o[0]]);o[0]=b
for l in extra.split('\n'):
    n,la,lo,s,*a=l.split('|');la,lo=float(la),float(lo);a=[x for x in a if x];dup=[o for o in out if o[0].lower()==n.lower() and km(la,lo,o[1],o[2])<30]
    if dup:dup[0][3]=max(dup[0][3],5);dup[0][5]='|'.join(filter(None,[dup[0][5],*a]));continue
    i=next((k for k,x in enumerate(S) if x.lower().startswith(s.lower()[:9])),None)
    if i is None:print('state?',s);i=si(s)
    out.append([n,la,lo,5,i,'|'.join(a)])
for o in out:   # the hill town, not the Chennai suburb
    if o[0]=='Manali' and o[1]>30:o[3]=max(o[3],60)
out.sort(key=lambda o:-o[3])
json.dump({'credit':'GeoNames, geonames.org, CC BY 4.0, changed','state':S,'town':out},open(os.path.join(geo,'india.json'),'w'),ensure_ascii=False,separators=(',',':'))
print(len(out),S)
