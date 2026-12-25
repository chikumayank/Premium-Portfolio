// Everything about the real place lives here: geometry in metres, bearings in degrees clockwise from north.
export const R = {
  lawn: 97, parkEdge: 104, inRoad: 131, inCol: 140, inWall: 145, inBack: 160,
  outBack: 174, outWall: 189, outCol: 194, outKerb: 200, outRoad: 226, edge: 236, world: 440
};
export const roads = [ // inner: also cuts through the inner blocks
  { n: 'Janpath', hi: 'जनपथ', b: 180, inner: 1 }, { n: 'Sansad Marg', hi: 'संसद मार्ग', b: 231.4, inner: 1 },
  { n: 'Baba Kharak Singh Marg', hi: 'बाबा खड़क सिंह मार्ग', b: 256 }, { n: 'Panchkuian Road', hi: 'पंचकुइयाँ रोड', b: 282.9, inner: 1 },
  { n: 'Chelmsford Road', hi: 'चेम्सफ़ोर्ड रोड', b: 334.3, inner: 1 }, { n: 'Minto Road', hi: 'मिंटो रोड', b: 25.7, inner: 1 },
  { n: 'Barakhamba Road', hi: 'बाराखंभा रोड', b: 77.1, inner: 1 }, { n: 'Kasturba Gandhi Marg', hi: 'कस्तूरबा गांधी मार्ग', b: 128.6, inner: 1 }
];
export const blocks = [ // ring, from, to, units
  ['A', 'in', 231.4, 282.9, 11], ['B', 'in', 282.9, 334.3, 11], ['C', 'in', 334.3, 385.7, 11],
  ['D', 'in', 25.7, 77.1, 11], ['E', 'in', 77.1, 128.6, 11], ['F', 'in', 128.6, 180, 11],
  ['G', 'out', 231.4, 256, 6], ['P', 'out', 256, 282.9, 6], ['H', 'out', 282.9, 334.3, 14], ['K', 'out', 334.3, 385.7, 14],
  ['L', 'out', 25.7, 77.1, 14], ['M', 'out', 77.1, 128.6, 14], ['N', 'out', 128.6, 180, 14]
];
// block, address, name, kind, sign background, sign ink, sign font, confidence, note
// confidence 2 = block or address found in a web source; 1 = remembered, may have moved.
const S = `
A|A-1|Starbucks|cafe|#123f33|#f4f1e6|Mukta|1|कॉफ़ी हाउस, Inner Circle का कोना
A|A-12|Rodeo|bar|#7a2f16|#ffd98a|Rye|1|Wild West अंदाज़ का पुराना रेस्टोरेंट
A|A-16|Wenger's|bakery|#f3ead6|#7a1420|Playfair Display|2|1926 से चली आ रही बेकरी; पेस्ट्री, पैटीज़, शामी कबाब रोल
A|A-17|Keventers|shake|#f7f1e1|#1d3f72|Lobster|1|काँच की बोतल वाला मिल्कशेक
A|Inner Circle|Nike|sport|#111111|#ffffff|Anton|1|Sports store
A|Inner Circle|Allen Solly|cloth|#ffffff|#1c1c1c|Playfair Display|1|Shirts और formals
A|Inner Circle|Louis Philippe|cloth|#1b1b1f|#d8c08a|Playfair Display|1|Formal menswear
A|Inner Circle|Wills Lifestyle|cloth|#f2efe8|#3a2b22|Mukta|1|Delhi Tourism की सूची में दर्ज showroom
A|Inner Circle|Johnson Watch Co.|watch|#0f2740|#f0dfb0|Playfair Display|1|घड़ियों का पुराना showroom
B|B Block|Adidas|sport|#ffffff|#111111|Archivo Black|2|Sports store
B|B Block|Bata|shoes|#ffffff|#c8102e|Lobster|2|जूते-चप्पल
B|B Block|Liberty|shoes|#14407a|#ffffff|Archivo Black|2|जूते
B|B-25|Zen|resto|#2b1713|#f2c14e|Rye|1|Chinese और Asian खाना
B|B-28|Fabindia|khadi|#f4ead8|#8a2c1a|Mukta|1|हथकरघा कपड़े और घर का सामान
B|Inner Circle|Levi's|cloth|#a3122a|#ffffff|Anton|1|Jeans
B|Inner Circle|Pepe Jeans|cloth|#1a2238|#ffffff|Archivo Black|1|Jeans
B|Inner Circle|Lee|cloth|#f2c230|#1a1a1a|Lobster|1|Jeans
B|Inner Circle|Park Avenue|cloth|#20242c|#ffffff|Playfair Display|1|Menswear
C|C-4|Jain Book Agency|books|#1e4d8c|#ffffff|Mukta|1|कानून, टैक्स और exam की किताबें
C|Inner Circle|McDonald's|fast|#a51618|#ffd23f|Mukta|1|Burger और fries
C|Inner Circle|Burger King|fast|#f3e3c6|#b5321c|Lilita One|1|Burger
C|Inner Circle|Cantabil|cloth|#ffffff|#a3122a|Archivo Black|1|Menswear
C|Inner Circle|Snowhite|cloth|#dfeefa|#16386b|Playfair Display|1|पुराना कपड़ों का showroom
C|Inner Circle|Neelkanth Jewellers|jewel|#3b0f26|#f0cf7a|Playfair Display|1|ज़ेवर
C|Inner Circle|Raymond|cloth|#8c1d24|#ffffff|Playfair Display|1|Suiting
C|Inner Circle|Bentley|cloth|#1f2f27|#ead9a8|Playfair Display|1|Tailoring और menswear
D|D-11|Embassy|resto|#4a1320|#f5d98e|Playfair Display|2|दशकों पुराना fine dining; दाल मीट मशहूर
D|D-19|Warehouse Café|bar|#2a2a2a|#f39a2b|Rye|1|Café bar, live music
D|D-23|Odeon|cinema|#7d1021|#ffe6a6|Limelight|2|1939 का सिनेमा, अब multiplex
D|D-23|Odeon Social|bar|#e9e2d0|#1c1c1c|Archivo Black|1|Café, bar और काम की जगह
D|Inner Circle|Orra|jewel|#ffffff|#6b2a4f|Playfair Display|1|हीरे के ज़ेवर
D|Inner Circle|Roopchand Jewellers|jewel|#17365c|#f0d48a|Playfair Display|1|ज़ेवर
D|Inner Circle|Zara|cloth|#ffffff|#111111|Playfair Display|1|Fashion
D|Inner Circle|Café Coffee Day|cafe|#5b1a3a|#ffffff|Mukta|1|कॉफ़ी
E|E-15|United Coffee House|resto|#f1e5cb|#5c1f14|Playfair Display|2|1942 से; झूमर, ऊँची छत और cona coffee
E|E-38/39|Farzi Café|resto|#1e2b3a|#e7b65c|Limelight|2|Modern Indian bistro
E|E-42|QBA|bar|#3a1a0f|#ffbf69|Archivo Black|1|Restaurant और lounge
E|Inner Circle|H&M|cloth|#ffffff|#c4161c|Kalam|1|Fashion
E|Inner Circle|Marks & Spencer|cloth|#12211b|#ffffff|Playfair Display|1|Fashion और food
E|Inner Circle|Bon Ton|shoes|#f6efe2|#3a2417|Lobster|1|जूतों का पुराना showroom
E|Inner Circle|Chaayos|cafe|#f7f3e8|#3f6b2a|Kalam|1|चाय, अपनी पसंद की
F|F-5|Kalpana|khadi|#6d1230|#ffd9a0|Lobster|1|साड़ियाँ
F|F-8|The Host|resto|#20303f|#f0e2bd|Playfair Display|1|पुराना family restaurant
F|F-60|Vault Café|bar|#26231f|#c9a24d|Rye|1|Café bar
F|Inner Circle|Uniqlo|cloth|#c4161c|#ffffff|Archivo Black|1|Fashion
F|Inner Circle|Proline Fila|sport|#16315f|#ffffff|Archivo Black|1|Sportswear
F|Inner Circle|Gas|cloth|#111111|#f2f2f2|Anton|1|Jeans
G|7, Regal Building|Kwality|resto|#5a1a12|#ffe2a3|Playfair Display|2|1940 के दशक से; छोले भटूरे
G|Regal Building|Regal|cinema|#f2e4c7|#8a1b1b|Limelight|2|1932 का Regal Building; सिनेमा 2017 में बंद हुआ, यहाँ यादों वाला रूप
G|24, Regal Building|Khadi India|khadi|#f7f1e2|#1f5a34|Mukta|1|खादी ग्रामोद्योग भवन
G|G-42|Dhoomimal Gallery|art|#ffffff|#222222|Playfair Display|1|1936 से; भारत की पुरानी art galleries में से एक
G|G-72|Lord of the Drinks|bar|#171210|#e9b949|Rye|1|Bar और restaurant
G|Outer Circle|Berco's|resto|#8c1f1f|#ffffff|Lobster|1|Chinese और Thai
P|P-13|Saravana Bhavan|south|#7c1a1a|#ffe08a|Mukta|1|डोसा, इडली, filter coffee
P|Outer Circle|Rajdhani|resto|#c5441e|#fff1cf|Lobster|1|राजस्थानी-गुजराती थाली
P|Outer Circle|Subway|fast|#14613a|#ffe14a|Archivo Black|1|Sandwich
H|H Block|PVR Plaza|cinema|#101010|#f5c518|Limelight|2|1933 का Plaza सिनेमा, 2004 में PVR ने नया किया
H|H-27|Veda|resto|#3a0b12|#d9a441|Playfair Display|1|लाल और सुनहरी सजावट, North Indian
H|Outer Circle|KFC|fast|#a3122a|#ffffff|Lilita One|1|Fried chicken
H|Outer Circle|Domino's|fast|#0f4c81|#ffffff|Archivo Black|1|Pizza
K|Outer Circle|Kake Da Hotel|resto|#f4d35e|#7a1010|Mukta|1|Butter chicken का मशहूर ठिकाना
K|Outer Circle|Lacoste|cloth|#ffffff|#0f4f35|Playfair Display|1|Fashion
K|Outer Circle|Digjam|cloth|#1b3254|#ffffff|Archivo Black|1|Suiting
L|L-6|Haldiram's|sweets|#b5161d|#ffffff|Lobster|2|मिठाई, चाट, राज कचौरी
L|L-8|The Beer Café|bar|#1d1d1d|#f4b63f|Archivo Black|2|Beer bar
L|L-23/7|Unplugged Courtyard|bar|#24382b|#f1e4c3|Kalam|1|आँगन में live music
L|Outer Circle|Omega|watch|#f6f6f6|#a3122a|Playfair Display|1|घड़ियाँ
L|Outer Circle|TAG Heuer|watch|#141414|#e8e8e8|Archivo Black|1|घड़ियाँ
M|M-38|The Big Chill Café|resto|#f3e2c0|#8c1c2c|Lobster|2|Pasta, cheesecake, पुराने फ़िल्मी poster
M|M-44|Ministry of Beer|bar|#20160f|#f0a830|Rye|1|Microbrewery
M|Outer Circle|Rado|watch|#1a1a1a|#e9e9e9|Playfair Display|1|घड़ियाँ
N|N-21|Amrit Book Co.|books|#204a3a|#ffe9b0|Playfair Display|1|1930 के दशक से किताबों की दुकान
N|N-55|Ardor 2.1|bar|#1a1430|#ff9d5c|Limelight|1|Rooftop lounge
N|N-81|Oxford Bookstore|books|#8a1c22|#ffffff|Playfair Display|2|किताबें और Cha Bar
N|N-91|Junkyard Café|bar|#4b3a25|#a8e06a|Rye|1|कबाड़ से बनी सजावट
N|N Block|Café Sandoz|resto|#f6ead2|#26456e|Lobster|2|1960 के दशक की याद वाला café
N|Outer Circle|RL Exports|khadi|#28324a|#ffffff|Mukta|1|Handicraft और कपड़े`;
export const shops = S.trim().split('\n').map(l => {
  const [block, addr, name, kind, bg, ink, font, conf, note] = l.split('|');
  return { block, addr, name, kind, bg, ink, font, conf: +conf, note };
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
  cinema: { hi: 'सिनेमा', items: ['Balcony ticket', 'Popcorn', 'समोसा', 'Cold drink'] }
};
export const food = ['cafe', 'bakery', 'shake', 'resto', 'south', 'sweets', 'fast', 'bar', 'cinema'];
export const gates = [ // Rajiv Chowk gates; order follows published gate listings
  [1, 291, 'B Block, Panchkuian Road'], [2, 330, 'PVR Plaza'], [3, 34, 'D Block, Odeon'], [4, 86, 'E Block, Barakhamba Road'],
  [5, 172, 'F Block, Janpath'], [6, 189, 'Palika Bazaar, Janpath'], [7, 240, 'A Block, Baba Kharak Singh Marg'], [8, 275, 'A Block, Panchkuian Road']
];
export const carts = [ // street life added for the scene, not specific vendors
  ['मोमोज़', 137, 268, '#c23b22', ['Veg momos', 'Chicken momos']], ['चाट', 137, 300, '#d9902f', ['पापड़ी चाट', 'गोलगप्पे']],
  ['कुल्फ़ी', 100, 205, '#3c7a89', ['मलाई कुल्फ़ी', 'फ़ालूदा']], ['पान', 137, 350, '#2f6b3a', ['मीठा पान', 'सादा पान']],
  ['नारियल पानी', 100, 60, '#4c7a34', ['नारियल पानी']], ['भुट्टा', 100, 120, '#b5792b', ['नींबू-मसाला भुट्टा']],
  ['शिकंजी', 137, 100, '#c9b037', ['शिकंजी']], ['पुरानी किताबें', 197, 150, '#6b4a2f', ['पुराना novel', 'Magazine']],
  ['छोले कुलचे', 197, 45, '#a8412b', ['छोले कुलचे']], ['आइसक्रीम', 100, 320, '#c75b7a', ['Orange bar', 'Choco cone']]
];
export const landmarks = [ // name, r, bearing, note, conf
  ['Central Park और तिरंगा', 34, 180, 'लगभग 63 मीटर (207 फ़ुट) ऊँचा flagpole, फव्वारे और खुला मंच'],
  ['Palika Bazaar', 150, 206, 'ज़मीन के नीचे का बाज़ार। गेट पर E दबाकर अंदर जाएँ'],
  ['Jeevan Bharati (LIC)', 236, 205, 'Charles Correa का डिज़ाइन, 1986; लाल पत्थर और काँच, ऊपर विशाल frame'],
  ['Statesman House', 236, 88, 'Barakhamba Road का गोल tower'],
  ['Janpath Market', 243, 180, 'कपड़े, झुमके, चादर; मोल-भाव वाला बाज़ार'],
  ['Hanuman Mandir', 262, 250, 'Baba Kharak Singh Marg का प्राचीन मंदिर'],
  ['Jantar Mantar', 312, 231.4, 'महाराजा जय सिंह की 18वीं सदी की वेधशाला'],
  ['Gurudwara Bangla Sahib', 372, 256, 'सुनहरा गुंबद; असल में यहाँ से और आगे है'],
  ['Parikrama tower', 300, 128.6, 'KG Marg का घूमने वाला restaurant, 24वीं मंज़िल']
];
