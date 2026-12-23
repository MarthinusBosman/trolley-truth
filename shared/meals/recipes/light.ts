/** Soups, lunchbox, breakfast, braai sides. Written for this site. */
import type { Recipe } from "../types.ts";
import { r } from "./read.ts";

export const LIGHT: Recipe[] = [
  // ---- soups
  r("butternut-soup", "Butternut soup", "soup", "veg", 5, 45, "butternut 1.5, potato 1, onion 1, garlic 2, curry-powder 1tsp, stock-veg 2, milk 200ml, bread 5, oil 1tbsp", [
    "Fry the onion and garlic with the curry powder in the oil.",
    "Add peeled butternut and potato chunks, the stock cubes and 1 litre of water. Boil for 25 minutes until soft.",
    "Mash or blend until smooth. Stir in the milk and heat it without boiling.",
    "Serve with toast.",
  ]),
  r("vegetable-soup", "Thick vegetable and barley soup", "soup", "veg", 6, 90, "soup-mix 250g, carrot 3, potato 3, onion 1, cabbage 300g, tomato-tin 1, stock-veg 2, bread 6, oil 1tbsp", [
    "Rinse the soup mix. Fry the onion in the oil in a big pot.",
    "Add the soup mix, stock cubes and 2.5 litres of water. Simmer for 45 minutes.",
    "Add the grated carrots, potato cubes, shredded cabbage and tomatoes. Cook for 35 minutes until thick.",
    "Serve with bread. It is better the next day.",
  ]),
  r("lentil-tomato-soup", "Lentil and tomato soup", "soup", "beans", 5, 40, "red-lentils 250g, tomato-tin 1, onion 1, carrot 2, garlic 3, cumin 2tsp, stock-veg 2, bread 5, oil 1tbsp", [
    "Fry the onion, grated carrots and garlic in the oil. Add the cumin.",
    "Add the rinsed lentils, tomatoes, stock cubes and 1.5 litres of water. Simmer for 25 minutes.",
    "Mash it a little, taste for salt and serve with bread.",
  ]),
  r("split-pea-soup", "Pea soup with viennas", "soup", "pork", 6, 90, "split-peas 400g, onion 1, carrot 2, potato 2, viennas 5, stock-chicken 1, bread 6, oil 1tbsp", [
    "Fry the onion in the oil. Add the rinsed peas and 2 litres of water and simmer for 50 minutes.",
    "Add the carrots and potatoes in small cubes and the stock cube. Cook for 25 minutes until the peas fall apart.",
    "Slice the viennas in and heat for 5 minutes. Serve with bread.",
  ]),
  r("chicken-corn-soup", "Chicken and sweetcorn soup", "soup", "chicken", 4, 25, "chicken-fillet 300g, corn-cream 2, stock-chicken 2, garlic 2, eggs 2, corn-flour 1.5tbsp, soy-sauce 1tbsp, spring-onion 3", [
    "Boil 1 litre of water with the stock cubes and garlic. Add the chicken in tiny cubes and simmer for 6 minutes.",
    "Add the sweetcorn and soy sauce. Mix the corn flour with a little water, stir it in and cook until thick.",
    "Pour in the beaten eggs in a thin stream while you stir. Top with spring onion.",
  ]),
  r("beef-bean-soup", "Bean and beef soup", "soup", "beef", 6, 150, "sugar-beans 400g, stew-beef 500g, onion 2, carrot 3, potato 2, tomato-paste 50g, stock-beef 2, vinegar 1tbsp, bread 6, oil 1tbsp", [
    "Brown the meat and onions in the oil in a big pot. Add the soaked beans and 2.5 litres of water.",
    "Simmer for 90 minutes until the beans are soft.",
    "Add the carrots, potatoes, tomato paste and stock cubes and cook for 40 minutes.",
    "Take the meat off the bones, mash some of the beans, add the vinegar and serve with bread.",
  ], { ahead: "Soak the beans overnight." }),
  r("potato-soup", "Potato and onion soup", "soup", "veg", 4, 35, "potato 6, onion 2, garlic 2, milk 400ml, stock-veg 2, cheddar 60g, margarine 30g, bread 4", [
    "Fry the onions slowly in the margarine without browning them. Add the garlic.",
    "Add the potato cubes, stock cubes and 800 ml of water. Boil for 20 minutes.",
    "Mash until thick, stir in the milk and heat. Serve with grated cheese and toast.",
  ]),
  r("cabbage-bean-soup", "Cabbage and white bean soup", "soup", "beans", 5, 45, "cabbage 500g, butter-beans 1, carrot 2, onion 1, tomato-tin 1, garlic 3, stock-veg 2, mixed-herbs 1tsp, bread 5, oil 2tbsp", [
    "Fry the onion, carrots and garlic in the oil.",
    "Add the shredded cabbage, tomatoes, stock cubes, herbs and 1.5 litres of water. Simmer for 25 minutes.",
    "Add the drained beans for 5 minutes. Serve with bread.",
  ]),

  // ---- lunchbox
  r("egg-mayo-sandwich", "Egg mayonnaise sandwiches", "lunchbox", "eggs", 4, 15, "eggs 6, mayonnaise 4tbsp, mustard 1tsp, bread 8, lettuce 60g", [
    "Boil the eggs for 9 minutes and cool them in cold water.",
    "Mash them with the mayonnaise, mustard, salt and pepper.",
    "Make 4 sandwiches with the lettuce. Keep them cold.",
  ]),
  r("tuna-mayo-sandwich", "Tuna mayonnaise sandwiches", "lunchbox", "fish", 4, 10, "tuna 1, mayonnaise 4tbsp, corn-tin 0.5, bread 8, cucumber 0.25", [
    "Drain the tuna and the corn and mix them with the mayonnaise and pepper.",
    "Make 4 sandwiches with thin slices of cucumber.",
  ]),
  r("chicken-mayo-sandwich", "Chicken mayonnaise sandwiches", "lunchbox", "chicken", 4, 25, "chicken-fillet 250g, mayonnaise 4tbsp, stock-chicken 1, bread 8, lettuce 60g", [
    "Simmer the chicken in water with the stock cube for 12 to 15 minutes until done. Let it cool and shred it finely.",
    "Mix with the mayonnaise and pepper.",
    "Make 4 sandwiches with lettuce. Keep them cold.",
  ]),
  r("tuna-pasta-salad", "Tuna pasta salad", "lunchbox", "fish", 4, 20, "macaroni 250g, tuna 1, corn-tin 1, green-pepper 0.5, mayonnaise 5tbsp, yoghurt 3tbsp", [
    "Boil the pasta, drain and rinse it cold.",
    "Mix with the drained tuna, drained corn, diced pepper, mayonnaise and yoghurt.",
    "Season well. It keeps for two days in the fridge.",
  ]),
  r("cheese-tomato-toastie", "Toasted cheese and tomato", "lunchbox", "cheese", 4, 15, "bread 8, cheddar 160g, tomato 2, margarine 30g, chutney 2tbsp", [
    "Butter the outsides of the bread. Fill with cheese, tomato and a little chutney.",
    "Toast in a pan over medium heat for 3 minutes a side until the cheese melts.",
  ]),
  r("mince-jaffles", "Mince and bean jaffles", "lunchbox", "beef", 4, 30, "mince 250g, baked-beans 1, onion 1, curry-powder 1tsp, bread 12, margarine 40g, oil 1tbsp", [
    "Fry the onion with the curry powder and mince until brown.",
    "Add the beans and boil until thick. Let it cool a little.",
    "Butter the bread on the outside, fill and toast in a jaffle iron or a pan. Makes 6.",
  ]),
  r("cheese-muffins", "Cheese and corn muffins", "lunchbox", "cheese", 6, 35, "flour 250g, baking-powder 1tbsp, cheddar 120g, corn-tin 1, eggs 2, milk 200ml, oil 60ml, paprika 0.5tsp", [
    "Heat the oven to 190 °C and oil a muffin tin.",
    "Mix the flour, baking powder, paprika, a pinch of salt and the grated cheese.",
    "Beat the eggs, milk and oil, add the drained corn and stir into the flour. Leave it lumpy.",
    "Bake 12 muffins for 20 minutes. Two make a lunch.",
  ]),
  r("chickpea-couscous-salad", "Couscous and chickpea salad", "lunchbox", "beans", 4, 15, "couscous 250g, chickpeas 1, cucumber 0.5, tomato 2, feta 80g, lemon 1, parsley 10g, oil 2tbsp", [
    "Pour 300 ml of boiling water over the couscous, cover for 5 minutes and fluff with a fork.",
    "Add the drained chickpeas, diced cucumber and tomato, crumbled feta and parsley.",
    "Dress with lemon juice, oil, salt and pepper.",
  ]),
  r("ham-cheese-wraps", "Ham and cheese wraps", "lunchbox", "pork", 4, 10, "wraps 4, ham 150g, cheddar 80g, lettuce 60g, mayonnaise 2tbsp, tomato 1", [
    "Spread the wraps with mayonnaise. Add ham, grated cheese, lettuce and thin slices of tomato.",
    "Roll up tightly, cut in half and pack them cold.",
  ]),
  r("peanut-noodles", "Cold peanut noodles", "lunchbox", "veg", 3, 15, "noodles-2min 4, peanut-butter 4tbsp, soy-sauce 2tbsp, vinegar 1tbsp, sugar 1tsp, carrot 2, cucumber 0.5", [
    "Cook the noodles without the flavour sachets. Rinse with cold water.",
    "Mix the peanut butter, soy sauce, vinegar and sugar with a few spoons of hot water.",
    "Toss with the noodles, grated carrot and cucumber sticks.",
  ]),

  // ---- breakfast
  r("oats-banana", "Oats with banana and peanut butter", "breakfast", "veg", 4, 10, "oats 200g, milk 500ml, banana 2, peanut-butter 2tbsp, cinnamon 0.5tsp, sugar 1tbsp", [
    "Boil the oats in 500 ml of water and the milk with a pinch of salt for 5 minutes, stirring.",
    "Serve with sliced banana, a little peanut butter, cinnamon and sugar.",
  ]),
  r("flapjacks", "Flapjacks", "breakfast", "eggs", 4, 25, "flour 250g, baking-powder 1tbsp, sugar 2tbsp, eggs 2, milk 300ml, oil 2tbsp, honey 2tbsp", [
    "Mix the flour, baking powder, sugar and a pinch of salt. Beat the eggs, milk and oil and stir them in.",
    "Drop spoonfuls in a lightly oiled pan. Turn when bubbles burst on top.",
    "Serve warm with honey.",
  ]),
  r("french-toast", "French toast", "breakfast", "eggs", 4, 15, "bread 8, eggs 4, milk 150ml, cinnamon 0.5tsp, sugar 2tbsp, margarine 30g", [
    "Beat the eggs with the milk and a pinch of salt.",
    "Dip the bread in the egg and fry it in the margarine until golden on both sides.",
    "Sprinkle with cinnamon and sugar.",
  ]),
  r("scrambled-egg-beans", "Scrambled egg and beans on toast", "breakfast", "eggs", 4, 15, "eggs 6, milk 60ml, baked-beans 1, bread 8, margarine 40g", [
    "Heat the beans. Toast the bread.",
    "Beat the eggs with the milk and salt. Stir them slowly in half the margarine over low heat until just set.",
    "Spread the toast and serve with the eggs and beans.",
  ]),
  r("mieliepap-breakfast", "Soft mealie meal porridge", "breakfast", "veg", 4, 25, "maize-meal 150g, milk 400ml, sugar 3tbsp, margarine 20g", [
    "Mix the maize meal with 2 cups of cold water. Stir it into 2 cups of boiling water with a pinch of salt.",
    "Cook on low heat for 20 minutes, stirring often.",
    "Serve with milk, sugar and a little margarine.",
  ]),
  r("avo-egg-toast", "Avocado and egg on toast", "breakfast", "eggs", 2, 12, "avocado 1, eggs 2, bread 4, lemon 0.5, chilli-flakes 0.25tsp, oil 1tbsp", [
    "Toast the bread. Mash the avocado with lemon juice and salt.",
    "Fry the eggs in the oil.",
    "Spread the avocado, put the eggs on top and sprinkle with chilli.",
  ]),

  // ---- sides and braai
  r("potato-salad", "Potato salad", "side", "veg", 6, 35, "potato 7, eggs 3, mayonnaise 150g, onion 0.5, mustard 1tsp, gherkins 60g", [
    "Boil the potatoes in their skins until just soft. Peel and cut them into cubes while warm.",
    "Boil the eggs for 9 minutes, cool and chop them.",
    "Mix the mayonnaise, mustard, finely chopped onion and gherkins. Fold in the potatoes and eggs.",
  ]),
  r("coleslaw", "Coleslaw", "side", "veg", 6, 15, "cabbage 500g, carrot 3, mayonnaise 100g, vinegar 1tbsp, sugar 2tsp", [
    "Shred the cabbage finely and grate the carrots.",
    "Mix the mayonnaise, vinegar and sugar with salt and pepper.",
    "Toss and leave for 10 minutes before you serve it.",
  ]),
  r("three-bean-salad", "Bean salad", "side", "beans", 6, 15, "bean-mix 1, butter-beans 1, green-beans 200g, onion 0.5, green-pepper 0.5, vinegar 60ml, sugar 3tbsp, oil 3tbsp", [
    "Boil the green beans for 5 minutes and cool them. Drain the tins.",
    "Heat the vinegar and sugar until it melts. Add the oil, salt and pepper.",
    "Mix with all the beans and the finely chopped onion and pepper. It gets better overnight.",
  ]),
  r("braaibroodjies", "Braaibroodjies", "side", "cheese", 6, 25, "bread 12, cheddar 200g, tomato 3, onion 1, chutney 4tbsp, margarine 50g", [
    "Spread the bread with margarine on the outside and chutney on the inside.",
    "Fill with cheese, tomato and thin onion rings. Season with salt and pepper.",
    "Braai in a closed grid over gentle coals, turning often, until golden and melted.",
  ]),
  r("roosterkoek", "Roosterkoek", "side", "veg", 6, 100, "flour 500g, yeast 1, sugar 1tbsp, margarine 30g", [
    "Mix the flour, yeast, sugar and a teaspoon of salt. Add 300 ml of warm water and knead for 10 minutes until smooth.",
    "Let it rise for 45 minutes. Shape 12 flat cakes, flour them and let them rise for 20 minutes.",
    "Bake on the grid over mild coals for about 15 minutes, turning often. They are done when they sound hollow.",
    "Eat hot with margarine.",
  ]),
  r("braai-mealies", "Mealies with chilli butter", "side", "veg", 4, 25, "mealies 4, margarine 40g, chilli-flakes 0.5tsp, lemon 0.5", [
    "Boil the mealies for 10 minutes.",
    "Mix the margarine with chilli, lemon juice and salt.",
    "Brown the mealies on the grid and brush them with the butter.",
  ]),
  r("creamed-spinach", "Creamed spinach", "side", "veg", 4, 20, "spinach 500g, onion 1, margarine 20g, flour 1.5tbsp, milk 200ml, cheddar 40g", [
    "Fry the onion in the margarine. Add the chopped spinach and cook until most of the water is gone.",
    "Sprinkle the flour over, stir, and add the milk slowly until creamy.",
    "Stir in the cheese and season well.",
  ]),
  r("soetpatats", "Sticky sweet potatoes", "side", "veg", 6, 45, "sweet-potato 4, sugar 80g, margarine 40g, cinnamon 1tsp, lemon 0.5", [
    "Peel the sweet potatoes and cut them into thick slices.",
    "Put them in a wide pot with the sugar, margarine, cinnamon, lemon juice, a pinch of salt and a cup of water.",
    "Cook with the lid on for 20 minutes, then without it for 15 minutes until the sauce is sticky.",
  ]),
  r("pampoenkoekies", "Pumpkin fritters", "side", "veg", 6, 35, "pumpkin 500g, flour 120g, baking-powder 2tsp, eggs 1, sugar 3tbsp, cinnamon 1tsp, oil 80ml", [
    "Boil the pumpkin until soft, drain it very well and mash it.",
    "Mix with the flour, baking powder, egg and a pinch of salt.",
    "Fry spoonfuls in shallow oil until golden on both sides.",
    "Sprinkle with cinnamon and sugar while hot.",
  ]),
  r("beetroot-salad", "Fresh beetroot salad", "side", "veg", 6, 60, "beetroot 6, onion 1, vinegar 100ml, sugar 4tbsp", [
    "Boil the beetroot in their skins for about 45 minutes until soft. Slip off the skins and slice or grate them.",
    "Heat the vinegar and sugar with 50 ml of water until the sugar melts.",
    "Pour it over the beetroot and sliced onion. Serve cold. It keeps for a week.",
  ]),
  r("yellow-rice", "Yellow rice with raisins", "side", "veg", 6, 25, "rice 400g, turmeric 1tsp, cinnamon 0.5tsp, raisins 60g, sugar 1tbsp, margarine 20g", [
    "Boil the rice in salted water with the turmeric, cinnamon, sugar and raisins until soft.",
    "Drain if you need to, and fork in the margarine.",
  ]),
  r("tomato-onion-sous", "Sheba (tomato and onion sous)", "side", "veg", 6, 25, "tomato 6, onion 2, chilli 1, garlic 2, sugar 2tsp, vinegar 1tsp, oil 2tbsp", [
    "Fry the onions slowly in the oil until soft. Add the garlic and chilli.",
    "Add the chopped tomatoes, sugar, vinegar and salt.",
    "Simmer for 15 minutes until thick. Good with pap, wors or bread.",
  ]),
];
