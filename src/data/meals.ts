export type Aisle = 'Meat' | 'Fridge' | 'Produce' | 'Freezer' | 'Pantry'

export interface Ingredient {
  qty: number
  unit: string // g, ml, tbsp, tsp, scoop, '' (each), can, jar, pouch...
  item: string
  aisle: Aisle
  note?: string
}

export interface Recipe {
  id: string
  name: string
  kcal: number
  protein: number
  tag: string // method
  time: string
  dishes: string
  ingredients: Ingredient[]
  steps: string[]
  tip?: string
}

export const TARGET = { kcal: 3000, protein: 180 }

/* ---------------- Breakfast smoothies (1 serve) — rotate weekly ---------------- */

export const SMOOTHIES: Recipe[] = [
  {
    id: 'sm-pb',
    name: 'PB Banana Oat',
    kcal: 1020,
    protein: 66,
    tag: 'Blender',
    time: '3 min',
    dishes: 'Blender jug',
    ingredients: [
      { qty: 400, unit: 'ml', item: 'full cream milk', aisle: 'Fridge' },
      { qty: 1.5, unit: 'scoop', item: 'vanilla whey', aisle: 'Pantry' },
      { qty: 60, unit: 'g', item: 'rolled oats', aisle: 'Pantry' },
      { qty: 1, unit: '', item: 'banana', aisle: 'Produce', note: 'frozen = thicker' },
      { qty: 30, unit: 'g', item: 'peanut butter', aisle: 'Pantry', note: '≈1½ tbsp' },
      { qty: 1, unit: 'tbsp', item: 'honey', aisle: 'Pantry' },
      { qty: 5, unit: 'g', item: 'creatine', aisle: 'Pantry' },
    ],
    steps: [
      'Milk in first — it blends smoother.',
      "Tip in this week's dry bag (oats, whey, creatine).",
      'Add banana, peanut butter, honey and a handful of ice.',
      'Blend 45–60 sec until the oats disappear.',
      'Rinse the jug straight away: warm water + drop of detergent, blend 10 sec, done.',
    ],
  },
  {
    id: 'sm-mocha',
    name: 'Mocha',
    kcal: 1000,
    protein: 64,
    tag: 'Blender',
    time: '3 min',
    dishes: 'Blender jug',
    ingredients: [
      { qty: 350, unit: 'ml', item: 'full cream milk', aisle: 'Fridge' },
      { qty: 1, unit: 'tsp', item: 'instant coffee', aisle: 'Pantry', note: 'or 1 espresso shot' },
      { qty: 1.5, unit: 'scoop', item: 'chocolate whey', aisle: 'Pantry', note: 'vanilla + 1 extra tbsp cocoa works' },
      { qty: 60, unit: 'g', item: 'rolled oats', aisle: 'Pantry' },
      { qty: 1, unit: '', item: 'banana', aisle: 'Produce', note: 'frozen' },
      { qty: 30, unit: 'g', item: 'peanut butter', aisle: 'Pantry' },
      { qty: 1, unit: 'tbsp', item: 'cocoa powder', aisle: 'Pantry' },
      { qty: 1, unit: 'tbsp', item: 'honey', aisle: 'Pantry' },
      { qty: 5, unit: 'g', item: 'creatine', aisle: 'Pantry' },
    ],
    steps: [
      'Milk + coffee into the jug.',
      'Tip in the dry bag (oats, whey, cocoa, creatine).',
      'Add banana, peanut butter, honey and ice.',
      'Blend 45–60 sec. Rinse the jug straight away.',
    ],
  },
  {
    id: 'sm-berry',
    name: 'Berry Yoghurt',
    kcal: 1010,
    protein: 63,
    tag: 'Blender',
    time: '3 min',
    dishes: 'Blender jug',
    ingredients: [
      { qty: 300, unit: 'ml', item: 'full cream milk', aisle: 'Fridge' },
      { qty: 170, unit: 'g', item: 'Greek yoghurt', aisle: 'Fridge' },
      { qty: 1, unit: 'scoop', item: 'vanilla whey', aisle: 'Pantry' },
      { qty: 60, unit: 'g', item: 'rolled oats', aisle: 'Pantry' },
      { qty: 150, unit: 'g', item: 'frozen mixed berries', aisle: 'Freezer' },
      { qty: 30, unit: 'g', item: 'almond butter', aisle: 'Pantry', note: 'or peanut butter' },
      { qty: 1, unit: 'tbsp', item: 'honey', aisle: 'Pantry' },
      { qty: 5, unit: 'g', item: 'creatine', aisle: 'Pantry' },
    ],
    steps: [
      'Milk and yoghurt into the jug.',
      'Tip in the dry bag (oats, whey, creatine).',
      'Add frozen berries, almond butter, honey.',
      'Blend 60 sec (frozen berries need the extra time). Rinse jug.',
    ],
  },
  {
    id: 'sm-mango',
    name: 'Mango Cashew',
    kcal: 1000,
    protein: 62,
    tag: 'Blender',
    time: '3 min',
    dishes: 'Blender jug',
    ingredients: [
      { qty: 350, unit: 'ml', item: 'full cream milk', aisle: 'Fridge' },
      { qty: 1.5, unit: 'scoop', item: 'vanilla whey', aisle: 'Pantry' },
      { qty: 60, unit: 'g', item: 'rolled oats', aisle: 'Pantry' },
      { qty: 150, unit: 'g', item: 'frozen mango', aisle: 'Freezer' },
      { qty: 1, unit: '', item: 'banana', aisle: 'Produce' },
      { qty: 30, unit: 'g', item: 'raw cashews', aisle: 'Pantry' },
      { qty: 5, unit: 'g', item: 'creatine', aisle: 'Pantry' },
    ],
    steps: [
      'Milk into the jug.',
      'Tip in the dry bag (oats, whey, cashews, creatine) — bag the cashews too.',
      'Add frozen mango and banana.',
      'Blend 60 sec until the cashews are smooth. Rinse jug.',
    ],
  },
]

