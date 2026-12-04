import express from 'express';
import Product from '../models/Product.js';
import Meeting from '../models/Meeting.js';
import { asyncRoute, HttpError, rateLimit, requiredText } from '../middleware/http.js';
import { loadSession, requireRoles } from './accountRoutes.js';

const router = express.Router();

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PRODUCT_SELECT_AUTH = 'id productId artNo brand title desc img category gender comp gauge moq lead priceLabel rate rateMax size pcsInSet colour colours fabric season weather url priceTiers sizes';
const PRODUCT_SELECT_PUBLIC = 'id productId artNo brand title category img url';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'of', 'for', 'to', 'in', 'on', 'at', 'by', 'with',
  'from', 'my', 'me', 'i', 'you', 'your', 'we', 'our', 'can', 'could', 'please', 'tell', 'about',
  'show', 'find', 'search', 'give', 'get', 'add', 'remove', 'delete', 'put', 'want', 'need', 'have',
  'what', 'which', 'how', 'much', 'many', 'price', 'prices', 'rate', 'rates', 'cost', 'moq', 'size',
  'sizes', 'color', 'colors', 'colour', 'colours', 'fabric', 'details', 'info', 'information',
  'wishlist', 'heart', 'like', 'liked', 'bag', 'cart', 'inquiry', 'inquiries', 'box', 'boxes',
  'pcs', 'piece', 'pieces', 'product', 'products', 'item', 'items', 'this', 'that', 'these', 'those',
  'and', 'or', 'under', 'below', 'above', 'over', 'some', 'any', 'all', 'catalogue', 'catalog',
  'का', 'के', 'की', 'को', 'में', 'से', 'पर', 'है', 'हैं', 'और', 'मुझे', 'मेरा', 'मेरी', 'बताओ', 'दिखाओ', 'जोड़ें', 'हटाएं',
]);

function serializeProduct(p, isAuthenticated) {
  if (!isAuthenticated) {
    return {
      id: p.id,
      artNo: p.artNo,
      brand: p.brand,
      title: p.title,
      category: p.category,
      img: p.img,
      url: p.url,
    };
  }
  return {
    id: p.id,
    productId: p.productId,
    artNo: p.artNo,
    brand: p.brand,
    title: p.title,
    desc: p.desc,
    img: p.img,
    category: p.category,
    comp: p.comp,
    gauge: p.gauge,
    moq: p.moq,
    lead: p.lead,
    priceLabel: p.priceLabel,
    rate: p.rate,
    rateMax: p.rateMax,
    size: p.size,
    sizes: p.sizes,
    pcsInSet: p.pcsInSet,
    colour: p.colour,
    colours: p.colours,
    fabric: p.fabric,
    season: p.season,
    weather: p.weather,
    url: p.url,
  };
}

