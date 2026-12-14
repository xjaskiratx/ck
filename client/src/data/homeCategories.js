// Homepage "Shop by Category" tiles, taken from catelog.chamanknit.in/category-grid.php (Dec 2026).
// `subcategory` must match the catalogue filter value exactly. `img` is the category's uploaded
// cover photo where one exists, otherwise the photo the old site shows for that category.
// The paths below are the old site's; every picture is now served from this site:
// - category covers (/uploads/categories/…): 400px copies in public/category_covers;
// - product photos (/uploads/products/<id>/<hash>_th.webp): the product's own 400px copy in
//   public/product_images/thumbs (made by scripts/make-product-thumbs.py), with the 640px photo as `full`
//   so a missing small copy falls back to it.
const SOURCE = 'https://catelog.chamanknit.in';
const OLD_PRODUCT_TH = /^\/uploads\/products\/(\d+)\/([0-9a-f]+)_th\.webp$/;

function cover(path) {
  if (path.startsWith('/uploads/categories/')) return { img: `/category_covers/${path.split('/').pop()}` };
  const photo = OLD_PRODUCT_TH.exec(path);
  if (photo) return { img: `/product_images/thumbs/${photo[1]}_${photo[2]}.webp`, full: `/product_images/${photo[1]}_${photo[2]}.webp` };
  return { img: SOURCE + path };
}

const tile = (title, subcategory, path) => ({ title, subcategory: subcategory || title, ...cover(path) });

export const HOME_CATEGORIES = {
  men: [
    tile("Men Pullover", null, "/uploads/categories/cat161_d5cd1de527.webp"),
    tile("Men Sweater", null, "/uploads/products/1773/f09b66527d97adf8_th.webp"),
    tile("Men Sweat", null, "/uploads/categories/cat30_9497f10cd8.webp"),
    tile("Men Hoodie", null, "/uploads/products/1785/ee02901aa1561242_th.webp"),
    tile("Men Leather Jacket", null, "/uploads/categories/cat165_749057f820.webp"),
  ],
  women: [
    tile("Women Cardigan", null, "/uploads/categories/cat168_2a12cc4527.webp"),
    tile("Ladies Kurti Set", null, "/uploads/categories/cat149_c6502ba5da.webp"),
    tile("Ladies Blazer", null, "/uploads/products/2012/2a37ffb0eca15acd_th.webp"),
    tile("Women Co-ord Set", "Women Co-Ord Set", "/uploads/categories/cat91_2e8d2ce442.webp"),
    tile("Ladies Sweat Shirt", null, "/uploads/products/2331/f90349a6da6f9b4e_th.webp"),
    tile("Ladies Farsi Suit", null, "/uploads/categories/cat171_8998dce8ca.webp"),
    tile("Ladies Jacket", null, "/uploads/products/1990/58290b0d483bd274_th.webp"),
    tile("Women Top", null, "/uploads/categories/cat78_8709fb46f3.webp"),
    tile("Women S/L", "Women S/l", "/uploads/products/1464/291a55457d0f8f29_th.webp"),
    tile("Ladies Cord Set", null, "/uploads/products/2321/98a1c6a2bbf5569a_th.webp"),
    tile("Ladies Short Coat", null, "/uploads/products/2337/2b04030e3c2725bf_th.webp"),
    tile("Ladies Track Suit", null, "/uploads/products/2326/4989f072d9c070dd_th.webp"),
    tile("Women Hood", null, "/uploads/products/1529/c1c5f9c95d13f47d_th.webp"),
    tile("Women Sweat Shirt", null, "/uploads/categories/cat77_629c6bc476.webp"),
    tile("Women Short Coat", null, "/uploads/categories/cat167_4b90b6dcf6.webp"),
  ],
  kids: [
    tile("Kids Polyfill Suit", null, "/uploads/products/2412/6c98008a08abd055_th.webp"),
    tile("Kids Woolen Suit", null, "/uploads/products/1635/508227c23e6b8268_th.webp"),
    tile("Boys Woolen Top", null, "/uploads/products/1605/e5b369bc15d3ed4b_th.webp"),
    tile("Girlish Top", null, "/uploads/products/2340/8009021bad50ad9d_th.webp"),
    tile("Three Pcs Suit", null, "/uploads/products/2070/db8eb38246bc19d4_th.webp"),
    tile("Boys Basket Suit", null, "/uploads/products/2385/78e3dfcb1220fdf5_th.webp"),
    tile("Fur Suit", null, "/uploads/products/2037/57e4063f581baddf_th.webp"),
    tile("Boys Top", null, "/uploads/products/2348/0e7f2c2337bfd1b9_th.webp"),
    tile("Boys Track Suit", null, "/uploads/products/1511/0cf4ede2a86d9862_th.webp"),
    tile("Two Pcs Suit", null, "/uploads/products/2048/80d256780c729448_th.webp"),
    tile("Girlish Coat", null, "/uploads/products/2394/0d26c71c2d55432c_th.webp"),
    tile("Sleeping Bag", null, "/uploads/products/2055/699f22f8aa8d353e_th.webp"),
    tile("Galas Suit", null, "/uploads/products/2044/da62e1b79e9ef171_th.webp"),
    tile("Boys Hood", null, "/uploads/products/2158/6242d9e3118ee66f_th.webp"),
    tile("Girlish Cord Set", null, "/uploads/products/2430/b4292871f9360e90_th.webp"),
    tile("Boys Pant-Suit", null, "/uploads/products/2350/2ef22e75f4034f0f_th.webp"),
    tile("Baby New Born Set", null, "/uploads/products/2416/e9cc4e5e63c10428_th.webp"),
    tile("Boys Pant Suit", null, "/uploads/products/2426/bd6ceed7efa11cc7_th.webp"),
    tile("Boys Sweat", null, "/uploads/products/2159/d2860c621d49d726_th.webp"),
    tile("Blankets", null, "/uploads/products/2021/0d5670872d2b3433_th.webp"),
    tile("Girlish Frock Suit", null, "/uploads/products/2427/1d624ddf59c3c741_th.webp"),
    tile("Girlish Night Suit", null, "/uploads/products/2397/76b85997f8acb4da_th.webp"),
    tile("Girlish Track Suit", null, "/uploads/products/2163/7873d5803dc12936_th.webp"),
    tile("Kids Skivi", null, "/uploads/products/2300/3d50ac210b376782_th.webp"),
    tile("Boys Jacket", null, "/uploads/products/2269/cb4989cb64d47445_th.webp"),
    tile("Girlish Jacket", null, "/uploads/products/2266/47455fdfa888a127_th.webp"),
    tile("Baby Suit", null, "/uploads/products/2417/4c4f14826a94e95b_th.webp"),
  ],
};
