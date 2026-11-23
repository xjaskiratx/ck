export const CATEGORIES = [
  { id: 'men', name: 'MEN' },
  { id: 'women', name: 'WOMEN' },
  { id: 'kids', name: 'KIDS' }
];

export const PRODUCTS = [
  // MEN (6 Products)
  {
    id: 'prod-1',
    title: 'Milano Cable-Knit Crewneck',
    desc: '100% Extra-fine Merino Wool, 7-gauge textured cable twist.',
    img: '/men1.webp',
    category: 'men',
    comp: '100% Extra-fine Merino Wool',
    gauge: '7 Gauge Heavy Knit',
    moq: '50 pcs',
    lead: '14 Days'
  },
  {
    id: 'prod-2',
    title: 'Heritage Textured Pullover',
    desc: 'Combed Scottish wool with heavyweight waffle rib structure.',
    img: '/men2.webp',
    category: 'men',
    comp: '85% Scottish Wool, 15% Silk',
    gauge: '10 Gauge Medium Waffle',
    moq: '40 pcs',
    lead: '18 Days'
  },
  {
    id: 'prod-3',
    title: 'Ribbed Minimalist Zip Cardigan',
    desc: 'Fine wool & mulberry silk blend with antique brass two-way zip.',
    img: '/men3.webp',
    category: 'men',
    comp: '70% Fine Wool, 30% Mulberry Silk',
    gauge: '12 Gauge Fine Rib',
    moq: '45 pcs',
    lead: '14 Days'
  },
  {
    id: 'prod-4',
    title: 'Cashmere Blend Mockneck',
    desc: 'Super-soft 14-gauge seamless knit for tailored luxury layering.',
    img: '/men4.webp',
    category: 'men',
    comp: '50% Mongolian Cashmere, 50% Wool',
    gauge: '14 Gauge Ultra-soft',
    moq: '35 pcs',
    lead: '21 Days'
  },
  {
    id: 'prod-13',
    title: 'High-Gauge Merino Turtleneck',
    desc: 'Seamless tubular knit with ribbed foldover neck and cuffs.',
    img: '/model-man.jpg',
    category: 'men',
    comp: '100% Extrafine Australian Merino',
    gauge: '14 Gauge Fine Knit',
    moq: '40 pcs',
    lead: '14 Days'
  },
  {
    id: 'prod-14',
    title: 'Textured Fisherman Rib Cardigan',
    desc: 'Heavyweight ribbed cardigan with natural horn buttons.',
    img: '/men1.webp',
    category: 'men',
    comp: '80% Lambswool, 20% Recycled Poly',
    gauge: '5 Gauge Chunky Fisherman',
    moq: '50 pcs',
    lead: '16 Days'
  },

  // WOMEN (6 Products)
  {
    id: 'prod-5',
    title: 'Royal Embroidered Kurta Tunic',
    desc: 'Hand-embroidered silk-velvet blend with ornate artisanal cuffs.',
    img: '/model-woman.jpg',
    category: 'women',
    comp: 'Silk-Velvet Blend',
    gauge: 'Handcrafted Artisanal',
    moq: '30 pcs',
    lead: '21 Days'
  },
  {
    id: 'prod-6',
    title: 'Cashmere Ribbed Knit Wrap',
    desc: 'Grade-A Mongolian cashmere with featherweight ribbed drape.',
    img: '/model-rack.jpg',
    category: 'women',
    comp: '100% Grade-A Mongolian Cashmere',
    gauge: '16 Gauge Featherweight',
    moq: '35 pcs',
    lead: '18 Days'
  },
  {
    id: 'prod-7',
    title: 'Artisanal Woven Knit Overlay',
    desc: 'Fine merino wool blend with subtle dual-tone yarn accents.',
    img: '/men3.webp',
    category: 'women',
    comp: '75% Fine Merino, 25% Viscose',
    gauge: '12 Gauge Custom Weave',
    moq: '40 pcs',
    lead: '14 Days'
  },
  {
    id: 'prod-8',
    title: 'Milano Ribbed Knit Tunic',
    desc: 'Structured knit silhouette with elegant fluted hemline.',
    img: '/men4.webp',
    category: 'women',
    comp: '80% Wool, 20% Spun Silk',
    gauge: '12 Gauge Structured Rib',
    moq: '35 pcs',
    lead: '18 Days'
  },
  {
    id: 'prod-15',
    title: 'Fine Cashmere Drape Cardigan',
    desc: 'Relaxed fluid drop-shoulder cardigan in spun cashmere yarn.',
    img: '/model-woman.jpg',
    category: 'women',
    comp: '100% Inner Mongolian Cashmere',
    gauge: '16 Gauge Ultra-Fine',
    moq: '30 pcs',
    lead: '18 Days'
  },
  {
    id: 'prod-16',
    title: 'Relaxed Bouclé Knit Pullover',
    desc: 'Soft looped bouclé yarn structure with ribbed boatneck collar.',
    img: '/model-rack.jpg',
    category: 'women',
    comp: '65% Alpaca Wool, 35% Silk',
    gauge: '7 Gauge Bouclé Texture',
    moq: '35 pcs',
    lead: '15 Days'
  },

  // KIDS (6 Products)
  {
    id: 'prod-9',
    title: 'Junior Nordic Cable Jumper',
    desc: 'Hypoallergenic cotton-wool blend with heritage cable twist.',
    img: '/model-boy.jpg',
    category: 'kids',
    comp: '70% Combed Cotton, 30% Merino',
    gauge: '7 Gauge Soft Twist',
    moq: '60 pcs',
    lead: '12 Days'
  },
  {
    id: 'prod-10',
    title: 'Blush Embroidered Cardigan',
    desc: 'Soft organic wool knit with delicate tonal floral motifs.',
    img: '/model-girl.jpg',
    category: 'kids',
    comp: '100% Organic Soft Wool',
    gauge: '10 Gauge Fine Knit',
    moq: '50 pcs',
    lead: '14 Days'
  },
  {
    id: 'prod-11',
    title: 'Ribbed Daily Crewneck',
    desc: 'Double-stitched combed cotton for breathable daily wear.',
    img: '/men3.webp',
    category: 'kids',
    comp: '100% Ring-Spun Combed Cotton',
    gauge: '12 Gauge Rib Knit',
    moq: '80 pcs',
    lead: '10 Days'
  },
  {
    id: 'prod-12',
    title: 'Cozy Zip Knit Jacket',
    desc: 'Thermal lined chunky knit with soft ribbed cuffs.',
    img: '/men4.webp',
    category: 'kids',
    comp: 'Cotton-Fleece Lined Knit',
    gauge: '7 Gauge Outer',
    moq: '50 pcs',
    lead: '14 Days'
  },
  {
    id: 'prod-17',
    title: 'Warm Knit Hooded Zip Cardigan',
    desc: 'Plush interior hood lining with soft ribbed waistband.',
    img: '/model-boy.jpg',
    category: 'kids',
    comp: '100% Breathable Organic Cotton',
    gauge: '10 Gauge Soft Loop',
    moq: '60 pcs',
    lead: '12 Days'
  },
  {
    id: 'prod-18',
    title: 'Chunky Ribbed Winter Pullover',
    desc: 'Heavyweight insulating rib knit with scratch-free neck guard.',
    img: '/model-girl.jpg',
    category: 'kids',
    comp: '80% Merino Wool, 20% Soft Nylon',
    gauge: '7 Gauge Heavy Rib',
    moq: '50 pcs',
    lead: '14 Days'
  }
];

export const BRANDS = [
  'ZARA',
  'MASSIMO DUTTI',
  'COS',
  'MANGO',
  'TOMMY HILFIGER',
  'RALPH LAUREN',
  'ARKET',
  'REISS',
  'TED BAKER',
  'H&M'
];
