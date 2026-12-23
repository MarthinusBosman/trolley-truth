/** Fish and meat-free suppers. Written for this site. */
import type { Recipe } from "../types.ts";
import { r } from "./read.ts";

export const MEATLESS: Recipe[] = [
  // ---- fish
  r("pap-pilchards", "Pilchard smoor on pap", "supper", "fish", 4, 40, "maize-meal 400g, pilchards 1, onion 2, green-pepper 1, tomato 2, curry-powder 2tsp, sugar 1tsp, oil 1tbsp", [
    "Make the pap: 1.2 litres of boiling salted water, maize meal in, lid on for 10 minutes, stir, steam for 25 minutes.",
    "Fry the onions and green pepper in the oil with the curry powder.",
    "Add the chopped tomatoes and sugar and cook for 10 minutes.",
    "Break the fish into big pieces and add it with its sauce. Heat for 5 minutes without stirring it to bits.",
  ]),
  r("pilchard-fishcakes", "Pilchard fishcakes", "supper", "fish", 4, 40, "pilchards 1, potato 4, onion 1, eggs 1, breadcrumbs 60g, parsley 10g, lemon 1, cabbage 300g, carrot 1, mayonnaise 3tbsp, oil 4tbsp", [
    "Boil the potatoes and mash them dry.",
    "Drain the fish well, take out the big bones if you like, and mix it with the mash, grated onion, egg and parsley.",
    "Shape 12 cakes, press them in the crumbs and fry them in the oil for 3 minutes a side.",
    "Serve with lemon and a slaw of cabbage, carrot and mayonnaise.",
  ]),
  r("pilchard-rice-curry", "Tinned fish curry", "supper", "fish", 4, 30, "pilchards 1, rice 300g, onion 1, tomato 2, potato 2, garlic 3, curry-powder 1.5tbsp, turmeric 0.5tsp, oil 2tbsp", [
    "Put the rice on. Cut the potatoes into small cubes so that they cook fast.",
    "Fry the onion, then the garlic and spices. Add the grated tomatoes, potatoes and a cup of water. Simmer for 12 minutes.",
    "Slide in the fish with its sauce and heat for 5 minutes with the lid on.",
    "Serve on the rice.",
  ]),
  r("pilchard-pasta", "Pilchard and chilli spaghetti", "supper", "fish", 4, 20, "pilchards 1, spaghetti 400g, onion 1, garlic 3, chilli-flakes 0.5tsp, tomato-paste 50g, parsley 10g, oil 2tbsp", [
    "Boil the spaghetti and keep a cup of the water.",
    "Fry the onion, garlic and chilli in the oil.",
    "Add the tomato paste and the sauce from the tin with some pasta water. Simmer for 3 minutes.",
    "Add the fish in pieces, then the spaghetti and chopped parsley.",
  ]),
  r("tuna-pasta-bake", "Tuna and sweetcorn pasta bake", "supper", "fish", 5, 50, "tuna 2, macaroni 400g, corn-cream 1, onion 1, margarine 30g, flour 3tbsp, milk 500ml, cheddar 120g, bread 2, paprika 0.5tsp", [
    "Boil the pasta until almost done. Heat the oven to 190 °C.",
    "Fry the onion in the margarine, stir in the flour, then add the milk slowly and stir until thick.",
    "Mix in the sweetcorn, drained tuna, half the cheese and the pasta. Put it in an oven dish.",
    "Top with crumbled bread, the rest of the cheese and the paprika. Bake for 25 minutes.",
  ]),
  r("tuna-corn-fritters", "Tuna and corn fritters", "supper", "fish", 4, 30, "tuna 1, corn-tin 1, flour 150g, baking-powder 1tsp, eggs 2, milk 100ml, onion 0.5, cabbage 250g, carrot 1, mayonnaise 3tbsp, oil 4tbsp", [
    "Mix the flour, baking powder and a little salt with the eggs and milk to a thick batter.",
    "Stir in the drained tuna, drained corn and grated onion.",
    "Fry big spoonfuls in the oil for 3 minutes a side until golden.",
    "Serve with cabbage and carrot slaw.",
  ]),
  r("hake-chips", "Oven hake and chips", "supper", "fish", 4, 45, "hake 600g, potato 6, flour 4tbsp, eggs 1, breadcrumbs 80g, lemon 1, peas 250g, mayonnaise 3tbsp, oil 4tbsp", [
    "Cut the potatoes into chips, toss with half the oil and salt and bake at 220 °C for 40 minutes. Turn them once.",
    "Thaw and dry the fish. Dip it in flour, then beaten egg, then crumbs.",
    "Put it on an oiled tray, sprinkle with the rest of the oil and bake for the last 20 minutes.",
    "Serve with peas, lemon and mayonnaise.",
  ]),
  r("cape-fish-curry", "Cape fish curry", "supper", "fish", 4, 40, "hake 600g, onion 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 1tsp, apricot-jam 1tbsp, vinegar 1tbsp, coconut-milk 1, rice 300g, oil 2tbsp", [
    "Fry the sliced onions until soft and golden. Add the garlic, ginger and spices.",
    "Add the coconut milk, jam and vinegar and simmer for 10 minutes.",
    "Lay thawed fish in the sauce, cover and cook gently for 10 minutes until it flakes.",
    "Serve on rice.",
  ]),
  r("tuna-fried-rice", "Tuna fried rice", "supper", "fish", 4, 30, "rice 300g, tuna 1, eggs 2, mixed-veg 300g, onion 1, garlic 2, soy-sauce 3tbsp, oil 2tbsp", [
    "Boil the rice, drain it and spread it out to cool. Rice from yesterday is even better.",
    "Scramble the eggs in a little oil and take them out.",
    "Fry the onion, garlic and vegetables on high heat. Add the rice and soy sauce and fry until hot.",
    "Stir in the drained tuna and the egg.",
  ]),

  // ---- beans and lentils
  r("umngqusho", "Umngqusho (samp and beans)", "supper", "beans", 6, 130, "samp 300g, sugar-beans 300g, onion 2, potato 3, stock-veg 2, margarine 40g, oil 1tbsp", [
    "Drain the soaked samp and beans, cover well with fresh water and boil gently for 90 minutes.",
    "Fry the onions in the oil until golden and add them with the potato cubes and stock cubes.",
    "Cook for 30 to 40 minutes more until soft and creamy. Stir so that it doesn't catch.",
    "Stir in the margarine and salt it at the end.",
  ], { ahead: "Soak the samp and beans overnight." }),
  r("sugar-bean-stew", "Sugar bean stew with pap", "supper", "beans", 5, 110, "sugar-beans 400g, maize-meal 450g, onion 2, carrot 2, green-pepper 1, tomato-onion 1, curry-powder 1tbsp, stock-veg 1, oil 2tbsp", [
    "Boil the soaked beans in fresh, unsalted water for about 75 minutes until soft.",
    "Fry the onions, green pepper and grated carrots in the oil with the curry powder.",
    "Add the tomato and onion mix, the stock cube and the beans with 2 cups of their water. Simmer for 25 minutes. Mash a few beans to thicken it.",
    "Make stiff pap in the meantime and serve together.",
  ], { ahead: "Soak the beans overnight." }),
  r("chakalaka-pap", "Home-made chakalaka with pap", "supper", "beans", 5, 45, "maize-meal 450g, onion 2, green-pepper 1, carrot 3, chilli 1, garlic 3, curry-powder 1tbsp, tomato-tin 1, baked-beans 1, oil 2tbsp", [
    "Make the pap: 1.35 litres of boiling salted water, maize meal in, lid on for 10 minutes, stir, steam for 25 minutes.",
    "Fry the onions, pepper and chilli in the oil. Add the garlic and curry powder.",
    "Add the grated carrots and tomatoes and cook for 12 minutes.",
    "Stir in the beans and heat through. It is good hot or cold.",
  ]),
  r("lentil-curry", "Red lentil curry", "supper", "beans", 4, 35, "red-lentils 300g, rice 300g, onion 1, garlic 4, ginger 1tbsp, curry-powder 1.5tbsp, turmeric 1tsp, tomato 2, coriander 15g, oil 2tbsp", [
    "Rinse the lentils. Fry the onion in the oil until golden.",
    "Add the garlic, ginger and spices, then the grated tomatoes.",
    "Add the lentils and 1 litre of water. Simmer for 20 minutes, stirring often, until thick.",
    "Salt it, add the coriander and serve on rice.",
  ]),
  r("lentil-bobotie", "Lentil bobotie", "supper", "beans", 5, 75, "lentils 350g, bread 2, milk 300ml, onion 2, curry-powder 2tbsp, turmeric 1tsp, chutney 4tbsp, raisins 50g, eggs 2, bay-leaves 3, rice 350g, oil 2tbsp", [
    "Boil the lentils for 30 minutes until soft and drain them well.",
    "Fry the onions with the curry powder and turmeric. Mix with the lentils, bread soaked in milk and squeezed out, chutney, raisins and salt.",
    "Press into an oven dish. Beat the eggs with the milk that is left (top up to 250 ml) and pour over. Add the bay leaves.",
    "Bake at 180 °C for 30 minutes until set. Serve with rice.",
  ]),
  r("lentil-patties", "Lentil burgers", "supper", "beans", 4, 55, "lentils 250g, breadcrumbs 60g, eggs 1, onion 1, carrot 1, cumin 1tsp, paprika 1tsp, garlic 2, rolls 4, tomato 1, lettuce 60g, mayonnaise 3tbsp, oil 3tbsp", [
    "Boil the lentils for 30 minutes until very soft. Drain well and mash half of them.",
    "Mix with the crumbs, egg, grated onion and carrot, garlic, spices and salt. Rest for 10 minutes.",
    "Shape 4 big patties and fry them for 4 minutes a side.",
    "Serve on rolls with lettuce, tomato and mayonnaise.",
  ]),
  r("chickpea-curry", "Chickpea and coconut curry", "supper", "beans", 4, 30, "chickpeas 2, coconut-milk 1, onion 1, garlic 3, ginger 1tbsp, curry-powder 1.5tbsp, tomato-tin 1, spinach 200g, rice 300g, oil 2tbsp", [
    "Fry the onion, then the garlic, ginger and curry powder.",
    "Add the tomatoes, coconut milk and drained chickpeas. Simmer for 15 minutes.",
    "Stir in the chopped spinach until it wilts.",
    "Serve on rice.",
  ]),
  r("butternut-chickpea-stew", "Butternut and chickpea stew", "supper", "beans", 4, 45, "butternut 1, chickpeas 1, onion 1, garlic 3, tomato-tin 1, cumin 2tsp, cinnamon 0.5tsp, paprika 1tsp, stock-veg 1, couscous 250g, oil 2tbsp", [
    "Fry the onion in the oil. Add the garlic and spices.",
    "Add peeled butternut cubes, tomatoes, stock cube and a cup of water. Simmer for 20 minutes.",
    "Add the drained chickpeas and cook for 10 minutes.",
    "Pour 300 ml of boiling water over the couscous, cover for 5 minutes and fluff it with a fork.",
  ]),
  r("bean-bunny", "Bean bunny chow", "supper", "beans", 4, 40, "sugar-beans-tin 2, bread-unsliced 1, potato 3, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 0.5tsp, carrot 1, vinegar 1tbsp, oil 2tbsp", [
    "Brown the onion in the oil. Add the garlic, ginger and spices.",
    "Add grated tomatoes, small potato cubes and 2 cups of water. Cook for 15 minutes.",
    "Add the drained beans and simmer for 10 minutes until the gravy is thick.",
    "Quarter the loaf, hollow it out and fill with curry. Serve with grated carrot in vinegar.",
  ]),
  r("butter-bean-tomato", "Butter beans in tomato on toast", "supper", "beans", 3, 20, "butter-beans 2, tomato-onion 1, garlic 3, paprika 1tsp, mixed-herbs 1tsp, spinach 150g, bread 6, oil 1tbsp", [
    "Fry the garlic and paprika in the oil for half a minute.",
    "Add the tomato and onion mix, herbs and drained beans. Simmer for 10 minutes.",
    "Stir in the chopped spinach until soft and serve on toast.",
  ]),
  r("bean-chilli-potato", "Baked potatoes with chilli beans", "supper", "beans", 4, 75, "potato 8, kidney-beans 1, baked-beans 1, onion 1, garlic 2, cumin 1tsp, chilli-flakes 0.5tsp, cheddar 80g, oil 1tbsp", [
    "Prick the potatoes and bake them at 200 °C for 60 to 70 minutes until soft.",
    "Fry the onion, garlic and spices. Add the drained kidney beans and the baked beans and simmer for 10 minutes.",
    "Cut the potatoes open, spoon the beans in and top with grated cheese.",
  ]),
  r("soya-mince-pap", "Soya mince and pap", "supper", "beans", 5, 40, "maize-meal 450g, soya-mince 200g, onion 1, carrot 2, green-pepper 1, tomato 2, oil 2tbsp", [
    "Make stiff pap with 1.35 litres of boiling salted water.",
    "Fry the onion, pepper and grated carrots in the oil. Add the tomatoes.",
    "Add the soya mince and the water that the packet asks for. Simmer for 12 minutes, stirring.",
  ], { tip: "Soya mince is made from soya, but many flavours are named after meat. Read the packet if you eat no animal products." }),
  r("soya-spaghetti", "Soya bolognese", "supper", "beans", 5, 30, "soya-mince 200g, spaghetti 450g, onion 1, carrot 2, garlic 2, tomato-tin 1, mixed-herbs 1tsp, oil 2tbsp", [
    "Boil the spaghetti.",
    "Fry the onion, grated carrots and garlic in the oil.",
    "Add the tomatoes, herbs, soya mince and 2.5 cups of water. Simmer for 12 minutes until thick.",
  ]),
  r("sweet-potato-bean-wraps", "Sweet potato and bean wraps", "supper", "beans", 4, 40, "sweet-potato 2, bean-mix 1, wraps 8, onion 1, cumin 2tsp, paprika 1tsp, yoghurt 150g, lettuce 80g, lemon 1, oil 2tbsp", [
    "Cut the sweet potatoes into small cubes. Roast them with the onion, oil and spices at 210 °C for 25 minutes.",
    "Add the drained beans for the last 5 minutes.",
    "Mix the yoghurt with lemon juice and salt.",
    "Fill warm wraps with lettuce, the vegetables and the sauce.",
  ]),
  r("lentil-stew-rice", "Lentil and vegetable stew on rice", "supper", "beans", 5, 50, "lentils 300g, mixed-veg 400g, potato 3, onion 1, tomato-paste 50g, stock-veg 2, mixed-herbs 1tsp, rice 350g, oil 1tbsp", [
    "Fry the onion in the oil. Add the lentils, potato cubes, tomato paste, stock cubes, herbs and 1.5 litres of water.",
    "Simmer for 30 minutes until the lentils are soft.",
    "Add the vegetables and cook for 8 minutes. It should be like a thick gravy.",
    "Serve on rice.",
  ]),

  // ---- vegetables, eggs and cheese
  r("pap-morogo", "Pap with spinach and peanut sauce", "supper", "veg", 4, 40, "maize-meal 400g, spinach 400g, onion 1, tomato 2, peanut-butter 4tbsp, chilli-flakes 0.5tsp, oil 1tbsp", [
    "Make stiff pap: 1.2 litres of boiling salted water, maize meal in, lid on for 10 minutes, stir, steam for 25 minutes.",
    "Fry the onion in the oil, add the tomatoes and chilli and cook until soft.",
    "Add the chopped spinach (or real morogo when you can get it) and let it wilt.",
    "Thin the peanut butter with half a cup of hot water, stir it in and cook for 5 minutes.",
  ]),
  r("phuthu-maas", "Phuthu and maas", "supper", "veg", 4, 40, "maize-meal 500g, maas 1000ml, margarine 20g", [
    "Boil 600 ml of water with a teaspoon of salt. Pour in the maize meal in one heap and make a hole in the middle with a spoon handle. Cover for 10 minutes on low heat.",
    "Stir with a fork until it makes crumbs. Cover and steam on the lowest heat for 20 to 25 minutes, forking it now and then. Fork in the margarine.",
    "Let it cool a little and serve with cold maas.",
  ]),
  r("mealie-meal-tart", "Pap tart with mushroom and cheese", "supper", "cheese", 6, 80, "maize-meal 400g, mushroom 250g, tomato-onion 1, onion 1, cream 250ml, cheddar 200g, garlic 2, mixed-herbs 1tsp, oil 1tbsp", [
    "Make stiff pap with 1.2 litres of water. Press half of it into an oiled oven dish.",
    "Fry the onion, garlic and mushrooms. Add the tomato and onion mix and herbs and simmer for 8 minutes.",
    "Spread half the sauce on the pap, then half the cheese. Repeat with the other half of the pap, sauce and cheese.",
    "Pour the cream over and bake at 180 °C for 35 minutes.",
  ]),
  r("creamy-samp-mushroom", "Creamy samp with mushrooms", "supper", "veg", 5, 110, "samp 450g, mushroom 300g, onion 1, garlic 3, stock-veg 2, cream 200ml, mixed-herbs 1tsp, margarine 30g", [
    "Boil the soaked samp in fresh water for about 90 minutes until soft. Drain most of the water.",
    "Fry the onion, mushrooms and garlic in the margarine until brown.",
    "Stir them into the samp with the crumbled stock cubes, herbs and cream. Simmer for 10 minutes.",
  ], { ahead: "Soak the samp overnight." }),
  r("macaroni-cheese", "Macaroni cheese", "supper", "cheese", 5, 50, "macaroni 400g, cheddar 200g, milk 700ml, margarine 50g, flour 5tbsp, mustard 2tsp, tomato 2, bread 2", [
    "Boil the macaroni. Heat the oven to 200 °C.",
    "Melt the margarine, stir in the flour, then add the milk bit by bit and stir until smooth and thick.",
    "Add the mustard, salt and most of the grated cheese. Mix with the macaroni.",
    "Put it in an oven dish with sliced tomato, crumbled bread and the rest of the cheese on top. Bake for 20 minutes.",
  ]),
  r("spinach-feta-pasta", "Spinach and feta pasta", "supper", "cheese", 4, 20, "macaroni 400g, spinach 300g, feta 150g, garlic 3, lemon 1, chilli-flakes 0.5tsp, oil 3tbsp", [
    "Boil the pasta and keep a cup of the water.",
    "Fry the garlic and chilli gently in the oil. Add the chopped spinach until it wilts.",
    "Add the pasta, crumbled feta, lemon juice and some of the water. Toss until it is saucy.",
  ]),
  r("tomato-garlic-spaghetti", "Spaghetti with tomato and garlic", "supper", "veg", 4, 25, "spaghetti 400g, tomato-tin 2, onion 1, garlic 5, sugar 1tsp, mixed-herbs 2tsp, cheddar 60g, oil 3tbsp", [
    "Fry the finely chopped onion and garlic slowly in the oil.",
    "Add the tomatoes, sugar, herbs and salt and simmer for 15 minutes.",
    "Boil the spaghetti, toss it in the sauce and top with cheese.",
  ]),
  r("veg-curry-roti", "Vegetable curry with roti", "supper", "veg", 4, 45, "potato 3, carrot 2, cauliflower 0.5, peas 150g, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 1tsp, roti 6, oil 2tbsp", [
    "Fry the onion until golden, then the garlic, ginger and spices.",
    "Add the potatoes and carrots in small cubes, the grated tomatoes and 1.5 cups of water. Simmer for 15 minutes.",
    "Add the cauliflower in florets and cook for 12 minutes. Add the peas for the last 3.",
    "Serve with warm rotis.",
  ]),
  r("potato-pea-curry", "Potato and pea curry", "supper", "veg", 4, 35, "potato 6, peas 300g, onion 1, tomato 2, garlic 3, curry-powder 1.5tbsp, turmeric 0.5tsp, rice 250g, oil 2tbsp", [
    "Fry the onion, then the garlic and spices.",
    "Add the potatoes in small cubes and stir until they are yellow. Add the grated tomatoes and 2 cups of water.",
    "Simmer for 20 minutes until soft, then add the peas for 5 minutes.",
    "Serve on rice.",
  ]),
  r("egg-fried-rice", "Egg fried rice", "supper", "eggs", 4, 30, "rice 300g, eggs 5, mixed-veg 400g, onion 1, garlic 2, soy-sauce 3tbsp, oil 3tbsp", [
    "Boil the rice, drain and spread it out to cool.",
    "Scramble the eggs in a spoon of the oil and take them out.",
    "Fry the onion, garlic and vegetables on high heat for 5 minutes.",
    "Add the rice and soy sauce, fry until hot and stir the eggs back in.",
  ]),
  r("shakshuka", "Eggs in spicy tomato", "supper", "eggs", 4, 30, "eggs 8, tomato-tin 2, onion 1, green-pepper 1, garlic 3, cumin 1tsp, paprika 2tsp, chilli-flakes 0.5tsp, bread 8, oil 2tbsp", [
    "Fry the onion and green pepper in the oil until soft. Add the garlic and spices.",
    "Add the tomatoes and simmer for 10 minutes until thick.",
    "Make 8 hollows with a spoon and break an egg into each. Cover and cook for 6 to 8 minutes until the whites are set.",
    "Serve from the pan with toast.",
  ]),
  r("cheese-omelette", "Cheese and tomato omelette with toast", "supper", "eggs", 2, 15, "eggs 5, cheddar 60g, tomato 1, onion 0.5, bread 4, margarine 20g", [
    "Fry the chopped onion and tomato in half the margarine for 3 minutes and take them out.",
    "Beat the eggs with salt and pepper. Cook them in the rest of the margarine, pulling the edges to the middle.",
    "When the top is almost set, add the cheese and vegetables, fold over and serve with toast.",
  ]),
  r("cabbage-noodles", "Cabbage and egg noodles", "supper", "eggs", 4, 20, "noodles-2min 5, cabbage 400g, carrot 2, eggs 4, garlic 3, soy-sauce 4tbsp, sweet-chilli 2tbsp, oil 2tbsp", [
    "Cook the noodles without the flavour sachets and drain.",
    "Make a thin omelette with the eggs and cut it into strips.",
    "Fry the shredded cabbage, carrot sticks and garlic on high heat for 4 minutes.",
    "Toss with the noodles, sauces and egg.",
  ]),
  r("mushroom-barley", "Mushroom barley", "supper", "veg", 4, 60, "barley 300g, mushroom 300g, onion 1, garlic 3, stock-veg 2, spinach 150g, cheddar 60g, mixed-herbs 1tsp, margarine 30g", [
    "Fry the onion and mushrooms in the margarine until brown. Add the garlic and barley and stir for a minute.",
    "Add the stock cubes, herbs and 1.3 litres of hot water. Simmer for 40 minutes, stirring now and then, until soft and creamy.",
    "Stir in the chopped spinach and cheese.",
  ]),
  r("spinach-pancakes", "Savoury pancakes with spinach and cheese", "supper", "cheese", 4, 50, "flour 200g, eggs 2, milk 450ml, vinegar 1tbsp, oil 3tbsp, spinach 300g, cottage-cheese 250g, cheddar 100g, onion 1", [
    "Whisk the flour, eggs, milk, vinegar, 2 spoons of the oil and a pinch of salt. Let it rest for 15 minutes.",
    "Fry the onion in the rest of the oil, add the chopped spinach and cook until dry. Mix with the cottage cheese.",
    "Bake 10 thin pancakes in a hot pan.",
    "Fill, roll up, put in an oven dish and top with the cheese. Grill until it melts.",
  ]),
  r("potato-egg-bake", "Potato and egg bake", "supper", "eggs", 4, 60, "potato 7, eggs 5, onion 2, milk 250ml, cheddar 100g, paprika 1tsp, oil 1tbsp", [
    "Boil the potatoes in slices for 8 minutes and drain them.",
    "Fry the onions until golden. Layer the potatoes and onions in an oven dish.",
    "Beat the eggs with the milk, salt and paprika and pour over. Top with cheese.",
    "Bake at 190 °C for 30 minutes until set.",
  ]),
  r("cauliflower-cheese", "Cauliflower and potato cheese bake", "supper", "cheese", 4, 50, "cauliflower 1, potato 4, milk 500ml, margarine 40g, flour 4tbsp, cheddar 150g, mustard 2tsp, breadcrumbs 30g", [
    "Boil the potato slices for 6 minutes, add the cauliflower and boil for 5 more. Drain well.",
    "Make a white sauce with the margarine, flour and milk. Stir in the mustard and most of the cheese.",
    "Pour it over the vegetables in an oven dish and top with the rest of the cheese and the crumbs.",
    "Bake at 200 °C for 25 minutes.",
  ]),
];