async function findMatchingProducts(text, { categoryHint, limit = 5, isAuthenticated = false } = {}) {
  const select = isAuthenticated ? PRODUCT_SELECT_AUTH : PRODUCT_SELECT_PUBLIC;
  const trimmed = text.trim();

  // Direct ID or Art No match first (e.g. ck-2166, Art. 6300, 6300)
  const ckMatch = trimmed.match(/\b(ck-\d+)\b/i);
  if (ckMatch) {
    const exact = await Product.findOne({ id: ckMatch[1].toLowerCase() }).select(select).lean();
    if (exact) return [exact];
  }

  const artMatch = trimmed.match(/\b(?:art(?:icle)?\.?\s*(?:no\.?)?\s*#?:?\s*)([a-z0-9/-]{2,20})\b/i)
    || trimmed.match(/\b(\d{3,5}(?:\/\d+)?)\b/);
  if (artMatch) {
    const artRegex = new RegExp(`^${escapeRegex(artMatch[1])}$`, 'i');
    const byArt = await Product.find({ $or: [{ artNo: artRegex }, { productId: artRegex }] }).select(select).limit(limit).lean();
    if (byArt.length) return byArt;
  }

  // Extract meaningful tokens (stem simple plurals like pullovers -> pullover)
  const tokens = trimmed
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s/-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    .map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));

  const filter = {};
  if (categoryHint) filter.category = categoryHint;

  // Price filter like "under 500", "below 700"
  const maxPriceMatch = trimmed.match(/\b(?:under|below|less than|upto|up to|max)\s*₹?\s*(\d{2,5})\b/i);
  if (maxPriceMatch) {
    const cap = Number(maxPriceMatch[1]);
    if (cap > 0) {
      filter.$expr = {
        $and: [
          { $gt: [{ $toDouble: { $ifNull: ['$rate', '0'] } }, 0] },
          { $lte: [{ $toDouble: { $ifNull: ['$rate', '0'] } }, cap] },
        ],
      };
    }
  }

  if (tokens.length > 0) {
    filter.$and = tokens.slice(0, 4).map((tok) => {
      const rx = new RegExp(escapeRegex(tok), 'i');
      return {
        $or: [
          { title: rx },
          { brand: rx },
          { artNo: rx },
          { categoryName: rx },
          { desc: rx },
          { fabric: rx },
          { season: rx },
          { colour: rx },
        ],
      };
    });
  }

  let results = await Product.find(filter).select(select).sort({ homepageRank: 1, id: 1 }).limit(limit).lean();

  // Fallback to $or across tokens if strict $and found nothing
  if (!results.length && tokens.length > 1) {
    const orFilter = {
      ...(categoryHint ? { category: categoryHint } : {}),
      $or: tokens.slice(0, 4).flatMap((tok) => {
        const rx = new RegExp(escapeRegex(tok), 'i');
        return [{ title: rx }, { brand: rx }, { categoryName: rx }, { desc: rx }];
      }),
    };
    results = await Product.find(orFilter).select(select).limit(limit).lean();
  }

  return results;
}

function displayName(p) {
  const title = String(p.title || p.id || '').trim();
  const brand = String(p.brand || '').trim();
  const withBrand = brand && !title.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${title}` : title;
  return p.artNo && !withBrand.toLowerCase().includes(String(p.artNo).toLowerCase())
    ? `${withBrand} (Art. ${p.artNo})`
    : withBrand;
}

function formatProductLine(p, isAuth, isHi) {
  const name = displayName(p);
  if (!isAuth) return `• ${name}`;
  const parts = [];
  if (p.rate) parts.push(`₹${p.rate}${p.rateMax && p.rateMax !== p.rate ? `–₹${p.rateMax}` : ''}`);
  else if (p.priceLabel) parts.push(p.priceLabel);
  if (p.moq) parts.push(`${isHi ? 'न्यूनतम ऑर्डर' : 'MOQ'}: ${p.moq}`);
  if (p.size) parts.push(`${isHi ? 'आकार' : 'Sizes'}: ${p.size}`);
  if (p.fabric || p.comp) parts.push(p.fabric || p.comp);
  if (p.season) parts.push(p.season);
  return `• ${name}${parts.length ? ` — ${parts.join(' · ')}` : ''}`;
}

async function maybeGeminiReply({ message, language, products, cart, wishlist, isAuthenticated, userName }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    const prompt = [
      `You are Chaman Knit Wear's helpful wholesale assistant (Ludhiana, since 1985, minimum wholesale order ₹75,000).`,
      `Respond concisely in ${language === 'hi' ? 'Hindi' : 'English'} (2-4 short sentences).`,
      `Never invent product specs or prices—only use the provided products.`,
      userName ? `User: ${userName}` : 'User: Guest (not signed in; wholesale prices/MOQs require sign-in).',
      `Live Inquiry Bag count: ${cart.length}. Wishlist count: ${wishlist.length}.`,
      products.length
        ? `Matching catalogue items:\n${products.map((p) => JSON.stringify(serializeProduct(p, isAuthenticated))).join('\n')}`
        : 'No specific matching products were found in this query.',
      `Customer message: ${message}`,
    ].join('\n');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(7000),
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, loadSession);

