// The guided tour. Each shot moves the camera from one point to another in a straight line.
// Points are r (metres from the centre), b (bearing), y (height), or x/z inside a named shop, or x/z on an underground level.
const inn = (shop, title, text, stop) => ({ title, text, stop: shop, inside: 1, sec: 8, from: { shop, x: 1.1, z: -1.6 }, to: { shop, x: -.5, z: -5.4 }, look: { shop, x: -1.6, z: -12, y: 1.5 }, look2: { shop, x: 1.2, z: -13, y: 1.9 } });
const out = (shop, title, text) => ({ title, text, stop: shop, sec: 7, from: { shop, x: -9, z: 9.5, y: 1.7 }, to: { shop, x: -2.5, z: 7, y: 1.7 }, look: { shop, x: 2, z: 0, y: 3 }, look2: { shop, x: .6, z: 0, y: 2.9 } });
export const shots = [
  { title: 'कनॉट प्लेस', text: 'नई दिल्ली का दिल। बीच में Central Park और उसके चारों ओर तीन गोल सड़कें।', time: 16.2, high: 1, sec: 9, from: { r: 330, b: 200, y: 95 }, to: { r: 230, b: 190, y: 60 }, look: { r: 0, b: 0, y: 0 } },
  { title: 'Central Park', text: 'लगभग 63 मीटर ऊँचा तिरंगा। शाम को लोग यहीं घास पर बैठते हैं।', sec: 9, from: { r: 92, b: 179 }, to: { r: 62, b: 181 }, look: { r: 38, b: 184, y: 14 }, look2: { r: 38, b: 184, y: 34 } },
  { title: 'Inner Circle', text: 'सफ़ेद खंभे और लंबा बरामदा। धूप हो या बारिश, लोग इसी के नीचे चलते हैं।', stop: "Wenger's", sec: 10, from: { r: 165.4, b: 274, y: 2 }, to: { r: 165.4, b: 280, y: 2 }, look: { r: 164.6, b: 290, y: 2.4 }, look2: { r: 164.6, b: 297, y: 2.4 } },
  out("Wenger's", "Wenger's, A Block", 'दिल्ली की सबसे पुरानी bakeries में से एक, 1926 से।'),
  inn("Wenger's", "Wenger's के अंदर", 'Pastry, patties और शामी कबाब रोल।'),
  out('Keventers', 'Keventers', 'काँच की बोतल वाला milkshake।'),
  inn('United Coffee House', 'United Coffee House', '1942 से। झूमर, सफ़ेद मेज़पोश और पुरानी दिल्ली वाली coffee।'),
  out('Odeon', 'Odeon, D Block', 'CP का पुराना सिनेमा, जो अब multiplex है।'),
  { title: 'Odeon के अंदर', text: 'परदे पर हमारी अपनी छोटी film चल रही है।', stop: 'Odeon', inside: 1, sec: 8, from: { shop: 'Odeon', x: 0, z: -2.6, y: 1.9 }, to: { shop: 'Odeon', x: 0, z: -6.5, y: 1.9 }, look: { shop: 'Odeon', x: 0, z: -14, y: 2.3 } },
  { title: 'Palika Bazaar', text: 'ज़मीन के नीचे का बाज़ार। कपड़े, games, बेल्ट, और ढेर सारा मोल-भाव।', level: 'palika', sec: 9, from: { level: 'palika', x: 0, z: 17, y: 1.7 }, to: { level: 'palika', x: -9, z: 14, y: 1.7 }, look: { level: 'palika', x: -14, z: 14.5, y: 1.6 }, look2: { level: 'palika', x: -21, z: 3, y: 1.6 } },
  { title: 'राजीव चौक Metro', text: 'CP के ठीक नीचे। यहाँ Blue और Yellow line मिलती हैं।', level: 'metro', sec: 10, from: { level: 'metro', x: 0, z: 22, y: 1.8 }, to: { level: 'metro', x: 3.6, z: 8, y: 1.8 }, look: { level: 'metro', x: 0, z: 0, y: 1.8 }, look2: { level: 'metro', x: 12, z: -14, y: 1.2 } },
  { title: 'Middle Circle', text: 'सफ़ेद खंभों के पीछे की गली। Photocopy, दर्ज़ी, ढाबे, लटकते तार और scooter की क़तारें।', time: 17, sec: 10, from: { r: 231.5, b: 92, y: 1.8 }, to: { r: 230.5, b: 96, y: 1.8 }, look: { r: 224, b: 100, y: 2.6 }, look2: { r: 223, b: 101, y: 2.4 } },
  { title: 'Outer Circle', text: 'Bus, auto और गाड़ियाँ। बड़ी सड़कें यहीं से शहर में निकलती हैं।', time: 17.4, stop: "Haldiram's", sec: 9, from: { r: 303.5, b: 47, y: 1.8 }, to: { r: 303.5, b: 51, y: 1.8 }, look: { r: 306, b: 60, y: 3 }, look2: { r: 310, b: 64, y: 3 } },
  out('Kake Da Hotel', 'Kake Da Hotel', 'Butter chicken के लिए मशहूर छोटा-सा ढाबा।'),
  { title: 'Jantar Mantar', text: 'पास ही, 18वीं सदी की वेधशाला। सूरज की छाया से समय बताती है।', sec: 8, from: { r: 452, b: 222.5, y: 2.2 }, to: { r: 456, b: 221, y: 2.2 }, look: { r: 482, b: 217.5, y: 6 } },
  { title: 'रात का CP', text: 'लाइटें जलती हैं और बरामदे सोने जैसे चमकते हैं।', time: 19.9, stop: 'Uniqlo', sec: 10, from: { r: 157, b: 106, y: 1.8 }, to: { r: 157, b: 111, y: 1.8 }, look: { r: 164, b: 120, y: 3.6 }, look2: { r: 160, b: 126, y: 3.6 } },
  { title: 'यही है CP', text: 'सैर फिर से चलेगी। चाहें तो “यहाँ खुद घूमें” दबाकर पैदल निकल जाएँ।', high: 1, sec: 9, from: { r: 215, b: 150, y: 50 }, to: { r: 290, b: 165, y: 85 }, look: { r: 0, b: 0, y: 5 } }
];
