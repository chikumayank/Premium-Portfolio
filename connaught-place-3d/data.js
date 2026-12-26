// Everything about the real place lives here: geometry in metres, bearings in degrees clockwise from north.
export const R = {
  lawn: 104, parkEdge: 111, inRoad: 149, inCol: 163, inWall: 168, inBack: 183, inRear: 222,
  outRear: 248, outBack: 278, outWall: 293, outCol: 298, outKerb: 306, outRoad: 340, farWall: 356, edge: 346, world: 600
};
// Bearings measured from OpenStreetMap. inner: cuts through the blocks. out: runs on beyond the Outer Circle.
export const roads = [
  { n: 'State Entry Road', hi: 'स्टेट एंट्री रोड', b: 3, inner: 1, out: 1 }, { n: 'Vivekanand Marg', hi: 'विवेकानंद मार्ग', b: 33, inner: 1, out: 1 },
  { n: 'Radial Road 6', hi: 'रेडियल रोड 6', b: 61, inner: 1 }, { n: 'Barakhamba Road', hi: 'बाराखंभा रोड', b: 123, inner: 1, out: 1 },
  { n: 'Kasturba Gandhi Marg', hi: 'कस्तूरबा गांधी मार्ग', b: 153.5, out: 1 }, { n: 'Janpath', hi: 'जनपथ', b: 184, inner: 1, out: 1 },
  { n: 'Sansad Marg', hi: 'संसद मार्ग', b: 212.5, out: 1 }, { n: 'Baba Kharak Singh Marg', hi: 'बाबा खड़क सिंह मार्ग', b: 242.5, inner: 1, out: 1 },
  { n: 'Shaheed Bhagat Singh Marg', hi: 'शहीद भगत सिंह मार्ग', b: 274, out: 1 }, { n: 'Panchkuian Road', hi: 'पंचकुइयाँ रोड', b: 302.5, inner: 1, out: 1 },
  { n: 'Chelmsford Road', hi: 'चेम्सफ़ोर्ड रोड', b: 334.5, out: 1 }
];
export const blocks = [ // label, ring, from, to
  ['A', 'in', 242.5, 302.5], ['B', 'in', 302.5, 363], ['C', 'in', 3, 33], ['D', 'in', 33, 61], ['E', 'in', 61, 123], ['F', 'in', 123, 184],
  ['G', 'out', 242.5, 302.5], ['H', 'out', 302.5, 363], ['K', 'out', 3, 33], ['L', 'out', 33, 61], ['M', 'out', 61, 123], ['N', 'out', 123, 184],
  ['Regal', 'far', 213, 241], ['P', 'far', 244.5, 272]
];
// ring, bearing, name, kind, sign background, sign ink, sign font, note, address.
// Names and bearings from OpenStreetMap (c) OpenStreetMap contributors, ODbL. Notes are ours.
const S = `
in|7|Jain Book Agency|books|#1e4d8c|#ffffff|Mukta|कानून, टैक्स और exam की किताबें|C-9
in|12.5|Manyawar|khadi|#7a1a24|#f3d9a0|Playfair Display
in|14|Third Wave Coffee|cafe|#1d1d1d|#f2ece0|Archivo Black
in|18|Dr. Zombie|resto|#20301f|#b9e36a|Rye||35 Inner Circle
in|21|Openhouse Cafe|bar|#f1e5cb|#7a2f16|Lobster||37 Inner Circle
in|24|Van Heusen|cloth|#10151f|#ffffff|Playfair Display
in|27|Johnson Watch Co.|watch|#0f2740|#f0dfb0|Playfair Display|घड़ियों का पुराना showroom
in|37|Khan Chacha|fast|#8a1f1a|#ffe6a6|Mukta|कबाब और रूमाली रोल
in|39|Odeon|cinema|#7d1021|#ffe6a6|Limelight|पुराना सिनेमा, अब multiplex|D Block
in|41|Bata|shoes|#ffffff|#c8102e|Lobster|जूते-चप्पल
in|47|Snow White|closed|#dfeefa|#16386b|Playfair Display|1945 से; 2026 में बंद हुआ|D-8
in|52|Warehouse Café|bar|#2a2a2a|#f39a2b|Rye|Café bar, live music|D Block
in|55|The Embassy|resto|#4a1320|#f5d98e|Playfair Display|दशकों पुराना restaurant|D Block
in|66|The Body Shop|beauty|#1f4a35|#ffffff|Mukta
in|69|Titan World|watch|#f6f6f6|#3a2b22|Playfair Display
in|73|Kovil|south|#6d1230|#ffd9a0|Playfair Display
in|77|Adidas|sport|#ffffff|#111111|Archivo Black
in|79.5|Tanishq|jewel|#5a1a24|#f0cf7a|Playfair Display
in|85|Vijay Sales|tech|#d8232a|#ffffff|Anton
in|88|My Bar Square|bar|#1d1d2b|#ff9d5c|Limelight||34 Inner Circle
in|91|Jainsons|cloth|#f4ead8|#3a1a4a|Playfair Display||E-9
in|97.5|Raymond|cloth|#8c1d24|#ffffff|Playfair Display
in|101|Skechers|shoes|#17479c|#ffffff|Archivo Black
in|107|United Coffee House|resto|#f1e5cb|#5c1f14|Playfair Display|1942 से; झूमर, ऊँची छत और cona coffee|E-15
in|110|Levi's|cloth|#a3122a|#ffffff|Anton
in|113|Louis Philippe|cloth|#1b1b1f|#d8c08a|Playfair Display
in|116|QBA|bar|#3a1a0f|#ffbf69|Archivo Black|Restaurant और lounge
in|119|Berco's|resto|#8c1f1f|#ffffff|Lobster|Chinese और Thai
in|128|Kiddoz|toys|#f2c230|#1f5a8a|Lilita One
in|133.5|Kalpana|khadi|#6d1230|#ffd9a0|Lobster|साड़ियाँ|F-5
in|136|The Host|resto|#20303f|#f0e2bd|Playfair Display|पुराना family restaurant|F-8
in|139|ASICS|sport|#14407a|#ffffff|Archivo Black
in|142|Pandit Brothers|khadi|#f6efe2|#3a2417|Playfair Display|घर के कपड़े और furnishing
in|145|Pepe Jeans|cloth|#1a2238|#ffffff|Archivo Black
in|148|Cantabil|cloth|#ffffff|#a3122a|Archivo Black
in|150.5|Chaayos|cafe|#f7f3e8|#3f6b2a|Kalam|चाय, अपनी पसंद की
in|153|BIBA|khadi|#ffffff|#a3122a|Playfair Display
in|156|Puma|sport|#111111|#ffffff|Archivo Black
in|160|Woodland|shoes|#3f4a2a|#f1e4c3|Rye
in|164|Ivory Palace|jewel|#fbf5e6|#6b2a1a|Playfair Display
in|171.5|Nykaa Luxe|beauty|#d6266e|#ffffff|Playfair Display
in|175|Krishna Sons|jewel|#17365c|#f0d48a|Playfair Display
in|247|Starbucks|cafe|#123f33|#f4f1e6|Mukta|कॉफ़ी हाउस
in|250|Uniqlo|cloth|#c4161c|#ffffff|Archivo Black|Fashion
in|253|Fabindia|khadi|#f4ead8|#8a2c1a|Mukta|हथकरघा कपड़े और घर का सामान
in|267|Van Heusen|cloth|#10151f|#ffffff|Playfair Display
in|270|Shasha|khadi|#f0dcae|#1f5a5a|Kalam
in|273.5|Dhoomimal Gallery|art|#ffffff|#222222|Playfair Display|1936 से; भारत की पुरानी art galleries में से एक
in|277|Hidesign|shoes|#4a2a18|#f1e4c3|Playfair Display|चमड़े के बैग
in|280|KFC|fast|#a3122a|#ffffff|Lilita One|Fried chicken
in|283|Rodeo|bar|#7a2f16|#ffd98a|Rye|Wild West अंदाज़ का पुराना restaurant|A-12
in|286.5|Louis Philippe|cloth|#1b1b1f|#d8c08a|Playfair Display
in|289.5|Wenger's|bakery|#f3ead6|#7a1420|Playfair Display|1926 से चली आ रही बेकरी; पेस्ट्री, पैटीज़, शामी कबाब रोल|A-16
in|293|Museum of Illusions|art|#1a1430|#f2c14e|Limelight
in|296|Keventers|shake|#f7f1e1|#1d3f72|Lobster|काँच की बोतल वाला मिल्कशेक|A-17
in|314.5|Crocs|shoes|#4a9a3f|#ffffff|Lilita One
in|317.5|Café Coffee Day|cafe|#5b1a3a|#ffffff|Mukta
in|321|Wildcraft|sport|#d9582b|#ffffff|Archivo Black||B-16
in|324|Shaw Sons|khadi|#28324a|#f3d9a0|Playfair Display|Handicraft
in|327|H&M|cloth|#ffffff|#c4161c|Kalam|Fashion
in|330|Nike|sport|#111111|#ffffff|Anton|Sports store
in|333.5|Mohanlal Sons|cloth|#5a1a4a|#f3e9d2|Playfair Display
in|337|Dhaba|resto|#d99a2b|#5a1a12|Rye
in|340|The Colonnade|resto|#f6efe2|#26456e|Playfair Display||B-23
in|343|Zen|resto|#2b1713|#f2c14e|Rye|Chinese और Asian खाना|B-25
in|346.5|Sports Station|sport|#c0392b|#ffffff|Anton
in|354|Monte Carlo|cloth|#7b1f27|#ffffff|Playfair Display
in|358|Aurelia|khadi|#fbf5e6|#a5361f|Playfair Display
out|8|Hira Sweets|sweets|#b5161d|#ffe6a6|Mukta
out|13|Sagar Ratna|south|#1f5a34|#ffffff|Mukta|डोसा, इडली
out|16|Lazeez Affaire|resto|#4a1320|#f0cf7a|Playfair Display
out|21|Moti Mahal|resto|#8a1c22|#ffe9b0|Playfair Display
out|26|Bistro 57|cafe|#26456e|#ffffff|Archivo Black
out|39|Kuremal's Kulfi|sweets|#fff3d6|#a5361f|Lobster|कुल्फ़ी
out|42.5|Kake Da Hotel|resto|#f4d35e|#7a1010|Mukta|Butter chicken का मशहूर ठिकाना
out|46|Baskin-Robbins|shake|#f7c8d8|#1f3f77|Lilita One|Ice cream
out|49|Minar|resto|#7a2f16|#ffffff|Playfair Display
out|51.5|Sandoz|resto|#f6ead2|#26456e|Lobster
out|54|Wagh Bakri Tea Lounge|cafe|#c5441e|#fff1cf|Mukta
out|56.5|Haldiram's|sweets|#b5161d|#ffffff|Lobster|मिठाई, चाट, राज कचौरी|L Block
out|74|Kalsang|resto|#2a4a6b|#f2c14e|Kalam|Tibetan और Asian खाना
out|77|Ministry of Beer|bar|#20160f|#f0a830|Rye|Microbrewery
out|80|Domino's|fast|#0f4c81|#ffffff|Archivo Black|Pizza
out|82.5|The Big Chill Café|cafe|#f4ead8|#a3122a|Lobster|Pasta, cake और पुरानी film के posters|M-38
out|85|The G.T. Road|resto|#3a2a18|#f0b43c|Rye
out|88|38 Barracks|bar|#3f4a2a|#f1e4c3|Rye
out|101|Chido|resto|#2f7d5a|#ffffff|Kalam
out|108|TGI Fridays|bar|#ffffff|#b5161d|Archivo Black
out|113|Mocha|cafe|#4b3a25|#f1e4c3|Lobster
out|117|Chili's|resto|#a3122a|#ffffff|Lobster
out|127|Samsung|tech|#10308a|#ffffff|Archivo Black
out|132|Oxford Bookstore|books|#8a1c22|#ffffff|Playfair Display|किताबें और Cha Bar|N-81
out|135|Blue Tokai Coffee|cafe|#dfeef2|#1f5a8a|Mukta
out|138|Canon|tech|#ffffff|#b5161d|Archivo Black
out|148|The Art House Cafe|cafe|#2d3a5a|#f2c14e|Kalam
out|155|Amrit Book Co.|books|#204a3a|#ffe9b0|Playfair Display|किताबों की पुरानी दुकान|N-21
out|158|DS Dosa Factory|south|#d9902f|#3a1a0f|Mukta||N-19
out|160.5|The Junkyard Cafe|bar|#4b3a25|#a8e06a|Rye|कबाड़ से बनी सजावट
out|163|Barbeque Nation|resto|#1d1d1d|#f39a2b|Archivo Black||N-96
out|166|Starbucks|cafe|#123f33|#f4f1e6|Mukta||N-16
out|169|Taco Bell|fast|#4a1a7a|#ffffff|Archivo Black
out|172|Ardor 2.1|bar|#1a1430|#ff9d5c|Limelight|Rooftop lounge
out|174.5|McDonald's|fast|#a51618|#ffd23f|Mukta|Burger और fries
out|179|Café Sandoz|resto|#f6ead2|#26456e|Lobster
out|248|Lord of the Drinks|bar|#171210|#e9b949|Rye|Bar और restaurant
out|245|PVR Rivoli|closed|#17181c|#f2c14e|Limelight|पुराना Rivoli सिनेमा, अभी बंद|G Block
out|263|Cafe High5|cafe|#20303f|#f0b43c|Archivo Black||G-68
out|251|Hidesign|shoes|#4a2a18|#f1e4c3|Playfair Display|चमड़े के बैग
out|272|Army Equippers|cloth|#3f4a2a|#ffffff|Anton||G-20
out|281|People's Publishing House|books|#a3122a|#ffffff|Mukta
out|291|Rikhi Ram|art|#7a4a24|#ffe9b0|Playfair Display|सितार और वाद्य यंत्रों की मशहूर दुकान
out|296|Radisson Blu Marina|cafe|#1b2b4b|#ffffff|Playfair Display|1934 का Marina Hotel; यहाँ उसका lounge|G-59
out|306|Nizam's Kathi Kabab|fast|#b5161d|#fff1cf|Mukta|काठी रोल और कबाब|H-5
out|311|Flavours of China|resto|#a3122a|#f2c14e|Playfair Display
out|317|Dasaprakash|south|#f3e2c0|#7a1a24|Playfair Display|South Indian थाली
out|328|Véda|resto|#3a0b12|#d9a441|Playfair Display|लाल और सुनहरी सजावट, North Indian|H Block
out|347|Mother India|resto|#1f4a35|#f3d9a0|Lobster
out|353|The Bookworm|books|#5b3a24|#ffffff|Playfair Display
out|358.5|PVR Plaza|cinema|#101010|#f5c518|Limelight|पुराना Plaza सिनेमा, PVR ने नया किया|H Block
far|217|Kwality|resto|#5a1a12|#ffe2a3|Playfair Display|1940 के दशक से; छोले भटूरे|7, Regal Building
far|220|24Seven|cafe|#1f7a4a|#ffffff|Archivo Black
far|223|Daryaganj|resto|#26352d|#e7c98a|Playfair Display|Butter chicken और दाल मखनी
far|228|Regal|cinema|#f2e4c7|#8a1b1b|Limelight|1932 का Regal Building; सिनेमा 2017 में बंद हुआ, यहाँ यादों वाला रूप|Regal Building
far|232|The Belgian Waffle Co.|bakery|#f4c430|#4a2514|Kalam
far|236|Khadi India|khadi|#f7f1e2|#1f5a34|Mukta|खादी ग्रामोद्योग भवन|Regal Building
far|251|Madras Coffee House|south|#6b3a1a|#ffe9b0|Kalam|Filter coffee और डोसा
far|254|Nalli|khadi|#a3122a|#ffe08a|Playfair Display|सिल्क साड़ियाँ
far|259|Saravana Bhavan|south|#7c1a1a|#ffe08a|Mukta|डोसा, इडली, filter coffee|P Block
far|263|Naivedyam|south|#d9a441|#4a1320|Playfair Display|मंदिर जैसी सजावट, डोसा
far|267|Central News Agency|books|#1e4d8c|#ffffff|Mukta`;
export const shops = S.trim().split('\n').map(l => {
  const [ring, b, name, kind, bg, ink, font, note = '', addr = ''] = l.split('|');
  return { ring, b: +b, name, kind, bg, ink, font, note, addr };
});
export const fonts = [...new Set(shops.map(s => s.font))];
// What each kind of place serves or sells. Generic list, not the shop's printed menu.
export const kinds = {
  cafe: { hi: 'कैफ़े', items: ['Cappuccino', 'Cold coffee', 'मसाला चाय', 'Muffin', 'Paneer sandwich'] },
  bakery: { hi: 'बेकरी', items: ['Chocolate pastry', 'Chicken patty', 'शामी कबाब रोल', 'Lemon tart', 'Plum cake', 'Paneer patty'] },
  shake: { hi: 'मिल्कशेक', items: ['Vanilla shake', 'Butterscotch shake', 'Chocolate shake', 'Strawberry shake', 'केसर पिस्ता'] },
  resto: { hi: 'रेस्टोरेंट', items: ['Butter chicken', 'दाल मखनी', 'छोले भटूरे', 'Paneer tikka', 'Fish and chips', 'गुलाब जामुन'] },
  south: { hi: 'South Indian', items: ['मसाला डोसा', 'इडली साँभर', 'मेदु वड़ा', 'उत्तपम', 'Filter coffee'] },
  sweets: { hi: 'मिठाई और चाट', items: ['राज कचौरी', 'गोलगप्पे', 'आलू टिक्की', 'काजू कतली', 'रसमलाई', 'जलेबी'] },
  fast: { hi: 'Fast food', items: ['Aloo burger', 'Chicken burger', 'French fries', 'Pizza slice', 'Soft serve'] },
  bar: { hi: 'बार और लाउंज', items: ['Nachos', 'चिली पनीर', 'Virgin mojito', 'Tandoori platter', 'Fresh lime soda'] },
  cloth: { hi: 'कपड़े', items: ['Cotton shirt', 'Jeans', 'Jacket', 'T-shirt'] },
  sport: { hi: 'Sports', items: ['Running shoes', 'Track jacket', 'Cricket cap', 'Gym bag'] },
  shoes: { hi: 'जूते', items: ['चमड़े के जूते', 'Sandals', 'School shoes', 'कोल्हापुरी'] },
  khadi: { hi: 'हथकरघा', items: ['खादी कुर्ता', 'साड़ी', 'Block-print चादर', 'शॉल'] },
  watch: { hi: 'घड़ियाँ', items: ['Steel watch', 'Leather strap watch', 'Wall clock'] },
  jewel: { hi: 'ज़ेवर', items: ['झुमके', 'चाँदी की पायल', 'कंगन'] },
  books: { hi: 'किताबें', items: ['दिल्ली का इतिहास', 'हिंदी कहानियाँ', 'Exam guide', 'नक्शा: दिल्ली'] },
  art: { hi: 'आर्ट गैलरी', items: ['Art print', 'Exhibition catalogue', 'Postcard set'] },
  beauty: { hi: 'Cosmetics', items: ['Lipstick', 'साबुन', 'Perfume'] },
  tech: { hi: 'Electronics', items: ['Headphones', 'Phone', 'Camera'] },
  toys: { hi: 'खिलौने और gift', items: ['Teddy bear', 'Water bottle', 'Toy car'] },
  cinema: { hi: 'सिनेमा', items: ['Balcony ticket', 'Popcorn', 'समोसा', 'Cold drink'] }
};
export const food = ['cafe', 'bakery', 'shake', 'resto', 'south', 'sweets', 'fast', 'bar', 'cinema'];
export const gates = [ // Rajiv Chowk gates; order follows published gate listings
  [1, 318, 'B Block'], [2, 345, 'B Block, Plaza side'], [3, 48, 'D Block, Odeon'], [4, 92, 'E Block, Barakhamba Road'],
  [5, 160, 'F Block, Janpath'], [6, 199, 'Palika Bazaar'], [7, 248, 'A Block, Baba Kharak Singh Marg'], [8, 276, 'A Block']
];
export const carts = [ // street life added for the scene, not specific vendors
  ['मोमोज़', 155, 268, '#c23b22', ['Veg momos', 'Chicken momos']], ['चाट', 155, 288, '#d9902f', ['पापड़ी चाट', 'गोलगप्पे']],
  ['कुल्फ़ी', 107.5, 215, '#3c7a89', ['मलाई कुल्फ़ी', 'फ़ालूदा']], ['पान', 155, 352, '#2f6b3a', ['मीठा पान', 'सादा पान']],
  ['नारियल पानी', 107.5, 48, '#4c7a34', ['नारियल पानी']], ['भुट्टा', 107.5, 105, '#b5792b', ['नींबू-मसाला भुट्टा']],
  ['शिकंजी', 155, 104, '#c9b037', ['शिकंजी']], ['पुरानी किताबें', 303, 145, '#6b4a2f', ['पुराना novel', 'Magazine']],
  ['छोले कुलचे', 303, 45, '#a8412b', ['छोले कुलचे']], ['आइसक्रीम', 107.5, 330, '#c75b7a', ['Orange bar', 'Choco cone']]
];
/** the buildings between two streets hide what is behind them: tells for a camera which far things need no drawing */
export function screened(C) {
  const r = Math.hypot(C.x, C.z), b = (Math.atan2(C.x, -C.z) * 180 / Math.PI + 360) % 360, lane = r > 200 && r < 270;
  if (C.y > 9 || r > 380 || b > 180 && b < 246 || roads.some(q => q.inner && Math.abs((b - q.b + 540) % 360 - 180) < 7)) return () => false;
  return (x, z, d) => { if (d < 45) return false; const q = Math.hypot(x, z); return lane ? d > 215 || q < 170 || q > 290 : q > 214 && q < 256; };
}
export const landmarks = [ // name, viewpoint radius and bearing, note, target radius and bearing
  ['Central Park और तिरंगा', 57, 184, 'लगभग 63 मीटर (207 फ़ुट) ऊँचा flagpole, फव्वारे और खुला मंच', 0, 0],
  ['Middle Circle', 229, 98.6, 'पीछे वाली गली: ढाबे, photocopy, मरम्मत, shutter और तार', 223, 101],
  ['Palika Bazaar', 190, 205, 'ज़मीन के नीचे का बाज़ार। गेट पर E दबाकर अंदर जाएँ', 203, 205],
  ['Regal Building', 343, 228, '1932 का building, Sansad Marg और Baba Kharak Singh Marg के बीच', 356, 228],
  ['Jeevan Bharati (LIC)', 343, 197, 'Charles Correa का डिज़ाइन, 1986; लाल पत्थर और काँच, ऊपर विशाल frame', 395, 197],
  ['Statesman House', 343, 114, 'Barakhamba Road का गोल tower', 400, 114],
  ['Janpath Market', 352, 184, 'कपड़े, झुमके, चादर; मोल-भाव वाला बाज़ार', 400, 184],
  ['Hanuman Mandir', 418, 249, 'Baba Kharak Singh Marg का प्राचीन मंदिर', 442, 249],
  ['Jantar Mantar', 440, 212.5, 'महाराजा जय सिंह की 18वीं सदी की वेधशाला', 480, 218],
  ['Gurudwara Bangla Sahib', 505, 242.5, 'सुनहरा गुंबद; असल में यहाँ से और आगे है', 548, 247],
  ['Parikrama tower', 400, 153.5, 'KG Marg का घूमने वाला restaurant, 24वीं मंज़िल', 440, 148]
];
export const known = { // dishes these places are generally known for; still a sample, not their printed menu
  "Wenger's": ['Chicken patty', 'शामी कबाब रोल', 'Chocolate pastry', 'Lemon tart', 'Mushroom patty', 'Plum cake'],
  'Keventers': ['Butterscotch shake', 'Chocolate shake', 'Vanilla shake', 'Strawberry shake', 'केसर पिस्ता'],
  'United Coffee House': ['Cona coffee', 'Fish and chips', 'Butter chicken', 'Paneer tikka', 'दाल मखनी', 'Chocolate pastry'],
  'Khan Chacha': ['मटन सीख रोल', 'Chicken tikka रोल', 'पनीर रोल', 'Tandoori platter'],
  'Kake Da Hotel': ['Butter chicken', 'साग मीट', 'दाल मखनी', 'Chicken curry'],
  "Kuremal's Kulfi": ['आम कुल्फ़ी', 'मलाई कुल्फ़ी', 'अनार कुल्फ़ी', 'केसर पिस्ता कुल्फ़ी'],
  "Haldiram's": ['राज कचौरी', 'गोलगप्पे', 'छोले भटूरे', 'जलेबी', 'काजू कतली', 'आलू टिक्की'],
  'Kwality': ['छोले भटूरे', 'Butter chicken', 'दाल मखनी', 'Paneer tikka'],
  'Daryaganj': ['Butter chicken', 'दाल मखनी', 'Tandoori platter', 'गुलाब जामुन'],
  'Saravana Bhavan': ['मसाला डोसा', 'इडली साँभर', 'मेदु वड़ा', 'Filter coffee'],
  'Kalsang': ['Chicken momos', 'Veg momos', 'चिली पनीर', 'Lime soda'],
  'Wagh Bakri Tea Lounge': ['मसाला चाय', 'अदरक चाय', 'Paneer sandwich', 'समोसा'],
  'Chaayos': ['मसाला चाय', 'अदरक इलायची चाय', 'समोसा', 'Paneer sandwich'],
  "Domino's": ['Pizza slice', 'Paneer pizza', 'French fries', 'Cold drink'],
  'KFC': ['Chicken burger', 'French fries', 'Cold drink', 'Soft serve'],
  "McDonald's": ['Aloo burger', 'Chicken burger', 'French fries', 'Soft serve', 'Cold drink'],
  'Third Wave Coffee': ['Cappuccino', 'Cold coffee', 'Muffin', 'Paneer sandwich'],
  'The Belgian Waffle Co.': ['Chocolate cake', 'Cold coffee', 'Strawberry shake']
};
export const menuOf = s => known[s.name] || kinds[s.kind].items;
