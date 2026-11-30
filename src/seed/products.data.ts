// Sample catalogue for development. Brands are fictional and prices are in SR
// (Saudi riyal), kept inside the API's own limits (price 1-20000, discount <= price).

// Placeholder images; swap for real product photos whenever you have them.
const img = (label: string) =>
  `https://placehold.co/800x800.png?text=${encodeURIComponent(label).replace(/%20/g, '+')}`;

export const SEED_CATEGORY = {
  name: 'Electronics',
  image: img('Electronics'),
};

// Extra categories (no products yet; add some from the admin API).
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
    ratingsAverage: 4.5,
    ratingsQuantity: 212,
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
    ratingsAverage: 4.6,
    ratingsQuantity: 98,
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
    ratingsAverage: 4.4,
    ratingsQuantity: 341,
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
    ratingsAverage: 4.2,
    ratingsQuantity: 187,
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
    ratingsAverage: 4.3,
    ratingsQuantity: 124,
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
    ratingsAverage: 4.1,
    ratingsQuantity: 256,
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
    ratingsAverage: 4.7,
    ratingsQuantity: 76,
  }),
  product('Mechanical Keyboard', {
    title: 'Zentra Mechanical Gaming Keyboard',
    description:
      'Full-size mechanical keyboard with hot-swappable switches, per-key RGB lighting and a detachable USB-C cable.',
    quantity: 45,
    price: 249,
    colors: ['Black', 'White'],
    brand: 'Zentra',
    ratingsAverage: 4.5,
    ratingsQuantity: 163,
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
    ratingsAverage: 4.0,
    ratingsQuantity: 402,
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
    ratingsAverage: 4.3,
    ratingsQuantity: 289,
  }),
];