/* ---------------- Weekend batch cook (makes 5) — rotate weekly ---------------- */

const RICE: Ingredient = { qty: 5, unit: 'pouch', item: 'microwave rice (250 g)', aisle: 'Pantry', note: 'heat on the day — no pot, no old rice' }

export const BATCHES: Recipe[] = [
  {
    id: 'bc-butter',
    name: 'Slow Cooker Butter Chicken',
    kcal: 860,
    protein: 60,
    tag: 'Slow cooker',
    time: '10 min prep · 6 h low',
    dishes: 'Slow cooker, knife, board',
    ingredients: [
      { qty: 1.25, unit: 'kg', item: 'chicken thigh fillets (skinless)', aisle: 'Meat' },
      { qty: 1, unit: 'jar', item: 'butter chicken simmer sauce (~485 g)', aisle: 'Pantry' },
      { qty: 1, unit: '', item: 'brown onion', aisle: 'Produce' },
      { qty: 2, unit: 'tsp', item: 'crushed garlic (jar)', aisle: 'Pantry' },
      { qty: 100, unit: 'g', item: 'Greek yoghurt', aisle: 'Fridge' },
      RICE,
    ],
    steps: [
      'Roughly dice the onion straight into the slow cooker.',
      'Add chicken thighs whole, garlic and the jar of sauce. Stir to coat.',
      'Lid on — LOW 6 h or HIGH 3½ h.',
      'Break the chicken up in the pot with two forks. Stir through the yoghurt.',
      'Portion into 5 containers. 3 in the fridge, 2 in the freezer.',
      'To eat: rice pouch 90 sec, reheat a portion 2–3 min.',
    ],
  },
  {
    id: 'bc-burrito',
    name: 'Beef Burrito Bowls',
    kcal: 880,
    protein: 59,
    tag: 'One pan',
    time: '25 min',
    dishes: '1 frypan, knife, board',
    ingredients: [
      { qty: 1, unit: 'kg', item: 'lean beef mince (4-star)', aisle: 'Meat' },
      { qty: 1, unit: '', item: 'brown onion', aisle: 'Produce' },
      { qty: 1, unit: 'sachet', item: 'taco seasoning', aisle: 'Pantry' },
      { qty: 1, unit: 'can', item: 'black beans (400 g)', aisle: 'Pantry' },
      { qty: 1, unit: 'can', item: 'corn kernels (420 g)', aisle: 'Pantry' },
      { qty: 1, unit: 'can', item: 'diced tomatoes (400 g)', aisle: 'Pantry' },
      { qty: 100, unit: 'g', item: 'grated tasty cheese', aisle: 'Fridge' },
      { qty: 5, unit: 'pouch', item: 'Mexican or plain microwave rice (250 g)', aisle: 'Pantry' },
      { qty: 1, unit: 'jar', item: 'salsa (to serve)', aisle: 'Pantry' },
    ],
    steps: [
      'Big frypan, high heat, splash of oil. Dice onion, cook 3 min.',
      'Add mince, break it up, brown 6–8 min.',
      'Add taco seasoning + ½ cup water, drained beans, drained corn, tomatoes.',
      'Simmer 10 min until thick.',
      'Portion into 5 containers, cheese on top. 3 fridge, 2 freezer.',
      'To eat: rice pouch + reheat, salsa on top.',
    ],
  },
  {
    id: 'bc-honeysoy',
    name: 'Honey Soy Chicken Tray Bake',
    kcal: 830,
    protein: 62,
    tag: 'Oven tray',
    time: '10 min prep · 35 min bake',
    dishes: '1 lined tray, 1 mug',
    ingredients: [
      { qty: 1.25, unit: 'kg', item: 'chicken thigh fillets (skinless)', aisle: 'Meat' },
      { qty: 500, unit: 'g', item: 'broccoli florets', aisle: 'Produce' },
      { qty: 1, unit: '', item: 'red onion', aisle: 'Produce' },
      { qty: 80, unit: 'ml', item: 'soy sauce', aisle: 'Pantry' },
      { qty: 3, unit: 'tbsp', item: 'honey', aisle: 'Pantry' },
      { qty: 1, unit: 'tbsp', item: 'sesame oil', aisle: 'Pantry' },
      { qty: 2, unit: 'tsp', item: 'crushed garlic (jar)', aisle: 'Pantry' },
      { qty: 1, unit: 'tsp', item: 'crushed ginger (jar)', aisle: 'Pantry' },
      RICE,
    ],
    steps: [
      'Oven 200 °C fan. Line a big tray with baking paper — that’s your cleanup sorted.',
      'Stir soy, honey, sesame oil, garlic and ginger in a mug.',
      'Chicken + onion wedges on the tray, pour over half the sauce, toss with your hands. Bake 20 min.',
      'Add broccoli, pour over the rest of the sauce. Bake 15 min until sticky and cooked through.',
      'Portion into 5 containers. Bin the paper. 3 fridge, 2 freezer.',
      'To eat: rice pouch + reheat.',
    ],
  },
  {
    id: 'bc-ragu',
    name: 'Slow Cooker Beef Ragu',
    kcal: 865,
    protein: 62,
    tag: 'Slow cooker',
    time: '15 min prep · 8 h low',
    dishes: 'Slow cooker, 1 pot, board',
    ingredients: [
      { qty: 1.2, unit: 'kg', item: 'beef chuck steak', aisle: 'Meat' },
      { qty: 700, unit: 'g', item: 'passata (1 bottle)', aisle: 'Pantry' },
      { qty: 1, unit: '', item: 'brown onion', aisle: 'Produce' },
      { qty: 2, unit: '', item: 'carrots', aisle: 'Produce' },
      { qty: 2, unit: 'tbsp', item: 'tomato paste', aisle: 'Pantry' },
      { qty: 2, unit: 'tsp', item: 'crushed garlic (jar)', aisle: 'Pantry' },
      { qty: 1, unit: '', item: 'beef stock cube', aisle: 'Pantry' },
      { qty: 2, unit: 'tsp', item: 'dried Italian herbs', aisle: 'Pantry' },
      { qty: 500, unit: 'g', item: 'dry pasta (rigatoni / penne)', aisle: 'Pantry' },
    ],
    steps: [
      'Dice onion and carrots (or grate the carrots) into the slow cooker.',
      'Add the chuck in whole pieces, passata, paste, garlic, crumbled stock cube, herbs, salt and pepper. Stir.',
      'Lid on — LOW 8 h or HIGH 5 h, until it falls apart.',
      'Shred the beef in the pot with two forks.',
      'Cook pasta 1 min under packet time, drain, tip straight into the slow cooker and stir.',
      'Portion into 5 containers. 3 fridge, 2 freezer.',
    ],
  },
  {
    id: 'bc-greek',
    name: 'Greek Lemon Chicken & Potatoes',
    kcal: 760,
    protein: 62,
    tag: 'Oven trays',
    time: '10 min prep · 45 min bake',
    dishes: '2 lined trays',
    ingredients: [
      { qty: 1.25, unit: 'kg', item: 'chicken thigh fillets (skinless)', aisle: 'Meat' },
      { qty: 1.5, unit: 'kg', item: 'baby potatoes', aisle: 'Produce' },
      { qty: 1, unit: '', item: 'lemon', aisle: 'Produce' },
      { qty: 3, unit: 'tbsp', item: 'olive oil', aisle: 'Pantry' },
      { qty: 2, unit: 'tsp', item: 'crushed garlic (jar)', aisle: 'Pantry' },
      { qty: 2, unit: 'tsp', item: 'dried oregano', aisle: 'Pantry' },
      { qty: 150, unit: 'g', item: 'feta', aisle: 'Fridge' },
      { qty: 1, unit: 'tub', item: 'tzatziki (200 g)', aisle: 'Fridge' },
    ],
    steps: [
      'Oven 200 °C fan. Line 2 trays with baking paper.',
      'Halve potatoes onto tray 1, toss with 1 tbsp oil and salt. In the oven for a 15 min head start.',
      'Chicken onto tray 2 with the rest of the oil, lemon juice, garlic, oregano, salt and pepper. Toss with your hands.',
      'Chicken in with the potatoes for 30 min.',
      'Portion chicken + potatoes into 5 containers, crumble feta over. 3 fridge, 2 freezer.',
      'To eat: reheat, tzatziki on the side.',
    ],
  },
  {
    id: 'bc-massaman',
    name: 'Slow Cooker Beef Massaman',
    kcal: 950,
    protein: 59,
    tag: 'Slow cooker',
    time: '10 min prep · 8 h low',
    dishes: 'Slow cooker, knife, board',
    ingredients: [
      { qty: 1.2, unit: 'kg', item: 'beef chuck steak (big chunks)', aisle: 'Meat' },
      { qty: 1, unit: 'can', item: 'light coconut milk (400 ml)', aisle: 'Pantry' },
      { qty: 0.5, unit: 'jar', item: 'massaman curry paste (~100 g)', aisle: 'Pantry' },
      { qty: 1, unit: '', item: 'brown onion', aisle: 'Produce' },
      { qty: 1, unit: 'tbsp', item: 'fish sauce', aisle: 'Pantry' },
      { qty: 1, unit: 'tbsp', item: 'brown sugar', aisle: 'Pantry' },
      { qty: 30, unit: 'g', item: 'roasted peanuts', aisle: 'Pantry' },
      RICE,
    ],
    steps: [
      'Onion wedges into the slow cooker.',
      'Pour in the coconut milk, stir through the curry paste, fish sauce and sugar.',
      'Add the beef and stir. Lid on — LOW 8 h or HIGH 5 h.',
      'Portion into 5 containers. 3 fridge, 2 freezer.',
      'To eat: rice pouch + reheat, peanuts on top.',
    ],
  },
]

export const DINNER = {
  kcal: 950,
  protein: 50,
  lines: [
    'Big palm-plus of meat or fish (~250 g raw)',
    '1–2 fists of carbs (rice, potato, pasta, wraps)',
    'Veg — whatever’s on the plate',
    'Glass of full cream milk if the day’s been light (+200 kcal)',
  ],
}

export const PREP_TIPS = [
  'Sunday: make 7 zip bags of the smoothie dry mix (oats + whey + creatine, plus any cocoa/nuts).',
  'Batch cook → 5 portions. Fridge 3, freezer 2.',
  'Move a frozen portion to the fridge the night before.',
  'Leftover dinner? Eat that instead and keep the batch portion for later.',
]

export const ADJUST_RULES = [
  'Weight flat 2 weeks → +200 kcal (add 30 g oats + 1 tbsp nut butter to the smoothie).',
  'Waist growing faster than weight → drop that extra 200.',
  'Run days → add ~300 kcal (glass of milk + bigger dinner).',
]
