// Video testimonials: two site-hosted videos first, then the old catalogue site's list
// (catelog.chamanknit.in/testimonials.php) in its order, played from YouTube (Chaman Knit channel Shorts).
// `cover` is the 9:16 cover uploaded on the old site; without one, YouTube's own frame is used.
// Titles are the old site's card titles; generic "Customer" cards use the YouTube video title.
// Left out: Y2PTgnQ1vnU ("Kya karein jisse 1 customer 10 customers lekar aaye"), which YouTube reports as unavailable.
// 400px copies of the old site's covers (originals ~120 KB each; all 23 load once the row is near).
const OLD_SITE_COVERS = '/testimonial_covers/';
const sitePath = (path) => encodeURI('/' + path);

// Shown first (Dec 2026 wording doc). These two are not on YouTube, so they play from this site.
const SITE_VIDEOS = [
  ['3X Sale Ka Raaj', 'AQMTh8TPjD4Auy9WmoLW_5Su53TkVYEhgJuCcIYa3HmWF8cGzG4NBhRWWrxTrGz4_Nvtj_manHbxAqOG2AqGm41I.mp4', 'thumbnail/3X Sale Ka Raaj!-400.webp'],
  ['50–60 lakh ki bachat', 'AQPadjtoT1HbE-__r9XBAUNy4L2KwQX919OzFM2DgxNaQtILE49eoUSaUY3oqpZxvmLJ2FH5E4w6_rSmtPNLn74_9VDMevUqkhAmn8g.mp4', 'thumbnail/ChatGPT Image Sep 13, 2026, 10_22_11 AM-400.webp'],
].map(([title, video, poster]) => ({
  title,
  src: sitePath(`testimonial_videos/${video}`),
  poster: sitePath(poster),
}));

const YOUTUBE_VIDEOS = [
  ['Yhh1JWwsToQ', 'Customer Anek Choice ek', null],
  ['vYEO90ABuYE', 'Double profit deal jo banaye double kamaai', 'fb25_a8dd78a6e9.webp'],
  ['Ty-P1CIC3kg', '20+ Years of Trust | Loyal Customers', 'fb11_e77221b204.webp'],
  ['yVySa2_XIEQ', 'Real Customer Visit | Genuine Feedback', 'fb1_c94400292e.webp'],
  ['jElQo_IZrbA', 'Dilbagh customer ka Dilbagh review', 'fb34_963b289418.webp'],
  ['zqQTqBvbgG4', 'Being associated with us for 30 years, listen to what Mr Alok Shah Gangola has to say about us', null],
  ['t7ZqO59-elQ', 'New Customer Testimonials', 'fb3_a1fbf22268.webp'],
  ['U3s-NI94v3w', 'Kya aap bhi kamaana chahte ho 2X profit', 'fb29_01cd85df3e.webp'],
  ['xt7nprRQvzw', 'Customer Review from Rishikesh', 'fb20_c327038a84.webp'],
  ['JXZ2Qt6qSbw', 'A++ rating! Trust speaks louder than distance!', 'fb23_04a5552901.webp'],
  ['zwKXi-u-DX4', 'Hamare customers kya kehte hain?', 'fb6_ce284e5b40.webp'],
  ['LkUjnh16ye4', 'Customer ki smile hi hamari success', 'fb4_a76c7c8ec5.webp'],
  ['xImnWChbobM', 'Gaurav Ahuja', 'fb9_a9c9151f39.webp'],
  ['_BYzMrIakN8', 'Dukaan se showroom kaise banaen', 'fb18_fa5bde24d0.webp'],
  ['fSPnD2Erj6k', 'Aakhir kyu wholesalers yahi se maal lete hain?', 'fb5_90b1ee2510.webp'],
  ['sPn1axFvW7c', '1 se 3 shop tak ka safar', 'fb7_49e1941a46.webp'],
  ['ZJ-gc3AVhds', 'Aur aaj ek aur satisfied customer', 'fb8_99bc19147b.webp'],
  ['uvSk_vf4zls', '1 se 3 shop ka safar', 'fb24_e6f282e994.webp'],
  ['2BKO1194QAE', 'Every problem one solution', 'fb21_5217eae019.webp'],
  ['zm_Ioji84I4', 'Manufacturer ya Wholesaler – Kaun dega sabse sasta rate', null],
  ['Pev9Pf-UZQ0', 'First time aana hai kaise trust karein in par', null],
  ['8GM6KOfRWEE', 'Customer Review from Uttarakhand', null],
  ['6fHxX2QhuSU', 'Sunil Jain', 'fb16_0f54556433.webp'],
  ['Z0BKtINgk2M', 'Mr. Aanand Sharma', 'fb13_b67911e68f.webp'],
  ['0itpYvLbvtQ', 'Mr. Trilokchand Aggarwal', 'fb15_dcc32e4484.webp'],
  ['7gjC2o7rrnk', 'Sirf hum nahi kehte, hamare customers bhi kehte hain', 'fb22_dafbb58f78.webp'],
  ['40MHy2n2MlA', 'Review nahi, experience hai', 'fb19_6dec6478b9.webp'],
  ['lfvX06pRabM', 'Online Buyer Ka Honest Review', null],
  ['iByH4mabBWw', 'Deepak Jain', 'fb35_7826d3ca17.webp'],
].map(([youtubeId, title, cover]) => ({
  youtubeId,
  title,
  poster: cover ? OLD_SITE_COVERS + cover : `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
}));

export const TESTIMONIALS = [...SITE_VIDEOS, ...YOUTUBE_VIDEOS];
