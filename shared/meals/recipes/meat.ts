/** Suppers with meat or chicken. Written for this site. */
import type { Recipe } from "../types.ts";
import { r } from "./read.ts";

export const MEAT: Recipe[] = [
  // ---- pap and samp
  r("pap-en-wors", "Pap and wors with tomato sous", "supper", "beef", 4, 45, "maize-meal 400g, boerewors 600g, onion 1, tomato 4, oil 1tbsp, sugar 1tsp, mixed-herbs 1tsp", [
    "Bring 1.2 litres of salted water to the boil. Pour in the maize meal in a heap, put the lid on and leave on low heat for 10 minutes.",
    "Stir hard until smooth, then steam on the lowest heat for 25 minutes. Stir twice.",
    "Meanwhile fry the chopped onion in the oil until soft. Add the chopped tomatoes, sugar and herbs and cook for 15 minutes until thick.",
    "Fry or grill the wors for about 12 minutes, turning once, until no pink is left inside.",
    "Serve the pap with the wors and spoon the sous over.",
  ]),
  r("pap-mince-gravy", "Pap with curried mince and potato", "supper", "beef", 4, 45, "maize-meal 400g, mince 400g, onion 1, potato 2, carrot 1, curry-powder 1tbsp, tomato-paste 50g, stock-beef 1, oil 1tbsp", [
    "Make stiff pap: boil 1.2 litres of salted water, add the maize meal, cover for 10 minutes, stir well and steam for 25 minutes.",
    "Fry the chopped onion in the oil, add the curry powder and stir for a minute.",
    "Add the mince and brown it well, breaking up the lumps.",
    "Add small potato cubes, grated carrot, tomato paste, the crumbled stock cube and 2 cups of water. Simmer for 20 minutes until the potato is soft.",
    "Taste for salt and serve over the pap.",
  ]),
  r("pap-chicken-livers", "Chicken livers and onion gravy on pap", "supper", "chicken", 4, 40, "maize-meal 400g, chicken-livers 500g, onion 2, tomato 2, garlic 2, flour 1tbsp, paprika 1tsp, worcester 1tbsp, oil 2tbsp", [
    "Make the pap first: 1.2 litres of boiling salted water, maize meal in, lid on for 10 minutes, stir, steam for 25 minutes.",
    "Slice the onions and fry them in half the oil until golden. Take them out.",
    "Dry the livers, toss them in the flour and paprika, and fry them in the rest of the oil for 2 to 3 minutes a side.",
    "Put the onions back with the garlic, chopped tomatoes, Worcester sauce and half a cup of water. Simmer for 5 minutes until the livers are cooked through.",
  ]),
  r("samp-beans-beef", "Samp and beans with beef", "supper", "beef", 6, 150, "samp 300g, sugar-beans 250g, stew-beef 600g, onion 2, carrot 2, stock-beef 2, tomato 2, oil 2tbsp", [
    "Drain the soaked samp and beans. Cover with fresh water and boil gently for 1 hour.",
    "In another pot brown the meat in the oil, add the chopped onions and fry until soft.",
    "Add the meat, sliced carrots, chopped tomatoes and stock cubes to the samp. The water must just cover everything.",
    "Simmer for another 75 minutes, stirring now and then, until the beans and the meat are soft. Salt it at the end.",
  ], { ahead: "Soak the samp and beans in plenty of water overnight." }),
  r("samp-chicken", "One-pot chicken and samp", "supper", "chicken", 6, 120, "samp 400g, chicken-pieces 1200g, onion 2, carrot 3, chicken-spice 1tbsp, stock-chicken 2, garlic 3, oil 1tbsp", [
    "Drain the soaked samp, cover with fresh water and boil for 1 hour.",
    "Rub the chicken with the spice and brown it in the oil. Take it out and fry the onions and garlic in the same pan.",
    "Stir the onions, sliced carrots and stock cubes into the samp and lay the chicken on top.",
    "Cover and simmer for 45 minutes until the chicken comes off the bone. Add hot water if it gets dry.",
  ], { ahead: "Soak the samp overnight." }),

  // ---- chicken
  r("durban-chicken-curry", "Chicken and potato curry", "supper", "chicken", 6, 60, "chicken-pieces 1200g, potato 4, onion 2, tomato 3, garlic 4, ginger 1tbsp, curry-powder 3tbsp, turmeric 1tsp, cinnamon 0.5tsp, oil 3tbsp, rice 450g", [
    "Fry the sliced onions in the oil until brown. Add garlic, ginger and all the spices and stir for one minute.",
    "Add the chicken and turn it until every piece is coated and sealed.",
    "Add the grated tomatoes and cook for 10 minutes until the oil shows.",
    "Add the halved potatoes and 2 cups of hot water. Simmer for 35 minutes with the lid half on.",
    "Boil the rice in salted water and serve with the curry.",
  ]),
  r("one-pot-chicken-rice", "One-pot chicken and yellow rice", "supper", "chicken", 5, 55, "chicken-pieces 1000g, rice 375g, onion 1, carrot 2, peas 150g, turmeric 1tsp, chicken-spice 2tsp, stock-chicken 1, oil 1tbsp", [
    "Rub the chicken with the spice and brown it in the oil in a wide pot. Take it out.",
    "Fry the chopped onion and carrots in the fat that is left. Stir in the rice and turmeric.",
    "Dissolve the stock cube in 750 ml of hot water and pour it in. Put the chicken on top.",
    "Cover and cook on low heat for 30 minutes without lifting the lid.",
    "Scatter the peas over, cover for 5 more minutes, then fork through.",
  ]),
  r("roast-chicken-veg", "Tray of chicken, potatoes and carrots", "supper", "chicken", 5, 70, "chicken-pieces 1250g, potato 6, carrot 4, onion 2, chicken-spice 1tbsp, mixed-herbs 1tsp, oil 2tbsp", [
    "Heat the oven to 200 °C.",
    "Cut the potatoes, carrots and onions into wedges. Toss them with half the oil and half the spice on a big tray.",
    "Rub the chicken with the rest of the oil, spice and the herbs and lay it on the vegetables, skin up.",
    "Roast for 55 minutes. Turn the vegetables once. The chicken is done when the juice runs clear.",
  ]),
  r("chicken-stew-dumplings", "Chicken stew with dumplings", "supper", "chicken", 5, 75, "chicken-pieces 1000g, onion 2, carrot 3, potato 3, stock-chicken 2, flour 250g, baking-powder 2tsp, milk 150ml, margarine 30g, mixed-herbs 1tsp, oil 1tbsp", [
    "Brown the chicken in the oil in a wide pot, then fry the onions with it.",
    "Add sliced carrots, potato chunks, herbs, the stock cubes and 1 litre of water. Simmer for 35 minutes.",
    "Rub the margarine into the flour, baking powder and a little salt. Mix to a soft dough with the milk.",
    "Drop spoonfuls on the simmering stew, put the lid on and don't lift it for 15 minutes.",
  ]),
  r("chutney-mayo-chicken", "Chutney and mayonnaise chicken", "supper", "chicken", 5, 65, "chicken-pieces 1250g, chutney 100g, mayonnaise 100g, onion-soup 2tbsp, rice 375g, mixed-veg 400g", [
    "Heat the oven to 180 °C. Put the chicken in an oven dish, skin up.",
    "Mix the chutney, mayonnaise, soup powder and half a cup of water. Pour it over.",
    "Bake for 55 minutes. Spoon the sauce over the chicken halfway.",
    "Boil the rice and the vegetables and serve them with the sauce.",
  ]),
  r("chicken-a-la-king", "Chicken à la king", "supper", "chicken", 4, 35, "chicken-fillet 500g, mushroom 200g, green-pepper 1, onion 1, margarine 30g, flour 3tbsp, milk 500ml, stock-chicken 1, rice 300g", [
    "Put the rice on to boil.",
    "Cut the chicken into strips and fry them in half the margarine until just done. Take them out.",
    "Fry the onion, green pepper and mushrooms in the rest of the margarine. Sprinkle the flour over and stir.",
    "Add the milk and the crumbled stock cube bit by bit, stirring until thick.",
    "Put the chicken back, heat through and serve on the rice.",
  ]),
  r("chicken-noodle-stir-fry", "Quick chicken and cabbage noodles", "supper", "chicken", 4, 20, "chicken-fillet 400g, noodles-2min 4, cabbage 300g, carrot 2, garlic 2, soy-sauce 3tbsp, sweet-chilli 2tbsp, oil 2tbsp", [
    "Cook the noodles without the flavour sachets, drain and rinse with cold water.",
    "Cut the chicken into thin strips and fry on high heat for 5 minutes.",
    "Add shredded cabbage, carrot sticks and garlic and fry for 4 minutes. It must stay crisp.",
    "Stir in the noodles, soy sauce and sweet chilli sauce until hot.",
  ]),
  r("chicken-macaroni-bake", "Chicken and corn macaroni bake", "supper", "chicken", 6, 55, "chicken-fillet 500g, macaroni 400g, corn-cream 1, onion 1, milk 400ml, flour 2tbsp, cheddar 120g, paprika 1tsp, oil 1tbsp", [
    "Boil the macaroni until almost soft. Heat the oven to 180 °C.",
    "Fry the chopped onion and small cubes of chicken in the oil with the paprika.",
    "Stir in the flour, then the milk, and cook until it thickens. Add the sweetcorn.",
    "Mix with the macaroni and half the grated cheese in an oven dish. Put the rest of the cheese on top.",
    "Bake for 25 minutes until golden.",
  ]),
  r("easy-butter-chicken", "Easy butter chicken", "supper", "chicken", 4, 40, "chicken-fillet 600g, yoghurt 150g, onion 1, garlic 3, ginger 1tbsp, curry-powder 2tbsp, paprika 2tsp, tomato-paste 50g, cream 125ml, margarine 40g, rice 300g", [
    "Mix the chicken cubes with the yoghurt and half the curry powder and let it stand while you chop the rest.",
    "Fry the onion in the margarine until soft. Add garlic, ginger, paprika and the rest of the curry powder.",
    "Add the chicken and cook for 8 minutes. Stir in the tomato paste and a cup of water and simmer for 10 minutes.",
    "Add the cream, heat through and serve on boiled rice.",
  ]),
  r("chicken-breyani", "Weekday chicken breyani", "supper", "chicken", 6, 75, "chicken-pieces 1000g, rice 400g, lentils 150g, potato 3, onion 3, yoghurt 200g, curry-powder 3tbsp, turmeric 1tsp, cinnamon 0.5tsp, garlic 4, eggs 4, oil 4tbsp", [
    "Boil the lentils for 15 minutes, add the rice and turmeric and boil until half done. Drain.",
    "Fry the sliced onions in the oil until dark brown and crisp. Keep half for the top.",
    "Mix the chicken with yoghurt, curry powder, cinnamon and garlic. Cook it with the other half of the onions for 15 minutes.",
    "Put the potato quarters around the chicken and spread the rice and lentils on top. Sprinkle half a cup of water over.",
    "Cover tightly and steam on low heat for 35 minutes. Serve with boiled eggs and the crisp onions.",
  ]),
  r("chicken-wraps", "Chicken and slaw wraps", "supper", "chicken", 4, 25, "chicken-fillet 400g, wraps 6, cabbage 250g, carrot 2, mayonnaise 3tbsp, sweet-chilli 2tbsp, chicken-spice 2tsp, oil 1tbsp", [
    "Cut the chicken into strips, toss with the spice and fry in the oil for 8 minutes.",
    "Shred the cabbage finely, grate the carrots and mix both with the mayonnaise.",
    "Warm the wraps in a dry pan. Fill with slaw and chicken, add sweet chilli sauce and roll up.",
  ]),
  r("chicken-mushroom-pasta", "Creamy chicken and mushroom pasta", "supper", "chicken", 5, 30, "chicken-fillet 500g, macaroni 400g, mushroom 250g, garlic 3, cream 250ml, stock-chicken 1, mixed-herbs 1tsp, margarine 20g", [
    "Boil the pasta in salted water. Keep a cup of the water.",
    "Fry the chicken strips in the margarine until brown, then the sliced mushrooms and garlic.",
    "Add the cream, crumbled stock cube, herbs and half a cup of the pasta water. Simmer for 5 minutes.",
    "Stir the pasta through the sauce.",
  ]),
  r("chicken-cabbage-stew", "Chicken and cabbage pot", "supper", "chicken", 5, 55, "chicken-pieces 1000g, cabbage 600g, potato 4, onion 1, stock-chicken 1, curry-powder 2tsp, oil 1tbsp", [
    "Brown the chicken in the oil. Add the onion and curry powder and fry until soft.",
    "Add the potato halves, stock cube and 1 cup of water. Cover and simmer for 20 minutes.",
    "Pile the shredded cabbage on top, cover again and cook for 20 minutes. It makes its own gravy.",
    "Stir, taste for salt and serve.",
  ]),
  r("chicken-potjie", "Chicken and vegetable potjie", "supper", "chicken", 6, 120, "chicken-pieces 1500g, onion 2, carrot 4, potato 5, green-beans 250g, mushroom 250g, garlic 4, stock-chicken 2, chutney 3tbsp, mixed-herbs 2tsp, oil 2tbsp", [
    "Heat the oil in the potjie over medium coals (or in a heavy pot on the stove). Brown the chicken in two batches.",
    "Fry the onions and garlic, put the chicken back and add 2 cups of water with the stock cubes, chutney and herbs.",
    "Pack the carrots in a layer, then the potatoes, the beans and the mushrooms on top.",
    "Put the lid on and let it bubble softly for 75 minutes. Don't stir. Serve from the bottom up.",
  ]),
  r("peri-peri-livers-rolls", "Peri-peri livers on rolls", "supper", "chicken", 4, 25, "chicken-livers 500g, onion 1, garlic 3, peri-peri 60ml, tomato-paste 30g, cream 60ml, rolls 4, oil 1tbsp", [
    "Fry the sliced onion in the oil, then add the garlic.",
    "Turn up the heat, add the drained livers and brown them for 5 minutes.",
    "Add the peri-peri sauce, tomato paste and a splash of water. Simmer for 6 minutes until cooked through.",
    "Stir in the cream and serve in or on the rolls.",
  ]),
  r("braai-chicken-slaw", "Braai chicken with slaw and mealies", "supper", "chicken", 5, 70, "chicken-pieces 1250g, braai-spice 2tbsp, lemon 1, cabbage 400g, carrot 2, mayonnaise 80g, mealies 5, margarine 30g, oil 1tbsp", [
    "Rub the chicken with oil, lemon juice and the spice. Leave it while the coals burn down.",
    "Braai over medium coals for 40 to 50 minutes, turning often, bone side first.",
    "Boil the mealies for 15 minutes and finish them on the grid with margarine.",
    "Mix shredded cabbage and grated carrot with the mayonnaise.",
  ]),

  // ---- mince
  r("spaghetti-bolognese", "Spaghetti bolognese", "supper", "beef", 5, 45, "mince 500g, spaghetti 450g, onion 1, carrot 2, garlic 3, tomato-tin 1, tomato-paste 50g, stock-beef 1, mixed-herbs 2tsp, oil 1tbsp", [
    "Fry the chopped onion and finely grated carrots in the oil until soft. Add the garlic.",
    "Add the mince and brown it well.",
    "Add the tomatoes, tomato paste, stock cube, herbs and a cup of water. Simmer for 25 minutes.",
    "Boil the spaghetti in salted water, drain and serve with the sauce.",
  ]),
  r("mince-lentil-spaghetti", "Stretch-it bolognese with lentils", "supper", "beef", 6, 50, "mince 300g, lentils 150g, spaghetti 500g, onion 2, carrot 2, garlic 3, tomato-onion 1, tomato-paste 50g, stock-beef 1, mixed-herbs 2tsp, oil 1tbsp", [
    "Boil the lentils in unsalted water for 25 minutes until soft. Drain.",
    "Fry the onions, grated carrots and garlic. Add the mince and brown it.",
    "Add the lentils, tomato and onion mix, tomato paste, stock cube, herbs and a cup of water. Simmer for 20 minutes.",
    "Serve on spaghetti. The lentils take the place of half the meat.",
  ]),
  r("cottage-pie", "Cottage pie", "supper", "beef", 5, 65, "mince 500g, potato 6, onion 1, carrot 2, peas 150g, tomato-paste 30g, stock-beef 1, worcester 1tbsp, milk 100ml, margarine 40g, oil 1tbsp", [
    "Boil the peeled potatoes until soft and mash them with the milk and margarine.",
    "Fry the onion and diced carrots in the oil, add the mince and brown it.",
    "Add the tomato paste, stock cube, Worcester sauce and a cup of water. Simmer for 15 minutes and stir in the peas.",
    "Put the mince in an oven dish and spread the mash over it. Scratch lines in the top with a fork.",
    "Bake at 200 °C for 25 minutes until the top is brown.",
  ]),
  r("bobotie", "Bobotie with yellow rice", "supper", "beef", 6, 70, "mince 700g, bread 2, milk 300ml, onion 2, curry-powder 2tbsp, turmeric 2tsp, chutney 4tbsp, vinegar 1tbsp, raisins 60g, eggs 2, bay-leaves 4, rice 450g, oil 2tbsp", [
    "Heat the oven to 180 °C. Soak the bread in the milk, then squeeze it out and keep the milk.",
    "Fry the onions in the oil, add the curry powder and half the turmeric, then the mince. Fry until it is loose and brown.",
    "Take off the heat and mix in the bread, chutney, vinegar, half the raisins and salt. Press into an oven dish.",
    "Beat the eggs with the milk you kept (top up to 250 ml), pour over and stick in the bay leaves. Bake for 35 minutes until set.",
    "Boil the rice with the rest of the turmeric and raisins.",
  ]),
  r("savoury-mince-rice", "Savoury mince and rice", "supper", "beef", 4, 35, "mince 400g, rice 300g, onion 1, mixed-veg 300g, tomato-paste 30g, stock-beef 1, worcester 1tbsp, oil 1tbsp", [
    "Put the rice on to boil.",
    "Fry the onion in the oil, add the mince and brown it.",
    "Add the vegetables, tomato paste, stock cube, Worcester sauce and 1.5 cups of water. Simmer for 15 minutes.",
    "Serve on the rice.",
  ]),
  r("vetkoek-mince", "Vetkoek with curry mince", "supper", "beef", 5, 100, "flour 500g, yeast 1, sugar 1tbsp, oil 500ml, mince 400g, onion 1, potato 1, curry-powder 1tbsp, chutney 2tbsp, tomato-paste 30g", [
    "Mix the flour, yeast, sugar and 1 teaspoon of salt. Knead to a soft dough with about 320 ml of warm water. Let it rise for an hour.",
    "Fry the onion in a spoon of oil with the curry powder, then the mince. Add a finely grated potato, tomato paste, chutney and a cup of water. Simmer until thick.",
    "Heat the oil in a deep pot, no more than a third full. Shape 10 flat balls of dough.",
    "Fry them for about 3 minutes a side until deep golden. Drain on paper.",
    "Cut open and fill with the mince.",
  ], { tip: "The price counts all the frying oil. Strain it when it is cold and you can use it once or twice more.", noFood: true }),
  r("frikkadelle-mash", "Frikkadelle with mash and peas", "supper", "beef", 5, 50, "mince 500g, bread 2, eggs 1, onion 2, potato 6, milk 150ml, margarine 30g, peas 250g, onion-soup 2tbsp, mixed-herbs 1tsp, worcester 1tbsp, oil 2tbsp", [
    "Soak the bread in a little of the milk and mash it. Mix with the mince, egg, one grated onion, herbs and Worcester sauce.",
    "Shape 12 balls and fry them in the oil until brown all over.",
    "Fry the other onion in the same pan, add the soup powder and 2 cups of water. Simmer the frikkadelle in this gravy for 15 minutes.",
    "Boil and mash the potatoes with margarine and the rest of the milk. Serve with peas.",
  ]),
  r("mince-cabbage-bredie", "Mince and cabbage bredie", "supper", "beef", 5, 45, "mince 500g, cabbage 700g, potato 4, onion 1, stock-beef 1, oil 1tbsp, rice 350g", [
    "Fry the onion in the oil, add the mince and brown it.",
    "Add the potato cubes, stock cube and a cup of water. Simmer for 10 minutes.",
    "Add the shredded cabbage and plenty of black pepper. Cover and cook for 20 minutes, stirring twice.",
    "Serve with rice.",
  ]),
  r("mince-macaroni", "Baked mince macaroni", "supper", "beef", 6, 60, "mince 500g, macaroni 400g, onion 1, tomato-onion 1, tomato-paste 30g, mixed-herbs 1tsp, eggs 2, milk 300ml, cheddar 120g, oil 1tbsp", [
    "Boil the macaroni. Heat the oven to 180 °C.",
    "Fry the onion and mince, add the tomato and onion mix, tomato paste and herbs and simmer for 10 minutes.",
    "Layer the macaroni and the mince in an oven dish.",
    "Beat the eggs and milk, pour over and cover with the grated cheese. Bake for 30 minutes.",
  ]),
  r("chilli-con-carne", "Chilli mince and beans", "supper", "beef", 5, 45, "mince 400g, kidney-beans 1, tomato-tin 1, onion 1, green-pepper 1, garlic 3, cumin 2tsp, paprika 2tsp, chilli-flakes 1tsp, rice 350g, oil 1tbsp", [
    "Fry the onion and green pepper in the oil. Add the garlic and spices for one minute.",
    "Add the mince and brown it well.",
    "Add the tomatoes, the drained beans and half a cup of water. Simmer for 25 minutes.",
    "Serve with rice.",
  ]),
  r("mince-tacos", "Mince and bean wraps", "supper", "beef", 4, 30, "mince 300g, sugar-beans-tin 1, wraps 8, onion 1, tomato 2, lettuce 100g, cheddar 80g, cumin 2tsp, paprika 1tsp, chilli-flakes 0.5tsp, oil 1tbsp", [
    "Fry the onion, add the spices and the mince and brown it.",
    "Add the drained beans and mash half of them into the meat with a splash of water.",
    "Warm the wraps. Fill with the mince, chopped tomato, lettuce and grated cheese.",
  ]),
  r("home-burgers", "Home-made burgers and chips", "supper", "beef", 4, 40, "mince 500g, rolls 4, chips 600g, onion 1, tomato 1, lettuce 60g, eggs 1, worcester 1tbsp, mayonnaise 2tbsp, tomato-sauce 2tbsp, oil 1tbsp", [
    "Bake the chips on a tray at 220 °C until crisp.",
    "Mix the mince with the egg, Worcester sauce and half the onion, grated. Shape 4 flat patties, wider than the rolls.",
    "Fry them for 4 minutes a side. Fry the rest of the onion in rings next to them.",
    "Build the burgers with lettuce, tomato, onion and the sauces.",
  ]),
  r("mince-peas-curry", "Mince and pea curry with roti", "supper", "beef", 4, 35, "mince 500g, peas 250g, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 0.5tsp, roti 6, oil 2tbsp", [
    "Fry the onion until golden, then the garlic, ginger and spices for a minute.",
    "Add the mince and fry until it is loose and brown.",
    "Add the grated tomatoes and half a cup of water and simmer for 15 minutes. Stir in the peas for the last 5.",
    "Serve with warm rotis.",
  ]),
  r("mince-butternut", "Butternut stuffed with mince", "supper", "beef", 4, 70, "butternut 2, mince 400g, onion 1, garlic 2, spinach 200g, tomato-paste 30g, feta 80g, cinnamon 0.5tsp, oil 1tbsp", [
    "Halve the butternuts, scoop out the seeds and roast them cut side down at 200 °C for 40 minutes.",
    "Fry the onion, garlic and mince. Add the cinnamon, tomato paste and half a cup of water and simmer for 10 minutes. Stir in the chopped spinach.",
    "Scoop a hollow in each half, mix the flesh with the mince and pile it back.",
    "Crumble the feta over and bake for 10 more minutes.",
  ]),

  // ---- stews and bredies
  r("beef-stew", "Beef stew with potato and carrot", "supper", "beef", 6, 150, "stew-beef 1000g, onion 2, carrot 4, potato 5, flour 3tbsp, stock-beef 2, tomato-paste 50g, bay-leaves 2, worcester 2tbsp, rice 400g, oil 2tbsp", [
    "Toss the meat in the flour and brown it in the oil in batches.",
    "Fry the onions, then put the meat back with the tomato paste, stock cubes, bay leaves, Worcester sauce and 1.2 litres of water.",
    "Simmer very gently for 90 minutes with the lid on.",
    "Add the carrots and potatoes and cook for 40 minutes more. Serve with rice.",
  ]),
  r("beef-potjie", "Beef and vegetable potjie", "supper", "beef", 6, 210, "stew-beef 1200g, onion 3, garlic 4, carrot 4, potato 6, butternut 0.5, green-beans 250g, stock-beef 2, tomato-paste 50g, chutney 2tbsp, mixed-herbs 2tsp, oil 2tbsp", [
    "Heat the oil in the potjie and brown the meat a few pieces at a time.",
    "Fry the onions and garlic, put the meat back and add 3 cups of water, the stock cubes, tomato paste, chutney and herbs.",
    "Let it simmer over low coals for 2 hours. A soft bubble is enough.",
    "Pack the carrots, potatoes, butternut and beans in layers. Cook for another hour without stirring.",
  ]),
  r("tomato-bredie", "Tomato bredie", "supper", "lamb", 6, 150, "stew-lamb 1000g, onion 2, tomato-tin 2, potato 5, sugar 1tbsp, vinegar 1tbsp, garlic 3, stock-beef 1, rice 400g, oil 1tbsp", [
    "Brown the meat in the oil, then fry the onions and garlic with it.",
    "Add the tomatoes, sugar, vinegar, stock cube and a cup of water. Simmer on low for 90 minutes.",
    "Add the potatoes and cook for 40 minutes until everything is soft and the sauce is thick.",
    "Serve with rice.",
  ]),
  r("green-bean-bredie", "Green bean bredie", "supper", "lamb", 5, 130, "stew-lamb 800g, green-beans 600g, potato 4, onion 2, stock-beef 1, margarine 20g, oil 1tbsp, rice 350g", [
    "Brown the meat and onions in the oil. Add 3 cups of water and the stock cube and simmer for 75 minutes.",
    "Add the cut beans and the potatoes and cook for 40 minutes until very soft.",
    "Mash lightly with the margarine and plenty of pepper. Serve with rice.",
  ]),
  r("mutton-curry", "Mutton curry", "supper", "lamb", 6, 130, "stew-lamb 1000g, potato 4, onion 2, tomato 4, garlic 5, ginger 2tbsp, curry-powder 4tbsp, turmeric 1tsp, cinnamon 1tsp, coriander 20g, rice 450g, oil 3tbsp", [
    "Brown the onions in the oil. Add garlic, ginger and the spices and stir until they smell good.",
    "Add the meat and turn it in the spices for 10 minutes. Add the grated tomatoes.",
    "Add 2 cups of hot water and simmer on low for 75 minutes.",
    "Add the halved potatoes and cook for 30 minutes. Serve on rice with chopped coriander.",
  ]),

  // ---- pork, wors and quick meat
  r("pork-chops-apple", "Pork chops with apple and mash", "supper", "pork", 4, 45, "pork-chops 800g, apple 2, onion 1, potato 6, milk 100ml, margarine 40g, mustard 1tbsp, sugar 1tsp, oil 1tbsp", [
    "Boil the potatoes and mash them with the milk and half the margarine.",
    "Season the chops, spread with mustard and fry them in the oil for 5 minutes a side. Keep warm.",
    "Fry the onion and apple slices in the rest of the margarine with the sugar until soft and golden. Add a splash of water to loosen the pan.",
    "Serve the chops on the mash with the apple on top.",
  ]),
  r("sticky-pork-rice", "Sticky pork strips with rice and beans", "supper", "pork", 4, 35, "pork-chops 700g, soy-sauce 3tbsp, honey 2tbsp, garlic 3, vinegar 1tbsp, green-beans 300g, corn-flour 1tsp, rice 300g, oil 1tbsp", [
    "Cut the meat off the bones in strips. Put the rice on.",
    "Fry the strips on high heat until brown. Fry the bones too, for the taste.",
    "Mix the soy sauce, honey, garlic, vinegar, corn flour and half a cup of water. Pour it in and boil until sticky.",
    "Steam the green beans and serve everything on the rice.",
  ]),
  r("wors-mash-gravy", "Wors, mash and onion gravy", "supper", "beef", 4, 40, "boerewors 600g, potato 6, milk 100ml, margarine 30g, onion 2, onion-soup 2tbsp, green-beans 300g, oil 1tbsp", [
    "Boil and mash the potatoes with the milk and margarine.",
    "Fry the wors for about 12 minutes until done, then take it out.",
    "Fry the sliced onions in the same pan until brown. Mix the soup powder with 1.5 cups of water, add and stir until thick.",
    "Serve with boiled green beans.",
  ]),
  r("boerie-rolls", "Boerie rolls with onion relish", "supper", "beef", 4, 30, "boerewors 600g, rolls 4, onion 2, tomato 2, sugar 1tbsp, vinegar 1tbsp, mustard 1tbsp, tomato-sauce 2tbsp, oil 1tbsp", [
    "Fry the sliced onions slowly in the oil for 10 minutes. Add chopped tomatoes, sugar and vinegar and cook until sticky.",
    "Braai or fry the wors, turning once.",
    "Cut the wors to fit the rolls and top with the relish and the sauces.",
  ]),
  r("bangers-beans-mash", "Sausages, beans and mash", "supper", "pork", 4, 35, "bangers 500g, baked-beans 1, potato 6, milk 100ml, margarine 30g, onion 1, oil 1tbsp", [
    "Boil and mash the potatoes with the milk and margarine.",
    "Fry the sausages slowly, about 15 minutes, turning until brown all over.",
    "Fry the sliced onion in the same pan and stir in the beans until hot.",
  ]),
  r("vienna-macaroni", "Vienna and tomato macaroni", "supper", "pork", 5, 25, "viennas 6, macaroni 400g, onion 1, tomato-onion 1, tomato-sauce 2tbsp, cheddar 60g, oil 1tbsp", [
    "Boil the macaroni.",
    "Fry the onion and sliced viennas in the oil until the edges brown.",
    "Add the tomato and onion mix and the tomato sauce and simmer for 5 minutes.",
    "Stir in the macaroni and top with grated cheese.",
  ]),
  r("kota", "Kota (kasi quarter)", "supper", "pork", 4, 35, "bread-unsliced 1, chips 600g, polony 200g, viennas 4, chutney 3tbsp, cheddar 60g, tomato-sauce 2tbsp, oil 1tbsp", [
    "Bake or fry the chips until crisp and salt them.",
    "Fry the polony in thick slices and the viennas cut lengthwise.",
    "Cut the loaf into quarters and hollow out each one. Keep the soft bread for the lid.",
    "Fill with chips, chutney, polony, vienna and cheese. Finish with tomato sauce and close with the lid.",
  ], { tip: "Atchar instead of chutney makes it the real thing. Not every store we follow sells it." }),
  r("carbonara-style-pasta", "Bacon and egg spaghetti", "supper", "pork", 4, 20, "spaghetti 400g, bacon 200g, eggs 3, cheddar 80g, garlic 2, oil 1tbsp", [
    "Boil the spaghetti. Keep half a cup of the water.",
    "Fry the chopped bacon in the oil until crisp. Add the garlic for the last minute.",
    "Beat the eggs with the finely grated cheese and black pepper.",
    "Take the pan off the heat. Toss the hot spaghetti with the bacon, then with the egg and a splash of the water until it is creamy. Don't let the egg scramble.",
  ]),
  r("chicken-bunny", "Chicken bunny chow", "supper", "chicken", 4, 50, "chicken-fillet 500g, bread-unsliced 1, potato 3, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 0.5tsp, carrot 1, vinegar 1tbsp, oil 2tbsp", [
    "Brown the onion in the oil, add the garlic, ginger and spices, then the chicken cubes.",
    "Add grated tomatoes, small potato cubes and 1.5 cups of water. Simmer for 25 minutes until the potato starts to thicken the gravy.",
    "Quarter the loaf and hollow it out.",
    "Fill with curry and put the bread back on top. Serve with grated carrot in vinegar.",
  ]),
];
