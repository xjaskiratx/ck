const catalogueWords = {
  'track suit': 'व्यायाम का जोड़ा', 'track suits': 'व्यायाम के जोड़े', 'track pant': 'व्यायाम की पतलून',
  'round neck': 'गोल गला', 'full sleeve': 'पूरी बाँह', 'half sleeve': 'आधी बाँह',
  't-shirt': 'टी-शर्ट', 't shirt': 'टी-शर्ट', tshirt: 'टी-शर्ट',
  sweater: 'स्वेटर', cardigan: 'खुला ऊनी वस्त्र', pullover: 'ऊनी ऊपरी वस्त्र',
  hoodie: 'टोपीदार ऊपरी वस्त्र', jacket: 'जैकेट', sweatshirt: 'गर्म ऊपरी वस्त्र',
  thermal: 'ऊष्मारोधी वस्त्र', vest: 'बनियान', legging: 'चुस्त पतलून', jeans: 'जीन्स',
  lower: 'पतलून', pant: 'पतलून', skirt: 'घाघरा', top: 'ऊपरी वस्त्र', shrug: 'छोटा आवरण',
  knitwear: 'बुने वस्त्र', knit: 'बुना', woollen: 'ऊनी', woolen: 'ऊनी', wool: 'ऊन',
  cotton: 'सूती', fleece: 'रोएँदार कपड़ा', 'multi colour': 'बहुरंगी', 'single colour': 'एक रंग',
  men: 'पुरुष', boys: 'लड़के', women: 'महिलाएँ', ladies: 'महिलाएँ', girls: 'लड़कियाँ',
  kids: 'बच्चे', baby: 'शिशु', wear: 'वस्त्र', suit: 'जोड़ा', set: 'जोड़ा',
  winter: 'शीत ऋतु', summer: 'ग्रीष्म ऋतु', black: 'काला', white: 'सफ़ेद', blue: 'नीला',
  red: 'लाल', green: 'हरा', grey: 'धूसर', pink: 'गुलाबी', 'art.': 'नमूना',
};
const terms = Object.keys(catalogueWords).sort((a, b) => b.length - a.length);
const matcher = new RegExp('(?<![a-z])(?:' + terms.map((term) => term.replace('.', '\\.')).join('|') + ')(?![a-z])', 'gi');

export function catalogueLabel(value, language) {
  return language === 'hi' && typeof value === 'string'
    ? value.replace(matcher, (term) => catalogueWords[term.toLowerCase()])
    : value;
}

const searchTerms = Object.fromEntries(Object.entries(catalogueWords).reverse().map(([term, label]) => [label, term]));
Object.assign(searchTerms, { 'महिला': 'women', 'लड़कों': 'boys', 'स्वेटर': 'sweater', 'स्वेटरों': 'sweater', 'टीशर्ट': 't-shirt', 'सर्दी': 'winter', 'पुरुषों': 'men', 'बच्चों': 'kids' });

export function catalogueSearch(query) {
  const trimmed = query.trim();
  if (!/[\u0900-\u097f]/.test(trimmed)) return trimmed;
  const exact = searchTerms[trimmed];
  if (exact) return exact;
  return Object.entries(searchTerms).sort(([a], [b]) => b.length - a.length)
    .find(([label]) => trimmed.includes(label))?.[1] || trimmed;
}