router.post('/chat', rateLimit(60, 60_000), asyncRoute(async (req, res) => {
  const rawMessage = requiredText(req.body?.message, 'Message', 500);
  const language = req.body?.language === 'hi' ? 'hi' : 'en';
  const isHi = language === 'hi';
  const isAuth = Boolean(req.user);
  const cart = Array.isArray(req.body?.cart) ? req.body.cart.slice(0, 50) : [];
  const wishlist = Array.isArray(req.body?.wishlist) ? req.body.wishlist.slice(0, 50) : [];
  const lower = rawMessage.toLowerCase();

  const categoryHint = /\b(men|mens|men's|gents|पुरुष)\b/i.test(rawMessage)
    ? 'men'
    : /\b(women|womens|women's|ladies|महिला)\b/i.test(rawMessage)
      ? 'women'
      : /\b(kids|kid|child|children|baby|बच्चों)\b/i.test(rawMessage)
        ? 'kids'
        : undefined;

  // 1. Meeting intent
  if (/\b(meeting|appointment|schedule|book\s+(a\s+)?(call|visit|meeting)|meet|showroom\s+visit|मुलाकात|मीटिंग|समय)\b/i.test(rawMessage)) {
    return res.json({
      reply: isHi
        ? 'मैं आपके लिए हमारे लुधियाना शोरूम या वीडियो/फ़ोन कॉल की मीटिंग बुक कर सकता हूँ। कृपया नीचे अपनी पसंदीदा तारीख और समय चुनें:'
        : 'I can schedule a showroom visit, video call, or phone call with our wholesale team right away. Fill in your preferred date and time below:',
      products: [],
      actions: [{ type: 'open_meeting_form' }],
    });
  }

  // 2a. Category / subcategory list intent (clean list only, zero fluff)
  if (/\b(categor(?:y|ies)|subcategor(?:y|ies)|types\s+of|sections?|श्रेण|वर्ग)\b/i.test(rawMessage)
    && !/\b(add|remove|delete|book|meeting|wishlist|bag|cart|जोड़|हटा)\b/i.test(rawMessage)) {
    const matchFilter = categoryHint ? { category: categoryHint } : {};
    const rows = await Product.aggregate([
      { $match: matchFilter },
      {
        $project: {
          sub: {
            $ifNull: ['$categoryName', '$rawCategory', {
              $trim: {
                input: {
                  $let: {
                    vars: {
                      label: {
                        $cond: [
                          { $eq: [{ $indexOfCP: [{ $toLower: { $ifNull: ['$title', ''] } }, { $toLower: { $ifNull: ['$brand', ''] } }] }, 0] },
                          { $substrCP: [{ $ifNull: ['$title', ''] }, { $strLenCP: { $ifNull: ['$brand', ''] } }, { $strLenCP: { $ifNull: ['$title', ''] } }] },
                          { $ifNull: ['$title', ''] },
                        ],
                      },
                    },
                    in: {
                      $let: {
                        vars: { suffix: { $regexFind: { input: '$$label', regex: /\s*\(Art\./i } } },
                        in: { $cond: ['$$suffix', { $substrCP: ['$$label', 0, '$$suffix.idx'] }, '$$label'] },
                      },
                    },
                  },
                },
              },
            }],
          },
        },
      },
      { $group: { _id: '$sub' } },
    ]);
    const names = rows.map((r) => String(r._id || '').trim()).filter(Boolean).sort((a, b) => a.localeCompare(b));
    return res.json({
      reply: names.length ? names.join('\n') : (isHi ? 'कोई श्रेणी नहीं मिली।' : 'No categories found.'),
      products: [],
      actions: [],
    });
  }

  // 2b. View live inquiry bag / wishlist intent
  const asksToViewBag = /\b(what'?s|what\s+is|show|view|check|open|list)\b.*\b(bag|cart|inquiry|टोकरी|बैग)\b/i.test(rawMessage)
    || /^(bag|cart|inquiry bag|टोकरी)$/i.test(rawMessage.trim());
  if (asksToViewBag && !/\b(add|remove|delete|drop|जोड़|हटा)\b/i.test(rawMessage)) {
    const reply = cart.length
      ? (isHi
          ? `आपकी पूछताछ टोकरी में अभी ${cart.length} उत्पाद हैं:\n${cart.map((c) => `• ${c.brand ? c.brand + ' ' : ''}${c.title || c.id} × ${c.quantity}`).join('\n')}`
          : `Your live inquiry bag currently has ${cart.length} item(s):\n${cart.map((c) => `• ${c.brand ? c.brand + ' ' : ''}${c.title || c.id} × ${c.quantity}`).join('\n')}`)
      : (isHi ? 'आपकी पूछताछ टोकरी अभी खाली है। कोई भी उत्पाद खोजें और सीधे यहाँ से जोड़ें!' : 'Your inquiry bag is currently empty. Ask me about any product and I can add it for you!');
    return res.json({ reply, products: [], actions: cart.length ? [{ type: 'open_bag' }] : [] });
  }

  const asksToViewWishlist = /\b(what'?s|what\s+is|show|view|check|open|list)\b.*\b(wishlist|liked|saved|पसंदीदा)\b/i.test(rawMessage)
    || /^(wishlist|liked|पसंदीदा)$/i.test(rawMessage.trim());
  if (asksToViewWishlist && !/\b(add|remove|delete|drop|जोड़|हटा)\b/i.test(rawMessage)) {
    const reply = wishlist.length
      ? (isHi
          ? `आपकी पसंदीदा सूची में ${wishlist.length} उत्पाद हैं:\n${wishlist.map((w) => `• ${w.brand ? w.brand + ' ' : ''}${w.title || w.id}`).join('\n')}`
          : `You have ${wishlist.length} item(s) in your wishlist:\n${wishlist.map((w) => `• ${w.brand ? w.brand + ' ' : ''}${w.title || w.id}`).join('\n')}`)
      : (isHi ? 'आपकी पसंदीदा सूची अभी खाली है।' : 'Your wishlist is currently empty.');
    return res.json({ reply, products: [], actions: [] });
  }

  // 3. Hot deals / trending shortcut
  let products = [];
  let matchedCollection = null;
  if (/\b(hot\s*deals?|trending|best\s*sellers?|deals|प्रचलित|डील)\b/i.test(rawMessage)) {
    matchedCollection = /trending|प्रचलित/i.test(rawMessage) ? 'trending' : 'hot-deals';
    const sortField = matchedCollection === 'trending' ? 'trendingRank' : 'hotDealRank';
    const select = isAuth ? PRODUCT_SELECT_AUTH : PRODUCT_SELECT_PUBLIC;
    const colFilter = { [sortField]: { $gt: 0 }, ...(categoryHint ? { category: categoryHint } : {}) };
    products = await Product.find(colFilter).select(select).sort({ [sortField]: 1 }).limit(5).lean();
  } else {
    products = await findMatchingProducts(rawMessage, { categoryHint, limit: 5, isAuthenticated: isAuth });
  }

  // 4. Add / Remove Wishlist or Inquiry Bag actions
  const actions = [];
  const wantsAdd = /\b(add|save|put|like|wishlist|जोड़|सहेज)\b/i.test(lower);
  const wantsRemove = /\b(remove|delete|drop|unlike|take\s*out|हटा|निकाल)\b/i.test(lower);
  const targetsWishlist = /\b(wishlist|heart|like|liked|saved|पसंदीदा)\b/i.test(lower);
  const targetsBag = /\b(bag|cart|inquiry|box|boxes|टोकरी|बैग)\b/i.test(lower);
  const qtyMatch = rawMessage.match(/\b(\d{1,3})\s*(?:box(?:es)?|pcs?|pieces?|sets?)\b/i)
    || rawMessage.match(/\badd\s+(\d{1,3})\b/i);
  const qty = qtyMatch ? Math.max(1, Math.min(1000, Number(qtyMatch[1]))) : 1;

  if ((wantsAdd || wantsRemove) && (targetsWishlist || targetsBag)) {
    // Check current cart/wishlist match first if removing
    const pool = targetsBag && wantsRemove ? cart : targetsWishlist && wantsRemove ? wishlist : [];
    let target = products[0] ? serializeProduct(products[0], isAuth) : null;
    if (!target && pool.length) {
      const needle = lower.replace(/remove|delete|from|my|wishlist|inquiry|bag|cart|please/gi, '').trim();
      target = pool.find((item) =>
        [item.id, item.artNo, item.title, item.brand].some((v) => v && needle.includes(String(v).toLowerCase()))
      ) || null;
    }

    if (target) {
      const label = displayName(target);
      if (targetsWishlist) {
        actions.push({ type: wantsRemove ? 'wishlist_remove' : 'wishlist_add', product: target });
        const reply = wantsRemove
          ? (isHi ? `“${label}” को आपकी पसंदीदा सूची से हटा दिया गया है।` : `Removed "${label}" from your wishlist.`)
          : (isHi ? `“${label}” को आपकी पसंदीदा सूची में जोड़ दिया गया है।` : `Added "${label}" to your wishlist.`);
        return res.json({ reply, products: [target], actions });
      }
      if (targetsBag) {
        actions.push({ type: wantsRemove ? 'bag_remove' : 'bag_add', product: target, quantity: qty });
        const reply = wantsRemove
          ? (isHi ? `“${label}” को आपकी पूछताछ टोकरी से हटा दिया गया है।` : `Removed "${label}" from your inquiry bag.`)
          : (isHi ? `“${label}” (${qty}) को आपकी पूछताछ टोकरी में जोड़ दिया गया है।` : `Added "${label}" (×${qty}) to your live inquiry bag.`);
        return res.json({ reply, products: [target], actions });
      }
    }
    return res.json({
      reply: isHi
        ? 'कृपया उत्पाद का नाम या आर्टिकल नंबर बताएँ (जैसे Art. 6300) ताकि मैं उसे जोड़ या हटा सकूँ।'
        : 'Please mention the product name or article number (for example, "Art. 6300") so I know which item to update.',
      products: [],
      actions: [],
    });
  }

  // 5. General product / wholesale info reply
  const geminiText = await maybeGeminiReply({
    message: rawMessage,
    language,
    products,
    cart,
    wishlist,
    isAuthenticated: isAuth,
    userName: req.user?.name,
  });

  if (geminiText) {
    return res.json({
      reply: geminiText,
      products: products.map((p) => serializeProduct(p, isAuth)),
      actions,
    });
  }

  let reply = '';
  let exploreUrl = '';
  let exploreLabel = '';

  if (products.length > 0) {
    const searchTokens = rawMessage
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s/-]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !['men', 'mens', 'women', 'womens', 'kids', 'kid'].includes(w))
      .map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));

    const uniqueBrands = [...new Set(products.map((p) => p.brand).filter(Boolean))];
    const uniqueCats = [...new Set(products.map((p) => p.category).filter(Boolean))];

    if (matchedCollection) {
      const params = new URLSearchParams({ collection: matchedCollection });
      if (categoryHint) params.set('category', categoryHint);
      exploreUrl = `/catalogue?${params}`;
      exploreLabel = matchedCollection === 'trending'
        ? (isHi ? 'प्रचलित वस्त्र देखें' : 'Explore Trending Now')
        : (isHi ? 'विशेष दाम देखें' : 'Explore Hot Deals');
    } else if (uniqueBrands.length === 1 && rawMessage.toLowerCase().includes(uniqueBrands[0].toLowerCase())) {
      exploreUrl = `/catalogue?${new URLSearchParams({ brand: uniqueBrands[0] })}`;
      exploreLabel = isHi ? `${uniqueBrands[0]} के सभी उत्पाद देखें` : `Explore ${uniqueBrands[0]}`;
    } else if (searchTokens.length > 0 && !/^\d+$/.test(searchTokens[0])) {
      const params = new URLSearchParams({ q: searchTokens.join(' ') });
      if (categoryHint) params.set('category', categoryHint);
      exploreUrl = `/catalogue?${params}`;
      const catPrefix = categoryHint ? `${categoryHint.charAt(0).toUpperCase() + categoryHint.slice(1)} ` : '';
      exploreLabel = isHi
        ? 'मिलते-जुलते उत्पाद देखें'
        : `Explore more ${catPrefix}${searchTokens[0]}`.trim();
    } else if (categoryHint || uniqueCats.length === 1) {
      const cat = categoryHint || uniqueCats[0];
      const catName = cat.charAt(0).toUpperCase() + cat.slice(1);
      exploreUrl = `/catalogue?${new URLSearchParams({ category: cat })}`;
      exploreLabel = isHi ? `${catName} श्रेणी में और देखें` : `Explore ${catName}’s Catalogue`;
    } else {
      exploreUrl = '/catalogue';
      exploreLabel = isHi ? 'पूरी वस्त्र सूची देखें' : 'Explore Full Catalogue';
    }
  } else if (/^\s*(hi+|hello+|hey+|namaste|namaskar|good\s*(morning|afternoon|evening)|नमस्ते|नमस्कार)\b/i.test(rawMessage)) {
    reply = isHi
      ? 'नमस्ते! चमन निट वेयर में आपका स्वागत है। मैं उत्पाद खोजने, थोक जानकारी देने, टोकरी/पसंदीदा प्रबंधित करने और मीटिंग बुक करने में आपकी मदद कर सकता हूँ। आज आप क्या देख रहे हैं?'
      : 'Hello! Welcome to Chaman Knit Wear. I can help you search wholesale styles, check MOQ or showroom details, manage your wishlist or inquiry bag, or book a showroom meeting. What are you looking for today?';
  } else if (/\b(how are you|how r u|what'?s up|wassup|kya haal|kaise ho)\b/i.test(rawMessage)) {
    reply = isHi
      ? 'मैं बिल्कुल ठीक हूँ, पूछने के लिए धन्यवाद! बताइए, आज मैं आपकी थोक खरीदारी में कैसे मदद कर सकता हूँ?'
      : 'I’m doing great, thanks for asking! How can I help you with your wholesale sourcing today?';
  } else if (/\b(who are you|what are you|your name|what can you do|help me|help)\b/i.test(rawMessage)) {
    reply = isHi
      ? 'मैं चमन निट वेयर का थोक सहायक हूँ। आप मुझसे आर्टिकल नंबर (जैसे Art. 6300), ब्रांड या श्रेणी के अनुसार उत्पाद खोजने, थोक ऑर्डर/पते की जानकारी लेने या मीटिंग बुक करने के लिए कह सकते हैं।'
      : 'I’m Chaman Knit Wear’s wholesale assistant. You can ask me to find products by style, brand, or article number (e.g. "Art. 6300"), add items to your wishlist or inquiry bag, share showroom & MOQ details, or book a meeting.';
  } else if (/\b(thank(s| you)?|thx|ty|appreciate|shukriya|dhanyavaad)\b/i.test(rawMessage)) {
    reply = isHi
      ? 'आपका स्वागत है! अगर आपको कोई और उत्पाद देखना हो या मीटिंग बुक करनी हो तो ज़रूर बताइए।'
      : 'You’re very welcome! Let me know if you’d like to explore more styles or book a showroom visit.';
  } else if (/\b(bye|goodbye|see you|take care|alvida)\b/i.test(rawMessage)) {
    reply = isHi
      ? 'अलविदा! चमन निट वेयर से जुड़ने के लिए धन्यवाद। आपका दिन शुभ हो!'
      : 'Goodbye! Thanks for visiting Chaman Knit Wear. Have a great day!';
  } else if (/^\s*(ok|okay|cool|great|nice|got it|sounds good|fine|alright|ठीक है|अच्छा)\s*[!.]*$/i.test(rawMessage)) {
    reply = isHi
      ? 'जी! अगर आपको किसी उत्पाद की जानकारी चाहिए या मीटिंग बुक करनी हो तो बताइए।'
      : 'Sounds good! Feel free to ask whenever you want to search a product, check wholesale details, or book a meeting.';
  } else if (/\b(moq|minimum|order|address|location|hours|timing|ludhiana|contact|phone|whatsapp|न्यूनतम|पता|समय)\b/i.test(rawMessage)) {
    reply = isHi
      ? 'चमन निट वेयर (लुधियाना, 1985 से): न्यूनतम थोक ऑर्डर ₹75,000 है। पता: दरेसी ग्राउंड के पास, पुराना बाज़ार, लुधियाना। समय: सोम–शनि 9 AM – 8 PM, रवि 7 AM – 2 PM। क्या आप मीटिंग बुक करना चाहेंगे?'
      : 'Chaman Knit Wear (Ludhiana, est. 1985): Minimum wholesale order is ₹75,000. Showroom: Near Daresi Ground, Purana Bazar, Ludhiana (Mon–Sat 9 AM–8 PM, Sun 7 AM–2 PM). Would you like to book a meeting or search a product?';
  } else {
    const totalCount = await Product.countDocuments();
    reply = isHi
      ? `हमारे पास ${totalCount} थोक उत्पाद हैं। आप किसी भी उत्पाद का नाम, आर्टिकल नंबर (जैसे Art. 6300), ब्रांड या श्रेणी पूछ सकते हैं, पसंदीदा/टोकरी में जोड़ सकते हैं, या मीटिंग बुक कर सकते हैं।`
      : `We have ${totalCount} wholesale products in the catalogue. Ask me about any style, brand, or article number (e.g. "Art. 6300"), ask me to add/remove items from your wishlist or inquiry bag, or say "book a meeting"!`;
  }

  res.json({
    reply,
    products: products.map((p) => serializeProduct(p, isAuth)),
    actions,
    ...(exploreUrl ? { exploreUrl, exploreLabel } : {}),
  });
}));

router.post('/meetings', rateLimit(15, 15 * 60 * 1000), asyncRoute(async (req, res) => {
  const name = requiredText(req.body?.name || req.user?.name, 'Name', 120);
  const rawPhone = requiredText(req.body?.phone || req.user?.phone, 'Phone', 24).replace(/[\s()-]/g, '');
  if (!/^(?:\+91)?[06-9]\d{9}$/.test(rawPhone)) {
    throw new HttpError(400, 'Enter a valid 10-digit Indian mobile number.');
  }
  const phone = `+91${rawPhone.slice(-10)}`;
  const preferredDate = requiredText(req.body?.preferredDate, 'Preferred date', 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
    throw new HttpError(400, 'Choose a valid date.');
  }
  const preferredTime = requiredText(req.body?.preferredTime, 'Preferred time', 30);
  const meetingType = ['showroom_visit', 'video_call', 'phone_call'].includes(req.body?.meetingType)
    ? req.body.meetingType
    : 'phone_call';
  const company = typeof req.body?.company === 'string' ? req.body.company.trim().slice(0, 160) : '';
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 500) : '';

  const meeting = await Meeting.create({
    ...(req.user ? { user: req.user._id } : {}),
    name,
    phone,
    company,
    preferredDate,
    preferredTime,
    meetingType,
    notes,
  });

  res.status(201).json({
    meetingId: meeting.id,
    reference: `MTG-${String(meeting.id).slice(-6).toUpperCase()}`,
    preferredDate: meeting.preferredDate,
    preferredTime: meeting.preferredTime,
    meetingType: meeting.meetingType,
    status: meeting.status,
  });
}));

router.get('/meetings', requireRoles('staff', 'admin'), asyncRoute(async (req, res) => {
  const items = await Meeting.find({}).sort({ preferredDate: 1, createdAt: -1 }).limit(100).lean();
  res.json(items.map((item) => ({ ...item, reference: `MTG-${String(item._id).slice(-6).toUpperCase()}` })));
}));

export default router;
