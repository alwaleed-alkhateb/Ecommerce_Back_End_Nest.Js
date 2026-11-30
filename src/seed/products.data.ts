// Sample catalogue for development. Brands are fictional and prices are in SR
// (Saudi riyal), kept inside the API's own limits (price 1-20000, discount <= price).

// Placeholder images; swap for real product photos whenever you have them.
const img = (label: string) =>
  `https://placehold.co/800x800.png?text=${encodeURIComponent(label).replace(/%20/g, '+')}`;

export const SEED_CATEGORY = {
  name: 'Electronics',
  image: img('Electronics'),
};

// Extra categories (each gets its own products below).
export const SEED_EXTRA_CATEGORIES = [
  'Clothes',
  'Home & Kitchen',
  'Sports',
].map((name) => ({ name, image: img(name) }));

export const SEED_BRANDS = [
  'Voltix',
  'Nexora',
  'Auralis',
  'Pixelon',
  'Zentra',
].map((name) => ({ name, image: img(name) }));

export interface SeedProduct {
  title: string;
  description: string;
  quantity: number;
  imageCover: string;
  images: string[];
  price: number;
  priceAfterDiscount?: number;
  colors: string[];
  brand: string; // a name from SEED_BRANDS
  category?: string; // a category name; defaults to Electronics
  ratingsAverage: number;
  ratingsQuantity: number;
}

function product(
  label: string,
  rest: Omit<SeedProduct, 'imageCover' | 'images'>,
): SeedProduct {
  return {
    ...rest,
    imageCover: img(label),
    images: [img(`${label} 2`), img(`${label} 3`)],
  };
}

