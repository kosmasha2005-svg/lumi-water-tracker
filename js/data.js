// Static content: drinks, wardrobe, themes, achievements.

export const DRINKS = [
  { id: 'water', name: 'Water', color: '#40BCFF', label: '#00A4FF', ring: '#A9E1FF', solid: true },
  { id: 'coffee', name: 'Coffee', color: '#764B2A', ring: '#D0B49E', solid: true },
  { id: 'tea', name: 'Tea', color: '#4ED75B', ring: '#AFEDB5', solid: true },
  { id: 'juice', name: 'Juice', color: '#FF9A2E', ring: '#FFD2A1' },
  { id: 'milk', name: 'Milk', color: '#7FA7D6', ring: '#C5D7ED' },
  { id: 'smoothie', name: 'Smoothie', color: '#D45FA8', ring: '#ECB7D8' },
  { id: 'compote', name: 'Compote', color: '#E04B5F', ring: '#F1AEB7' },
  { id: 'uzvar', name: 'Uzvar', color: '#B9803A', ring: '#E0C6A6' },
  { id: 'coconut', name: 'Coconut water', color: '#6FAE4B', ring: '#BEDBAE' },
  { id: 'energy', name: 'Energy drink', color: '#7C5CE6', ring: '#C4B6F4' },
  { id: 'champagne', name: 'Champagne', color: '#D9A92A', ring: '#EED89F' },
  { id: 'broth', name: 'Broth', color: '#CF8C3F', ring: '#E9CBA9' },
];

// Not in the main grid: shown in "Recent" by default and found by search.
export const EXTRA_DRINKS = [
  { id: 'matcha', name: 'Matcha', color: '#A9CF45', ring: '#D8E9AB' },
  { id: 'cocoa', name: 'Cocoa', color: '#A58269', ring: '#D7C7BC' },
  { id: 'kefir', name: 'Kefir', color: '#40566F', ring: '#A9B3BE' },
  { id: 'lemonade', name: 'Lemonade', color: '#F2C230', ring: '#F9E4A2' },
  { id: 'latte', name: 'Matcha latte', color: '#9CC26A', ring: '#D2E4BC' },
];

export const CUSTOM_COLORS = [
  ['#5CBFCF', '#BEE5EC'], ['#E58B6B', '#F5D1C4'], ['#8E7CC3', '#D2CBE7'],
  ['#5FA98A', '#BFDDD0'], ['#D98AB0', '#F0D0DF'],
];

// lock: { days } = unlocked by a goal streak of that length, { premium } = by Premium.
export const WARDROBE = {
  color: [
    { id: 'ice', name: 'Ice blue', img: 'c-ice' },
    { id: 'cloud', name: 'Cloud', img: 'c-cloud' },
    { id: 'aqua', name: 'Aqua', img: 'c-aqua', lock: { days: 3 } },
    { id: 'mist', name: 'Mist blue', img: 'c-mist', lock: { premium: true } },
    { id: 'pearl', name: 'Pearl', img: 'c-pearl', lock: { days: 14 } },
    { id: 'dawn', name: 'Dawn', img: 'c-dawn', lock: { premium: true } },
  ],
  hat: [
    { id: 'beanie', name: 'Beanie', img: 'hat-beanie', big: 'hat-beanie-lg' },
    { id: 'panama', name: 'Panama', img: 'hat-panama' },
    { id: 'cloud', name: 'Cloud', img: 'hat-cloud', big: 'hat-cloud-lg', lock: { days: 7 } },
    { id: 'hood', name: 'Hood', img: 'hat-hood', lock: { premium: true } },
    { id: 'crown', name: 'Crown', img: 'hat-crown', lock: { days: 30 } },
    { id: 'beret', name: 'Beret', img: 'hat-beret', lock: { premium: true } },
  ],
  glasses: [
    { id: null, name: 'No glasses', img: 'glasses-none' },
    { id: 'round', name: 'Round', img: 'glasses-round', big: 'glasses-round-lg' },
    { id: 'sun', name: 'Sunglasses', img: 'glasses-sun', lock: { premium: true } },
  ],
  clothes: [],
};

export const WARDROBE_TABS = [
  ['color', 'Color'], ['hat', 'Hats'], ['glasses', 'Glasses'], ['clothes', 'Clothes'],
];
export const ITEM_KIND = { color: 'Color', hat: 'Hat', glasses: 'Glasses' };

export const THEMES = [['light', 'Light'], ['mint', 'Mint'], ['dawn', 'Dawn']];

export const PLANS = {
  month: { name: 'Month', adj: 'Monthly', price: '$2.99', per: 'month' },
  year: { name: 'Year', adj: 'Yearly', price: '$19.99', per: 'year' },
};
