export type ProductCategory =
  | 'Oils'
  | 'Honey Jars'
  | 'Sweet & Dry Fruit'
  | 'Podi Varieties'
  | 'Traditional Rice'
  | 'Aval & Combos';

export interface ProductItem {
  id?: number;
  slug: string;
  name: string;
  category: ProductCategory;
  price_cents: number;
  original_price_cents?: number | null;
  pack_size?: string;
  image_url: string;
  description: string;
}

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    slug: 'groundnut-oil',
    name: 'Groundnut Oil',
    category: 'Oils',
    price_cents: 0,
    pack_size: 'Confirm pack size',
    image_url: '/images/img-02.jpeg',
    description: 'Traditional groundnut oil pressed for rich everyday Tamil cooking flavour.',
  },
  {
    slug: 'honey-amla',
    name: 'Honey Amla',
    category: 'Honey Jars',
    price_cents: 10000,
    pack_size: 'Small jar (Big jar Rs. 300 — confirm)',
    image_url: '/images/img-01.jpeg',
    description: 'Fresh hill amla soaked in pure Kalvarayan honey for daily wellness.',
  },
  {
    slug: 'honey-jackfruit',
    name: 'Honey Jackfruit',
    category: 'Honey Jars',
    price_cents: 10000,
    pack_size: 'Jar (confirm)',
    image_url: '/images/img-03.jpeg',
    description: 'Ripe hill jackfruit preserved in natural honey with traditional sweet taste.',
  },
  {
    slug: 'dry-fruit-mix',
    name: 'Dry Fruit Mix',
    category: 'Sweet & Dry Fruit',
    price_cents: 10000,
    pack_size: 'Jar (confirm)',
    image_url: '/images/img-04.jpeg',
    description: 'Wholesome roasted dry fruits blended for snacking, dessert and gifting.',
  },
  {
    slug: 'royal-gulkand',
    name: 'Royal Gulkand',
    category: 'Sweet & Dry Fruit',
    price_cents: 10000,
    pack_size: 'Jar (confirm)',
    image_url: '/images/img-07.jpeg',
    description: 'Slow-crafted fragrant rose petal preserve made in small batches.',
  },
  {
    slug: 'special-round-jar',
    name: 'Special Round Jar',
    category: 'Sweet & Dry Fruit',
    price_cents: 10000,
    pack_size: 'Name & price to confirm',
    image_url: '/images/img-05.jpeg',
    description: 'Small batch Kalvarayan Hills preserve — confirm exact name and ingredients.',
  },
  {
    slug: 'rasam-podi',
    name: 'Rasam Podi',
    category: 'Podi Varieties',
    price_cents: 6500,
    pack_size: 'Pouch (confirm)',
    image_url: '/images/img-11.jpeg',
    description: 'Aromatic homemade rasam spice powder with roasted hill pepper and jeera.',
  },
  {
    slug: 'kollu-podi',
    name: 'Kollu Podi',
    category: 'Podi Varieties',
    price_cents: 0,
    pack_size: 'Confirm price',
    image_url: '/images/img-09.jpeg',
    description: 'Traditional roasted horse gram podi packed with homely flavour.',
  },
  {
    slug: 'red-rice',
    name: 'Red Rice',
    category: 'Traditional Rice',
    price_cents: 12000,
    pack_size: 'Pouch (confirm)',
    image_url: '/images/img-08.jpeg',
    description: 'Unpolished heirloom red rice suited for hearty everyday Tamil meals.',
  },
  {
    slug: 'black-rice',
    name: 'Black Rice',
    category: 'Traditional Rice',
    price_cents: 13000,
    pack_size: 'Pouch (confirm)',
    image_url: '/images/img-06.jpeg',
    description: 'Traditional Kavuni black rice rich in natural goodness for pongal and meals.',
  },
  {
    slug: 'aval',
    name: 'Aval',
    category: 'Aval & Combos',
    price_cents: 4000,
    pack_size: 'Pouch (confirm)',
    image_url: '/images/img-10.jpeg',
    description: 'Quick traditional breakfast aval prepared with honest small batch packing.',
  },
];