export const SEED_PRODUCTS: SeedProduct[] = [
  product('Smartphone', {
    title: 'Nexora X5 Smartphone 128GB',
    description:
      '6.5-inch AMOLED display, 50MP triple camera, 5000mAh battery with fast charging and 5G support.',
    quantity: 40,
    price: 1499,
    priceAfterDiscount: 1299,
    colors: ['Black', 'Blue', 'Silver'],
    brand: 'Nexora',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Laptop', {
    title: 'Pixelon Book 14 Laptop',
    description:
      '14-inch Full HD laptop with a 12-core processor, 16GB RAM and 512GB SSD. Light enough to carry all day.',
    quantity: 15,
    price: 3499,
    priceAfterDiscount: 3199,
    colors: ['Silver', 'Space Gray'],
    brand: 'Pixelon',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Headphones', {
    title: 'Auralis Wireless Noise-Cancelling Headphones',
    description:
      'Over-ear Bluetooth headphones with active noise cancelling and up to 40 hours of battery life.',
    quantity: 60,
    price: 449,
    priceAfterDiscount: 379,
    colors: ['Black', 'White', 'Navy'],
    brand: 'Auralis',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Smartwatch', {
    title: 'Zentra Smartwatch S2',
    description:
      'AMOLED smartwatch with heart-rate and sleep tracking, GPS, 5ATM water resistance and a 10-day battery.',
    quantity: 55,
    price: 349,
    priceAfterDiscount: 299,
    colors: ['Black', 'Rose Gold'],
    brand: 'Zentra',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Tablet', {
    title: 'Nexora Tab 10 Tablet',
    description:
      '10.4-inch tablet with a sharp 2K display, quad speakers, 64GB storage and all-day battery for work and play.',
    quantity: 30,
    price: 1099,
    priceAfterDiscount: 949,
    colors: ['Graphite', 'Silver'],
    brand: 'Nexora',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Bluetooth Speaker', {
    title: 'Voltix Portable Bluetooth Speaker',
    description:
      'Compact waterproof speaker with deep bass, 12 hours of playtime and a built-in microphone for calls.',
    quantity: 80,
    price: 179,
    priceAfterDiscount: 139,
    colors: ['Black', 'Red', 'Teal'],
    brand: 'Voltix',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('4K Monitor', {
    title: 'Pixelon 27-inch 4K Monitor',
    description:
      '27-inch IPS 4K UHD monitor with 99% sRGB colour, HDR support and a height-adjustable stand.',
    quantity: 20,
    price: 1399,
    priceAfterDiscount: 1199,
    colors: ['Black'],
    brand: 'Pixelon',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Mechanical Keyboard', {
    title: 'Zentra Mechanical Gaming Keyboard',
    description:
      'Full-size mechanical keyboard with hot-swappable switches, per-key RGB lighting and a detachable USB-C cable.',
    quantity: 45,
    price: 249,
    colors: ['Black', 'White'],
    brand: 'Zentra',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Wireless Mouse', {
    title: 'Voltix Wireless Ergonomic Mouse',
    description:
      'Ergonomic wireless mouse with adjustable DPI, silent clicks and up to 18 months on a single battery.',
    quantity: 120,
    price: 79,
    priceAfterDiscount: 65,
    colors: ['Black', 'Gray'],
    brand: 'Voltix',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Power Bank', {
    title: 'Voltix 20000mAh Power Bank',
    description:
      '20000mAh power bank with 22.5W fast charging, two USB-A ports and one USB-C port, for phones and tablets.',
    quantity: 100,
    price: 119,
    priceAfterDiscount: 99,
    colors: ['Black', 'Blue'],
    brand: 'Voltix',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Cotton T-Shirt', {
    category: 'Clothes',
    title: 'Zentra Classic Cotton T-Shirt',
    description:
      'Soft 100% cotton crew-neck t-shirt with a relaxed fit that holds its shape wash after wash.',
    quantity: 200,
    price: 59,
    priceAfterDiscount: 49,
    colors: ['White', 'Black', 'Navy'],
    brand: 'Zentra',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Denim Jeans', {
    category: 'Clothes',
    title: 'Nexora Slim Fit Denim Jeans',
    description:
      'Stretch denim jeans with a slim fit, five pockets and a mid-rise waist for everyday comfort.',
    quantity: 90,
    price: 189,
    priceAfterDiscount: 159,
    colors: ['Indigo', 'Black'],
    brand: 'Nexora',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Hoodie', {
    category: 'Clothes',
    title: 'Voltix Fleece Pullover Hoodie',
    description:
      'Warm brushed-fleece hoodie with a kangaroo pocket and adjustable drawstring hood.',
    quantity: 110,
    price: 149,
    priceAfterDiscount: 119,
    colors: ['Gray', 'Black', 'Maroon'],
    brand: 'Voltix',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Jacket', {
    category: 'Clothes',
    title: 'Auralis Water-Resistant Jacket',
    description:
      'Lightweight zip-up jacket with a water-resistant shell and zipped pockets for rainy days.',
    quantity: 60,
    price: 299,
    priceAfterDiscount: 249,
    colors: ['Olive', 'Black'],
    brand: 'Auralis',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Sneakers', {
    category: 'Clothes',
    title: 'Pixelon Casual Sneakers',
    description:
      'Breathable knit sneakers with a cushioned insole and a non-slip rubber sole.',
    quantity: 75,
    price: 229,
    colors: ['White', 'Gray'],
    brand: 'Pixelon',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Air Fryer', {
    category: 'Home & Kitchen',
    title: 'Zentra 5L Digital Air Fryer',
    description:
      '5-litre air fryer with 8 presets and a digital touch screen. Cook crispy meals with little oil.',
    quantity: 35,
    price: 399,
    priceAfterDiscount: 329,
    colors: ['Black'],
    brand: 'Zentra',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Coffee Maker', {
    category: 'Home & Kitchen',
    title: 'Nexora Drip Coffee Maker',
    description:
      '12-cup programmable coffee maker with a reusable filter and a keep-warm plate.',
    quantity: 40,
    price: 199,
    priceAfterDiscount: 169,
    colors: ['Black', 'Silver'],
    brand: 'Nexora',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Blender', {
    category: 'Home & Kitchen',
    title: 'Voltix 1000W Countertop Blender',
    description:
      '1000W blender with a 1.5L jug and six stainless-steel blades for smoothies and sauces.',
    quantity: 50,
    price: 249,
    priceAfterDiscount: 209,
    colors: ['Black', 'Red'],
    brand: 'Voltix',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Cookware Set', {
    category: 'Home & Kitchen',
    title: 'Auralis 10-Piece Non-Stick Cookware Set',
    description:
      'Ten-piece non-stick cookware set with pots, pans and lids, suitable for all hob types.',
    quantity: 25,
    price: 449,
    priceAfterDiscount: 379,
    colors: ['Black', 'Gray'],
    brand: 'Auralis',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Vacuum Cleaner', {
    category: 'Home & Kitchen',
    title: 'Pixelon Cordless Stick Vacuum',
    description:
      'Cordless stick vacuum with strong suction, a HEPA filter and up to 40 minutes of runtime.',
    quantity: 30,
    price: 599,
    priceAfterDiscount: 499,
    colors: ['Blue', 'Gray'],
    brand: 'Pixelon',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Yoga Mat', {
    category: 'Sports',
    title: 'Auralis Non-Slip Yoga Mat',
    description:
      '6mm thick non-slip yoga mat with a carry strap, ideal for yoga, pilates and stretching.',
    quantity: 150,
    price: 89,
    priceAfterDiscount: 69,
    colors: ['Purple', 'Teal', 'Black'],
    brand: 'Auralis',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Dumbbell Set', {
    category: 'Sports',
    title: 'Voltix Adjustable Dumbbell Set',
    description:
      'Adjustable dumbbell set from 2kg to 20kg per hand with a secure locking system.',
    quantity: 40,
    price: 499,
    priceAfterDiscount: 429,
    colors: ['Black'],
    brand: 'Voltix',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Football', {
    category: 'Sports',
    title: 'Zentra Match Football Size 5',
    description:
      'Size 5 match football with a durable PU cover and a butyl bladder for lasting air retention.',
    quantity: 100,
    price: 99,
    priceAfterDiscount: 79,
    colors: ['White', 'Orange'],
    brand: 'Zentra',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Running Shoes', {
    category: 'Sports',
    title: 'Nexora Lightweight Running Shoes',
    description:
      'Lightweight running shoes with a responsive cushioned midsole and a breathable mesh upper.',
    quantity: 70,
    price: 279,
    priceAfterDiscount: 239,
    colors: ['Black', 'Blue', 'Red'],
    brand: 'Nexora',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
  product('Water Bottle', {
    category: 'Sports',
    title: 'Pixelon Insulated Water Bottle 1L',
    description:
      'Double-wall stainless-steel bottle that keeps drinks cold for 24 hours or hot for 12.',
    quantity: 180,
    price: 79,
    colors: ['Silver', 'Black', 'Green'],
    brand: 'Pixelon',
    ratingsAverage: 0,
    ratingsQuantity: 0,
  }),
];
