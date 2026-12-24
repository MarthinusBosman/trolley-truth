/** Suppers with meat or chicken. Written for this site. Every text is [English, Afrikaans]; a name also has its address in Afrikaans. */
import type { Recipe } from "../types.ts";
import { r } from "./read.ts";
import { PAP_400, POTJIE, RICE, RICE_NOW, SAMP, SOAK_BOTH, SOAK_SAMP } from "./say.ts";

export const MEAT: Recipe[] = [
  // ---- pap and samp
  r("pap-en-wors", ["Pap and wors with tomato sous", "Pap en wors met tamatie-en-uiesous", "pap-en-wors"], "supper", "beef", 4, 45, "maize-meal 400g, boerewors 600g, onion 1, tomato 4, oil 1tbsp, sugar 1tsp, mixed-herbs 1tsp", [
    PAP_400,
    ["Meanwhile fry the chopped onion in the oil until soft. Add the chopped tomatoes, sugar, herbs and salt and cook for 15 minutes until thick.", "Braai intussen die gekapte ui in die olie tot dit sag is. Voeg die gekapte tamaties, suiker, kruie en sout by en kook dit 15 minute tot dit dik is."],
    ["Fry or grill the wors for about 12 minutes, turning once, until no pink is left inside.", "Braai die wors omtrent 12 minute in ’n pan of op die rooster en draai dit een keer om, tot daar binne geen pienk oor is nie."],
    ["Serve the pap with the wors and spoon the sous over.", "Sit die pap saam met die wors voor en skep die sous oor."],
  ]),
  r("pap-mince-gravy", ["Pap with curried mince and potato", "Pap met kerriemaalvleis en aartappel", "pap-met-kerriemaalvleis"], "supper", "beef", 4, 45, "maize-meal 400g, mince 400g, onion 1, potato 2, carrot 1, curry-powder 1tbsp, tomato-paste 50g, stock-beef 1, oil 1tbsp", [
    PAP_400,
    ["Fry the chopped onion in the oil, add the curry powder and stir for a minute.", "Braai die gekapte ui in die olie, voeg die kerriepoeier by en roer dit ’n minuut lank."],
    ["Add the mince and brown it well, breaking up the lumps.", "Voeg die maalvleis by, braai dit goed bruin en breek die klonte op."],
    ["Add small potato cubes, grated carrot, tomato paste, the crumbled stock cube and 2 cups of water. Simmer for 20 minutes until the potato is soft.", "Voeg klein aartappelblokkies, gerasperde wortel, tamatiepasta, die fyngedrukte aftrekselblokkie en 2 koppies water by. Laat dit 20 minute prut tot die aartappel sag is."],
    ["Taste for salt and serve over the pap.", "Proe of dit sout nodig het en skep dit oor die pap."],
  ]),
  r("pap-chicken-livers", ["Chicken livers and onion gravy on pap", "Hoenderlewers en uiesous op pap", "hoenderlewers-op-pap"], "supper", "chicken", 4, 45, "maize-meal 400g, chicken-livers 500g, onion 2, tomato 2, garlic 2, flour 1tbsp, paprika 1tsp, worcester 1tbsp, oil 2tbsp", [
    PAP_400,
    ["Slice the onions and fry them in half the oil until golden. Take them out.", "Sny die uie in ringe en braai dit in die helfte van die olie tot dit goudbruin is. Haal dit uit."],
    ["Dry the livers, toss them in the flour, paprika and a little salt, and fry them in the rest of the oil for 2 to 3 minutes a side.", "Druk die lewers droog, rol dit in die meel, paprika en ’n bietjie sout, en braai dit 2 tot 3 minute aan elke kant in die res van die olie."],
    ["Put the onions back with the garlic, chopped tomatoes, Worcester sauce and half a cup of water. Simmer for 8 minutes. Cut the thickest liver open: it must not be pink inside.", "Sit die uie terug saam met die knoffel, gekapte tamaties, Worcestersous en ’n halwe koppie water. Laat dit 8 minute prut. Sny die dikste lewer oop: dit mag nie meer pienk binne wees nie."],
    ["Serve on the pap.", "Skep dit oor die pap."],
  ]),
  r("samp-beans-beef", ["Samp and beans with beef", "Stampmielies en bone met beesvleis", "stampmielies-en-bone-met-beesvleis"], "supper", "beef", 6, 170, "samp 300g, sugar-beans 250g, stew-beef 600g, onion 2, carrot 2, stock-beef 2, tomato 2, oil 2tbsp", [
    ["Drain the soaked samp and beans and cover them with plenty of fresh water in a pot of at least 6 litres. Boil hard for 10 minutes, then gently for 20 minutes.", "Gooi die weekwater af en bedek die stampmielies en bone met baie vars water in ’n pot van minstens 6 liter. Kook dit 10 minute vinnig en dan 20 minute stadig."],
    ["Meanwhile brown the meat in the oil in another pot, add the chopped onions and fry until soft.", "Braai intussen die vleis bruin in die olie in ’n ander pot, voeg die gekapte uie by en braai tot dit sag is."],
    ["Add the meat and onions to the samp. The water must just cover everything. Simmer for 75 minutes, stirring now and then.", "Voeg die vleis en uie by die stampmielies. Die water moet alles net bedek. Laat dit 75 minute prut en roer nou en dan."],
    ["Add the sliced carrots, chopped tomatoes and stock cubes. Simmer for another 45 minutes until the beans and the meat are soft. Salt it at the end.", "Voeg die gesnyde wortels, gekapte tamaties en aftrekselblokkies by. Laat dit nog 45 minute prut tot die bone en die vleis sag is. Voeg die sout heel laaste by."],
  ], { ahead: SOAK_BOTH, tip: SAMP }),
  r("samp-chicken", ["One-pot chicken and samp", "Eenpot-hoender met stampmielies", "eenpot-hoender-met-stampmielies"], "supper", "chicken", 6, 120, "samp 400g, chicken-pieces 1200g, onion 2, carrot 3, chicken-spice 1tbsp, stock-chicken 2, garlic 3, oil 1tbsp", [
    ["Drain the soaked samp, cover it with plenty of fresh water and boil for 1 hour until almost soft.", "Gooi die weekwater af, bedek die stampmielies met baie vars water en kook dit 1 uur tot dit amper sag is."],
    ["Rub the chicken with the spice and brown it in the oil. Take it out and fry the chopped onions and garlic in the same pan.", "Vryf die hoender met die speserye in en braai dit bruin in die olie. Haal dit uit en braai die gekapte uie en knoffel in dieselfde pan."],
    ["The water must just cover the samp: pour some off or add more. Stir in the onions, sliced carrots and stock cubes and lay the chicken on top.", "Die water moet die stampmielies net bedek: gooi van die water af of gooi nog by. Roer die uie, gesnyde wortels en aftrekselblokkies in en pak die hoender bo-op."],
    ["Cover and simmer for 45 minutes until the chicken comes off the bone. Add boiling water if it gets dry.", "Sit die deksel op en laat dit 45 minute prut tot die hoender van die been af val. Gooi kookwater by as dit droog word."],
  ], { ahead: SOAK_SAMP, tip: SAMP }),

  // ---- chicken
  r("durban-chicken-curry", ["Chicken and potato curry", "Hoender-en-aartappelkerrie", "hoender-en-aartappelkerrie"], "supper", "chicken", 6, 70, "chicken-pieces 1200g, potato 4, onion 2, tomato 3, garlic 4, ginger 1tbsp, curry-powder 3tbsp, turmeric 1tsp, cinnamon 0.5tsp, oil 3tbsp, rice 450g", [
    ["Fry the sliced onions in the oil until brown. Add garlic, ginger and all the spices and stir for one minute.", "Braai die gesnyde uie in die olie tot dit bruin is. Voeg die knoffel, gemmer en al die speserye by en roer dit een minuut lank."],
    ["Add the chicken and turn it until every piece is coated and lightly browned.", "Voeg die hoender by en draai dit om tot elke stuk bedek en effens bruin is."],
    ["Add the grated tomatoes and a teaspoon of salt and cook for 10 minutes until the oil shows.", "Voeg die gerasperde tamaties en ’n teelepel sout by en kook dit 10 minute tot die olie begin wys."],
    ["Add the halved potatoes and 2 cups of boiling water. Simmer for 35 minutes with the lid half on, until the chicken has no pink at the bone.", "Voeg die gehalveerde aartappels en 2 koppies kookwater by. Laat dit 35 minute prut met die deksel half op, tot die hoender nie meer pienk by die been is nie."],
    RICE_NOW,
  ]),
  r("one-pot-chicken-rice", ["One-pot chicken and yellow rice", "Eenpot-hoender met geelrys", "eenpot-hoender-met-geelrys"], "supper", "chicken", 5, 60, "chicken-pieces 1000g, rice 375g, onion 1, carrot 2, peas 150g, turmeric 1tsp, chicken-spice 2tsp, stock-chicken 1, oil 1tbsp", [
    ["Rub the chicken with the spice and brown it in the oil in a wide pot. Take it out.", "Vryf die hoender met die speserye in en braai dit bruin in die olie in ’n wye pot. Haal dit uit."],
    ["Fry the chopped onion and carrots in the fat that is left. Stir in the rice and turmeric.", "Braai die gekapte ui en wortels in die vet wat oorbly. Roer die rys en borrie in."],
    ["Dissolve the stock cube in 900 ml of boiling water and pour it in. Put the chicken on top.", "Los die aftrekselblokkie in 900 ml kookwater op en gooi dit in. Pak die hoender bo-op."],
    ["Cover and cook on low heat for 30 minutes without lifting the lid.", "Sit die deksel op en kook dit 30 minute op lae hitte sonder om die deksel te lig."],
    ["Scatter the peas over, cover for 5 more minutes, then fork through. The chicken must have no pink at the bone.", "Strooi die ertjies oor, sit die deksel nog 5 minute op en roer dit dan met ’n vurk deur. Die hoender mag nie meer pienk by die been wees nie."],
  ]),
  r("roast-chicken-veg", ["Tray of chicken, potatoes and carrots", "Hoender, aartappels en wortels op een bakplaat", "hoender-en-groente-op-een-bakplaat"], "supper", "chicken", 5, 75, "chicken-pieces 1250g, potato 6, carrot 4, onion 2, chicken-spice 1tbsp, mixed-herbs 1tsp, oil 2tbsp", [
    ["Heat the oven to 200 °C.", "Verhit die oond tot 200 °C."],
    ["Cut the potatoes, carrots and onions into wedges. Toss them with half the oil and half the spice on a big tray. Use two trays if they lie on top of each other.", "Sny die aartappels, wortels en uie in skywe. Meng dit op ’n groot bakplaat met die helfte van die olie en die helfte van die speserye. Gebruik twee bakplate as dit op mekaar lê."],
    ["Rub the chicken with the rest of the oil, the spice and the herbs and lay it on the vegetables, skin up.", "Vryf die hoender met die res van die olie, die speserye en die kruie in en pak dit op die groente, met die vel na bo."],
    ["Roast for 55 minutes. Turn the vegetables once. The chicken is done when there is no pink at the bone of the thickest piece.", "Rooster dit 55 minute en draai die groente een keer om. Die hoender is gaar wanneer die dikste stuk nie meer pienk by die been is nie."],
  ]),
  r("chicken-stew-dumplings", ["Chicken stew with dumplings", "Hoenderbredie met kluitjies", "hoenderbredie-met-kluitjies"], "supper", "chicken", 5, 75, "chicken-pieces 1000g, onion 2, carrot 3, potato 3, stock-chicken 2, flour 250g, baking-powder 1tbsp, milk 200ml, margarine 30g, mixed-herbs 1tsp, oil 1tbsp", [
    ["Brown the chicken in the oil in a wide pot, then fry the chopped onions with it.", "Braai die hoender bruin in die olie in ’n wye pot en braai dan die gekapte uie daarby."],
    ["Add sliced carrots, potato chunks, herbs, the stock cubes and 1 litre of water. Simmer for 35 minutes.", "Voeg die gesnyde wortels, stukke aartappel, kruie, aftrekselblokkies en 1 liter water by. Laat dit 35 minute prut."],
    ["Rub the margarine into the flour, baking powder and a little salt. Mix to a soft, sticky dough with the milk.", "Vryf die margarien in die meel, bakpoeier en ’n bietjie sout in. Meng dit met die melk tot ’n sagte, taai deeg."],
    ["Drop spoonfuls on the simmering stew, put the lid on and don't lift it for 15 minutes. The chicken must have no pink at the bone.", "Skep lepels vol deeg op die bredie wat prut, sit die deksel op en moenie dit 15 minute lank lig nie. Die hoender mag nie meer pienk by die been wees nie."],
  ]),
  r("chutney-mayo-chicken", ["Chutney and mayonnaise chicken", "Hoender met blatjang en mayonnaise", "hoender-met-blatjang-en-mayonnaise"], "supper", "chicken", 5, 70, "chicken-pieces 1250g, chutney 100g, mayonnaise 100g, onion-soup 2tbsp, rice 375g, mixed-veg 400g", [
    ["Heat the oven to 180 °C. Put the chicken in an oven dish, skin up.", "Verhit die oond tot 180 °C. Pak die hoender in ’n oondbak, met die vel na bo."],
    ["Mix the chutney, mayonnaise, soup powder and half a cup of water. Pour it over.", "Meng die blatjang, mayonnaise, soppoeier en ’n halwe koppie water. Gooi dit oor."],
    ["Bake for 55 minutes until there is no pink at the bone. Spoon the sauce over the chicken halfway.", "Bak dit 55 minute tot daar geen pienk by die been oor is nie. Skep halfpad van die sous oor die hoender."],
    RICE_NOW,
    ["Boil the vegetables for 5 minutes and serve them with the rice, chicken and sauce.", "Kook die groente 5 minute en sit dit saam met die rys, hoender en sous voor."],
  ]),
  r("chicken-a-la-king", ["Chicken à la king", "Hoender à la king", "hoender-a-la-king"], "supper", "chicken", 4, 35, "chicken-fillet 500g, mushroom 200g, green-pepper 1, onion 1, margarine 30g, flour 3tbsp, milk 500ml, stock-chicken 1, rice 300g", [
    RICE,
    ["Cut the chicken into strips and fry them in half the margarine until cooked through. Take them out.", "Sny die hoender in repies en braai dit in die helfte van die margarien tot dit gaar is. Haal dit uit."],
    ["Fry the sliced onion, green pepper and mushrooms in the rest of the margarine. Sprinkle the flour over and stir.", "Braai die gesnyde ui, soetrissie en sampioene in die res van die margarien. Strooi die meel oor en roer."],
    ["Add the crumbled stock cube, then the milk bit by bit, stirring until thick.", "Voeg die fyngedrukte aftrekselblokkie by, dan die melk bietjie vir bietjie, en roer tot dit dik is."],
    ["Put the chicken back, heat through and serve on the rice.", "Sit die hoender terug, maak dit deurwarm en skep dit oor die rys."],
  ]),
  r("chicken-noodle-stir-fry", ["Quick chicken and cabbage noodles", "Vinnige noedels met hoender en kool", "noedels-met-hoender-en-kool"], "supper", "chicken", 4, 25, "chicken-fillet 400g, noodles-2min 4, cabbage 300g, carrot 2, garlic 2, soy-sauce 3tbsp, sweet-chilli 2tbsp, oil 2tbsp", [
    ["Cook the noodles without the flavour sachets, drain and rinse with cold water.", "Kook die noedels sonder die geurpakkies, dreineer dit en spoel dit met koue water af."],
    ["Cut the chicken into thin strips and fry in the oil on high heat for 5 to 6 minutes until no pink is left.", "Sny die hoender in dun repies en braai dit 5 tot 6 minute in die olie op hoë hitte tot daar geen pienk oor is nie."],
    ["Add shredded cabbage, carrot sticks and garlic and fry for 4 minutes. It must stay crisp.", "Voeg die gekerfde kool, wortelstokkies en knoffel by en braai dit 4 minute. Dit moet knapperig bly."],
    ["Stir in the noodles, soy sauce and sweet chilli sauce until hot.", "Roer die noedels, sojasous en soet brandrissiesous in tot alles warm is."],
  ]),
  r("chicken-macaroni-bake", ["Chicken and corn macaroni bake", "Macaroni met hoender en mielies uit die oond", "macaroni-met-hoender-en-mielies"], "supper", "chicken", 6, 55, "chicken-fillet 500g, macaroni 400g, corn-cream 1, onion 1, milk 400ml, flour 2tbsp, cheddar 120g, paprika 1tsp, oil 1tbsp", [
    ["Boil the macaroni in salted water until almost soft and drain it. Heat the oven to 180 °C.", "Kook die macaroni in soutwater tot dit amper sag is en dreineer dit. Verhit die oond tot 180 °C."],
    ["Fry the chopped onion and small cubes of chicken in the oil with the paprika and salt until the chicken is white right through.", "Braai die gekapte ui en klein blokkies hoender in die olie saam met die paprika en sout tot die hoender dwarsdeur wit is."],
    ["Stir in the flour, then the milk, and cook until it thickens. Add the sweetcorn.", "Roer die meel in, dan die melk, en kook dit tot dit dik word. Voeg die suikermielies by."],
    ["Mix with the macaroni and half the grated cheese in an oven dish. Put the rest of the cheese on top.", "Meng dit in ’n oondbak met die macaroni en die helfte van die gerasperde kaas. Strooi die res van die kaas bo-oor."],
    ["Bake for 25 minutes until golden.", "Bak dit 25 minute tot dit goudbruin is."],
  ]),
  r("easy-butter-chicken", ["Easy butter chicken", "Maklike botterhoender", "maklike-botterhoender"], "supper", "chicken", 4, 45, "chicken-fillet 600g, yoghurt 150g, onion 1, garlic 3, ginger 1tbsp, curry-powder 2tbsp, paprika 2tsp, tomato-paste 50g, cream 125ml, margarine 40g, rice 300g", [
    ["Mix the chicken cubes with the yoghurt, half the curry powder and a teaspoon of salt and leave it in the fridge while you chop the rest.", "Meng die hoenderblokkies met die jogurt, die helfte van die kerriepoeier en ’n teelepel sout en los dit in die yskas terwyl jy die res kap."],
    RICE,
    ["Fry the chopped onion in the margarine until soft. Add garlic, ginger, paprika and the rest of the curry powder.", "Braai die gekapte ui in die margarien tot dit sag is. Voeg die knoffel, gemmer, paprika en die res van die kerriepoeier by."],
    ["Add the chicken and cook for 8 minutes. Stir in the tomato paste and a cup of water and simmer for 10 minutes until the chicken is white right through.", "Voeg die hoender by en braai dit 8 minute. Roer die tamatiepasta en ’n koppie water in en laat dit 10 minute prut tot die hoender dwarsdeur wit is."],
    ["Add the cream, heat through and serve on the rice.", "Voeg die room by, maak dit deurwarm en skep dit oor die rys."],
  ]),
  r("chicken-breyani", ["Weekday chicken breyani", "Hoenderbreyani vir ’n weeksdag", "hoenderbreyani"], "supper", "chicken", 6, 90, "chicken-pieces 1000g, rice 400g, lentils 150g, potato 3, onion 3, yoghurt 200g, curry-powder 3tbsp, turmeric 1tsp, cinnamon 0.5tsp, garlic 4, eggs 4, oil 4tbsp", [
    ["Boil the lentils for 15 minutes. Add the rice, turmeric and a teaspoon of salt and boil for 8 minutes until half done. Drain.", "Kook die lensies 15 minute. Voeg die rys, borrie en ’n teelepel sout by en kook dit 8 minute tot dit halfgaar is. Dreineer dit."],
    ["Fry the sliced onions in the oil until dark brown and crisp. Keep half for the top.", "Braai die gesnyde uie in die olie tot dit donkerbruin en bros is. Hou die helfte vir bo-op."],
    ["Mix the chicken with the yoghurt, curry powder, cinnamon, garlic and a teaspoon of salt. Cook it in a wide pot with the potato quarters and the other half of the onions for 15 minutes.", "Meng die hoender met die jogurt, kerriepoeier, kaneel, knoffel en ’n teelepel sout. Kook dit 15 minute in ’n wye pot saam met die aartappelkwarte en die ander helfte van die uie."],
    ["Spread the rice and lentils over the chicken and potatoes. Sprinkle a cup of boiling water over.", "Skep die rys en lensies oor die hoender en aartappels. Sprinkel ’n koppie kookwater oor."],
    ["Cover tightly and steam on low heat for 40 minutes, until the potatoes are soft and the chicken has no pink at the bone. Boil the eggs for 9 minutes and serve them on top with the crisp onions.", "Maak die pot styf toe en stoom dit 40 minute op lae hitte, tot die aartappels sag is en die hoender nie meer pienk by die been is nie. Kook die eiers 9 minute en sit dit saam met die bros uie bo-op."],
  ]),
  r("chicken-wraps", ["Chicken and slaw wraps", "Tortillas met hoender en koolslaai", "tortillas-met-hoender-en-koolslaai"], "supper", "chicken", 4, 25, "chicken-fillet 400g, wraps 6, cabbage 250g, carrot 2, mayonnaise 3tbsp, sweet-chilli 2tbsp, chicken-spice 2tsp, oil 1tbsp", [
    ["Cut the chicken into strips, toss with the spice and fry in the oil for 8 minutes until no pink is left.", "Sny die hoender in repies, meng dit met die speserye en braai dit 8 minute in die olie tot daar geen pienk oor is nie."],
    ["Shred the cabbage finely, grate the carrots and mix both with the mayonnaise.", "Kerf die kool fyn, rasper die wortels en meng albei met die mayonnaise."],
    ["Warm the wraps in a dry pan. Fill with slaw and chicken, add sweet chilli sauce and roll up.", "Maak die tortillas in ’n droë pan warm. Vul dit met koolslaai en hoender, gooi soet brandrissiesous oor en rol dit op."],
  ]),
  r("chicken-mushroom-pasta", ["Creamy chicken and mushroom pasta", "Romerige pasta met hoender en sampioene", "pasta-met-hoender-en-sampioene"], "supper", "chicken", 5, 30, "chicken-fillet 500g, macaroni 400g, mushroom 250g, garlic 3, cream 250ml, stock-chicken 1, mixed-herbs 1tsp, margarine 20g", [
    ["Boil the pasta in salted water. Keep a cup of the water and drain the rest.", "Kook die pasta in soutwater. Hou ’n koppie van die water en dreineer die res."],
    ["Cut the chicken into strips and fry them in the margarine until brown and cooked through. Add the sliced mushrooms and garlic and fry until soft.", "Sny die hoender in repies en braai dit in die margarien tot dit bruin en gaar is. Voeg die gesnyde sampioene en knoffel by en braai dit tot dit sag is."],
    ["Add the cream, crumbled stock cube, herbs and half a cup of the pasta water. Simmer for 5 minutes.", "Voeg die room, fyngedrukte aftrekselblokkie, kruie en ’n halwe koppie van die pastawater by. Laat dit 5 minute prut."],
    ["Stir the pasta through the sauce.", "Roer die pasta deur die sous."],
  ]),
  r("chicken-cabbage-stew", ["Chicken and cabbage pot", "Hoender-en-koolpot", "hoender-en-koolpot"], "supper", "chicken", 5, 60, "chicken-pieces 1000g, cabbage 600g, potato 4, onion 1, stock-chicken 1, curry-powder 2tsp, oil 1tbsp", [
    ["Brown the chicken in the oil. Add the chopped onion and curry powder and fry until soft.", "Braai die hoender bruin in die olie. Voeg die gekapte ui en kerriepoeier by en braai dit tot dit sag is."],
    ["Add the halved potatoes, stock cube and 1 cup of water. Cover and simmer for 20 minutes.", "Voeg die gehalveerde aartappels, aftrekselblokkie en 1 koppie water by. Sit die deksel op en laat dit 20 minute prut."],
    ["Pile the shredded cabbage on top, cover again and cook for 20 minutes. It makes its own gravy.", "Pak die gekerfde kool bo-op, sit die deksel weer op en kook dit 20 minute. Dit maak sy eie sous."],
    ["Stir, check that the chicken has no pink at the bone, taste for salt and serve.", "Roer dit deur, maak seker dat die hoender nie meer pienk by die been is nie, proe of dit sout nodig het en skep op."],
  ]),
  r("chicken-potjie", ["Chicken and vegetable potjie", "Hoenderpotjie met groente", "hoenderpotjie"], "supper", "chicken", 6, 120, "chicken-pieces 1500g, onion 2, carrot 4, potato 5, green-beans 250g, mushroom 250g, garlic 4, stock-chicken 2, chutney 3tbsp, mixed-herbs 2tsp, oil 2tbsp", [
    ["Heat the oil in the potjie over medium coals (or in a heavy pot on the stove). Brown the chicken in two batches.", "Verhit die olie in die potjie oor matige kole (of in ’n swaar pot op die stoof). Braai die hoender in twee slae bruin."],
    ["Fry the onions and garlic, put the chicken back and add 2 cups of water with the stock cubes, chutney and herbs.", "Braai die uie en knoffel, sit die hoender terug en voeg 2 koppies water by, saam met die aftrekselblokkies, blatjang en kruie."],
    ["Pack the carrots in a layer, then the potatoes, the beans and the mushrooms on top.", "Pak die wortels in ’n laag, dan die aartappels, die groenbone en die sampioene bo-op."],
    ["Put the lid on and let it bubble softly for 75 minutes, until the chicken comes off the bone. Don't stir. Serve from the bottom up.", "Sit die deksel op en laat dit 75 minute saggies prut, tot die hoender van die been af val. Moenie roer nie. Skep van onder af op."],
  ], { tip: POTJIE }),
  r("peri-peri-livers-rolls", ["Peri-peri livers on rolls", "Peri-peri-hoenderlewers op broodjies", "peri-peri-hoenderlewers"], "supper", "chicken", 4, 25, "chicken-livers 500g, onion 1, garlic 3, peri-peri 60ml, tomato-paste 30g, cream 60ml, rolls 4, oil 1tbsp", [
    ["Fry the sliced onion in the oil, then add the garlic.", "Braai die gesnyde ui in die olie en voeg dan die knoffel by."],
    ["Turn up the heat, add the drained livers and brown them for 5 minutes.", "Draai die hitte hoër, voeg die gedreineerde lewers by en braai dit 5 minute bruin."],
    ["Add the peri-peri sauce, tomato paste and a splash of water. Simmer for 6 to 8 minutes until the thickest liver is not pink inside.", "Voeg die peri-peri-sous, tamatiepasta en ’n skeut water by. Laat dit 6 tot 8 minute prut tot die dikste lewer binne nie meer pienk is nie."],
    ["Stir in the cream and serve in or on the rolls.", "Roer die room in en sit dit in of op die broodjies voor."],
  ]),
  r("braai-chicken-slaw", ["Braai chicken with slaw and mealies", "Braaihoender met koolslaai en mielies", "braaihoender-met-koolslaai-en-mielies"], "supper", "chicken", 5, 90, "chicken-pieces 1250g, braai-spice 2tbsp, lemon 1, cabbage 400g, carrot 2, mayonnaise 80g, mealies 5, margarine 30g, oil 1tbsp", [
    ["Rub the chicken with the oil, lemon juice and spice. Leave it in the fridge while the wood burns down to coals.", "Vryf die hoender met die olie, suurlemoensap en speserye in. Los dit in die yskas terwyl die hout tot kole uitbrand."],
    ["Braai over medium coals for 40 to 50 minutes, bone side first, turning often. It is done when there is no pink at the bone. Put it on a clean plate, not the one the raw chicken was on.", "Braai dit 40 tot 50 minute oor matige kole, met die beenkant eerste, en draai dit dikwels. Dit is gaar as daar geen pienk by die been is nie. Sit dit op ’n skoon bord, nie die een waarop die rou hoender was nie."],
    ["Boil the mealies for 15 minutes and finish them on the grid with margarine.", "Kook die mielies 15 minute en braai dit op die rooster klaar met margarien."],
    ["Mix shredded cabbage and grated carrot with the mayonnaise.", "Meng die gekerfde kool en gerasperde wortel met die mayonnaise."],
  ]),

  // ---- mince
  r("spaghetti-bolognese", ["Spaghetti bolognese", "Spaghetti met bolognesesous", "spaghetti-bolognese"], "supper", "beef", 5, 45, "mince 500g, spaghetti 450g, onion 1, carrot 2, garlic 3, tomato-tin 1, tomato-paste 50g, stock-beef 1, mixed-herbs 2tsp, oil 1tbsp", [
    ["Fry the chopped onion and finely grated carrots in the oil until soft. Add the garlic.", "Braai die gekapte ui en fyn gerasperde wortels in die olie tot dit sag is. Voeg die knoffel by."],
    ["Add the mince and brown it well.", "Voeg die maalvleis by en braai dit goed bruin."],
    ["Add the tomatoes, tomato paste, stock cube, herbs and a cup of water. Simmer for 25 minutes.", "Voeg die tamaties, tamatiepasta, aftrekselblokkie, kruie en ’n koppie water by. Laat dit 25 minute prut."],
    ["Boil the spaghetti in salted water, drain and serve with the sauce.", "Kook die spaghetti in soutwater, dreineer dit en skep die sous oor."],
  ]),
  r("mince-lentil-spaghetti", ["Stretch-it bolognese with lentils", "Bolognese met lensies, om die vleis te rek", "bolognese-met-lensies"], "supper", "beef", 6, 55, "mince 300g, lentils 150g, spaghetti 500g, onion 2, carrot 2, garlic 3, tomato-onion 1, tomato-paste 50g, stock-beef 1, mixed-herbs 2tsp, oil 1tbsp", [
    ["Boil the lentils in unsalted water for 25 minutes until soft. Drain.", "Kook die lensies 25 minute in water sonder sout tot dit sag is. Dreineer dit."],
    ["Meanwhile fry the chopped onions, grated carrots and garlic in the oil. Add the mince and brown it.", "Braai intussen die gekapte uie, gerasperde wortels en knoffel in die olie. Voeg die maalvleis by en braai dit bruin."],
    ["Add the lentils, tomato and onion mix, tomato paste, stock cube, herbs and a cup of water. Simmer for 20 minutes.", "Voeg die lensies, tamatie-en-uie-mengsel, tamatiepasta, aftrekselblokkie, kruie en ’n koppie water by. Laat dit 20 minute prut."],
    ["Boil the spaghetti in salted water, drain it and serve the sauce on top. The lentils take the place of half the meat.", "Kook die spaghetti in soutwater, dreineer dit en skep die sous bo-oor. Die lensies kom in die plek van die helfte van die vleis."],
  ]),
  r("cottage-pie", ["Cottage pie", "Herderspastei met beesmaalvleis", "herderspastei"], "supper", "beef", 5, 70, "mince 500g, potato 6, onion 1, carrot 2, peas 150g, tomato-paste 30g, stock-beef 1, worcester 1tbsp, milk 100ml, margarine 40g, oil 1tbsp", [
    ["Peel the potatoes, cut them in chunks and boil them for 15 to 20 minutes until soft. Drain and mash them with the milk, margarine and salt. Heat the oven to 200 °C.", "Skil die aartappels, sny dit in stukke en kook dit 15 tot 20 minute tot dit sag is. Dreineer dit en druk dit fyn met die melk, margarien en sout. Verhit die oond tot 200 °C."],
    ["Fry the chopped onion and diced carrots in the oil, add the mince and brown it.", "Braai die gekapte ui en wortelblokkies in die olie, voeg die maalvleis by en braai dit bruin."],
    ["Add the tomato paste, stock cube, Worcester sauce and a cup of water. Simmer for 15 minutes and stir in the peas.", "Voeg die tamatiepasta, aftrekselblokkie, Worcestersous en ’n koppie water by. Laat dit 15 minute prut en roer die ertjies in."],
    ["Put the mince in an oven dish and spread the mash over it. Scratch lines in the top with a fork.", "Skep die maalvleis in ’n oondbak en smeer die kapokaartappels oor. Krap met ’n vurk strepe bo-op."],
    ["Bake for 25 minutes until the top is brown.", "Bak dit 25 minute tot dit bo bruin is."],
  ]),
  r("bobotie", ["Bobotie with yellow rice", "Bobotie met geelrys", "bobotie-met-geelrys"], "supper", "beef", 6, 70, "mince 700g, bread 2, milk 300ml, onion 2, curry-powder 2tbsp, turmeric 2tsp, chutney 4tbsp, vinegar 1tbsp, raisins 60g, eggs 2, bay-leaves 4, rice 450g, oil 2tbsp", [
    ["Heat the oven to 180 °C. Soak the bread in the milk, then squeeze it out and keep the milk.", "Verhit die oond tot 180 °C. Week die brood in die melk, druk dit dan uit en hou die melk."],
    ["Fry the chopped onions in the oil, add the curry powder and half the turmeric, then the mince. Fry until it is loose and brown.", "Braai die gekapte uie in die olie, voeg die kerriepoeier en die helfte van die borrie by, en dan die maalvleis. Braai dit tot dit los en bruin is."],
    ["Take off the heat and mix in the bread, chutney, vinegar, half the raisins and a teaspoon of salt. Press into an oven dish.", "Haal dit van die hitte af en meng die brood, blatjang, asyn, die helfte van die rosyne en ’n teelepel sout in. Druk dit in ’n oondbak vas."],
    ["Beat the eggs with the milk you kept (top up to 250 ml), pour over and stick in the bay leaves. Bake for 35 minutes until set.", "Klits die eiers met die melk wat jy gehou het (vul aan tot 250 ml), gooi dit oor en druk die lourierblare in. Bak dit 35 minute tot die eier gestol is."],
    ["Boil the rice in salted water with the rest of the turmeric and raisins for about 20 minutes and drain it.", "Kook die rys omtrent 20 minute in soutwater saam met die res van die borrie en rosyne en dreineer dit."],
  ]),
  r("savoury-mince-rice", ["Savoury mince and rice", "Geurige maalvleis en rys", "geurige-maalvleis-en-rys"], "supper", "beef", 4, 35, "mince 400g, rice 300g, onion 1, mixed-veg 250g, tomato-paste 30g, stock-beef 1, worcester 1tbsp, oil 1tbsp", [
    RICE,
    ["Fry the chopped onion in the oil, add the mince and brown it.", "Braai die gekapte ui in die olie, voeg die maalvleis by en braai dit bruin."],
    ["Add the vegetables, tomato paste, stock cube, Worcester sauce and 1.5 cups of water. Simmer for 15 minutes.", "Voeg die groente, tamatiepasta, aftrekselblokkie, Worcestersous en 1,5 koppies water by. Laat dit 15 minute prut."],
    ["Serve on the rice.", "Skep dit oor die rys."],
  ]),
  r("vetkoek-mince", ["Vetkoek with curry mince", "Vetkoek met kerriemaalvleis", "vetkoek-met-kerriemaalvleis"], "supper", "beef", 5, 105, "flour 500g, yeast 1, sugar 1tbsp, oil 500ml, mince 400g, onion 1, potato 1, curry-powder 1tbsp, chutney 2tbsp, tomato-paste 30g", [
    ["Mix the flour, yeast, sugar and 1 teaspoon of salt. Add about 320 ml of warm water and knead for 10 minutes to a soft dough. Cover it and let it rise for an hour.", "Meng die meel, gis, suiker en 1 teelepel sout. Voeg omtrent 320 ml louwarm water by en knie dit 10 minute tot ’n sagte deeg. Maak dit toe en laat dit ’n uur lank rys."],
    ["Fry the chopped onion in a spoon of oil with the curry powder, then the mince. Add a finely grated potato, tomato paste, chutney, salt and a cup of water. Simmer for 20 minutes until thick.", "Braai die gekapte ui in ’n lepel olie saam met die kerriepoeier, en dan die maalvleis. Voeg ’n fyn gerasperde aartappel, tamatiepasta, blatjang, sout en ’n koppie water by. Laat dit 20 minute prut tot dit dik is."],
    ["Heat the oil in a small, deep pot, no more than a third full, until a cube of bread browns in a minute. Stay with it. Shape 10 flat balls of dough.", "Verhit die olie in ’n klein, diep pot, nie meer as ’n derde vol nie, tot ’n blokkie brood binne ’n minuut bruin word. Bly daarby. Vorm 10 plat balle deeg."],
    ["Fry them a few at a time for about 3 minutes a side until deep golden and cooked in the middle. Drain on paper.", "Bak ’n paar op ’n slag, omtrent 3 minute aan elke kant, tot dit diep goudbruin en in die middel gaar is. Laat dit op papier dreineer."],
    ["Cut open and fill with the mince.", "Sny dit oop en vul dit met die maalvleis."],
  ], { tip: ["The price counts all the frying oil. Strain it when it is cold and you can use it once or twice more. If hot oil catches fire: heat off, lid on, and never any water.", "Die prys sluit al die braai-olie in. Gooi dit deur ’n sif wanneer dit koud is, dan kan jy dit nog een of twee keer gebruik. As warm olie aan die brand slaan: hitte af, deksel op, en nooit water nie."], noFood: true, fixed: ["oil"] }),
  r("frikkadelle-mash", ["Frikkadelle with mash and peas", "Frikkadelle met kapokaartappels en ertjies", "frikkadelle-met-kapokaartappels"], "supper", "beef", 5, 55, "mince 500g, bread 2, eggs 1, onion 2, potato 6, milk 150ml, margarine 30g, peas 250g, onion-soup 3tbsp, mixed-herbs 1tsp, worcester 1tbsp, oil 2tbsp", [
    ["Soak the bread in a little of the milk and mash it. Mix with the mince, egg, one grated onion, herbs and Worcester sauce.", "Week die brood in ’n bietjie van die melk en druk dit fyn. Meng dit met die maalvleis, eier, een gerasperde ui, kruie en Worcestersous."],
    ["Shape 12 balls and fry them in the oil until brown all over. Take them out.", "Vorm 12 balle en braai dit in die olie tot dit rondom bruin is. Haal dit uit."],
    ["Fry the other onion, sliced, in the same pan. Mix the soup powder with 1.5 cups of water and stir it in. Put the frikkadelle back and simmer for 15 minutes until no pink is left inside.", "Sny die ander ui en braai dit in dieselfde pan. Meng die soppoeier met 1,5 koppies water en roer dit in. Sit die frikkadelle terug en laat dit 15 minute prut tot daar binne geen pienk oor is nie."],
    ["Meanwhile boil the potatoes in chunks for 15 to 20 minutes. Mash them with the margarine and the rest of the milk.", "Kook intussen die aartappels 15 tot 20 minute in stukke. Druk dit fyn met die margarien en die res van die melk."],
    ["Boil the peas for 3 minutes and serve everything together.", "Kook die ertjies 3 minute en sit alles saam voor."],
  ]),
  r("mince-cabbage-bredie", ["Mince and cabbage bredie", "Maalvleis-en-koolbredie", "maalvleis-en-koolbredie"], "supper", "beef", 5, 45, "mince 500g, cabbage 700g, potato 4, onion 1, stock-beef 1, oil 1tbsp, rice 350g", [
    ["Fry the chopped onion in the oil, add the mince and brown it.", "Braai die gekapte ui in die olie, voeg die maalvleis by en braai dit bruin."],
    ["Add the potato cubes, stock cube and a cup of water. Simmer for 10 minutes.", "Voeg die aartappelblokkies, aftrekselblokkie en ’n koppie water by. Laat dit 10 minute prut."],
    ["Add the shredded cabbage and plenty of black pepper. Cover and cook for 20 minutes, stirring twice.", "Voeg die gekerfde kool en baie swartpeper by. Sit die deksel op, kook dit 20 minute en roer dit twee keer."],
    RICE_NOW,
  ]),
  r("mince-macaroni", ["Baked mince macaroni", "Macaroni met maalvleis uit die oond", "macaroni-met-maalvleis"], "supper", "beef", 6, 60, "mince 500g, macaroni 400g, onion 1, tomato-onion 1, tomato-paste 30g, mixed-herbs 1tsp, eggs 2, milk 300ml, cheddar 120g, oil 1tbsp", [
    ["Boil the macaroni in salted water and drain it. Heat the oven to 180 °C.", "Kook die macaroni in soutwater en dreineer dit. Verhit die oond tot 180 °C."],
    ["Fry the chopped onion and mince in the oil until brown. Add the tomato and onion mix, tomato paste, herbs and salt and simmer for 10 minutes.", "Braai die gekapte ui en maalvleis in die olie tot dit bruin is. Voeg die tamatie-en-uie-mengsel, tamatiepasta, kruie en sout by en laat dit 10 minute prut."],
    ["Layer the macaroni and the mince in an oven dish.", "Pak die macaroni en die maalvleis in lae in ’n oondbak."],
    ["Beat the eggs and milk, pour over and cover with the grated cheese. Bake for 30 minutes until the egg is set.", "Klits die eiers en melk, gooi dit oor en strooi die gerasperde kaas bo-oor. Bak dit 30 minute tot die eier gestol is."],
  ]),
  r("chilli-con-carne", ["Chilli mince and beans", "Chilli met maalvleis en bone", "chilli-met-maalvleis-en-bone"], "supper", "beef", 5, 45, "mince 400g, kidney-beans 1, tomato-tin 1, onion 1, green-pepper 1, garlic 3, cumin 2tsp, paprika 2tsp, chilli-flakes 1tsp, rice 350g, oil 1tbsp", [
    ["Fry the chopped onion and green pepper in the oil. Add the garlic and spices for one minute.", "Braai die gekapte ui en soetrissie in die olie. Voeg die knoffel en speserye by en braai dit een minuut."],
    ["Add the mince and brown it well.", "Voeg die maalvleis by en braai dit goed bruin."],
    ["Add the tomatoes, the drained beans, half a cup of water and salt. Simmer for 25 minutes.", "Voeg die tamaties, die gedreineerde bone, ’n halwe koppie water en sout by. Laat dit 25 minute prut."],
    RICE_NOW,
  ]),
  r("mince-tacos", ["Mince and bean wraps", "Tortillas met maalvleis en bone", "tortillas-met-maalvleis-en-bone"], "supper", "beef", 4, 30, "mince 300g, sugar-beans-tin 1, wraps 8, onion 1, tomato 2, lettuce 100g, cheddar 80g, cumin 2tsp, paprika 1tsp, chilli-flakes 0.5tsp, oil 1tbsp", [
    ["Fry the chopped onion in the oil, add the spices, the mince and salt, and fry until no pink is left.", "Braai die gekapte ui in die olie, voeg die speserye, maalvleis en sout by, en braai dit tot daar geen pienk oor is nie."],
    ["Add the drained beans and mash half of them into the meat with a splash of water. Heat for 5 minutes.", "Voeg die gedreineerde bone by en druk die helfte daarvan met ’n skeut water in die vleis fyn. Verhit dit 5 minute."],
    ["Warm the wraps. Fill with the mince, chopped tomato, lettuce and grated cheese.", "Maak die tortillas warm. Vul dit met die maalvleis, gekapte tamatie, blaarslaai en gerasperde kaas."],
  ]),
  r("home-burgers", ["Home-made burgers and chips", "Tuisgemaakte hamburgers en slaptjips", "hamburgers-en-slaptjips"], "supper", "beef", 4, 40, "mince 500g, rolls 4, chips 600g, onion 1, tomato 1, lettuce 60g, eggs 1, worcester 1tbsp, mayonnaise 2tbsp, tomato-sauce 2tbsp, oil 1tbsp", [
    ["Bake the chips on a tray at 220 °C for about 25 minutes until crisp.", "Bak die slaptjips omtrent 25 minute op ’n bakplaat by 220 °C tot dit bros is."],
    ["Mix the mince with the egg, Worcester sauce, salt and half the onion, grated. Shape 4 flat patties, wider than the rolls.", "Meng die maalvleis met die eier, Worcestersous, sout en die helfte van die ui, gerasper. Vorm 4 plat frikkadelle, wyer as die broodjies."],
    ["Fry them in the oil for 5 minutes a side until no pink is left inside. Fry the rest of the onion in rings next to them.", "Braai dit 5 minute aan elke kant in die olie tot daar binne geen pienk oor is nie. Braai die res van die ui in ringe daarnaas."],
    ["Build the burgers with lettuce, tomato, onion and the sauces.", "Bou die hamburgers met blaarslaai, tamatie, ui en die souse."],
  ]),
  r("mince-peas-curry", ["Mince and pea curry with roti", "Kerriemaalvleis met ertjies en roti", "kerriemaalvleis-met-ertjies-en-roti"], "supper", "beef", 4, 35, "mince 500g, peas 250g, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 0.5tsp, roti 5, oil 2tbsp", [
    ["Fry the chopped onion in the oil until golden, then the garlic, ginger and spices for a minute.", "Braai die gekapte ui in die olie tot dit goudbruin is, en dan die knoffel, gemmer en speserye ’n minuut lank."],
    ["Add the mince and fry until it is loose and brown.", "Voeg die maalvleis by en braai dit tot dit los en bruin is."],
    ["Add the grated tomatoes, a teaspoon of salt and half a cup of water and simmer for 15 minutes. Stir in the peas for the last 5.", "Voeg die gerasperde tamaties, ’n teelepel sout en ’n halwe koppie water by en laat dit 15 minute prut. Roer die ertjies vir die laaste 5 in."],
    ["Serve with warm rotis.", "Sit dit met warm roti’s voor."],
  ]),
  r("mince-butternut", ["Butternut stuffed with mince", "Botterskorsie gevul met maalvleis", "gevulde-botterskorsie"], "supper", "beef", 4, 80, "butternut 2, mince 400g, onion 1, garlic 2, spinach 200g, tomato-paste 30g, feta 80g, cinnamon 0.5tsp, oil 1tbsp", [
    ["Halve the butternuts, scoop out the seeds and roast them cut side down at 200 °C for 45 to 50 minutes, until a knife slides in.", "Halveer die botterskorsies, skep die pitte uit en rooster dit 45 tot 50 minute by 200 °C met die snykant na onder, tot ’n mes maklik ingaan."],
    ["Fry the chopped onion, garlic and mince in the oil until brown. Add the cinnamon, tomato paste, salt and half a cup of water and simmer for 10 minutes. Stir in the chopped spinach.", "Braai die gekapte ui, knoffel en maalvleis in die olie tot dit bruin is. Voeg die kaneel, tamatiepasta, sout en ’n halwe koppie water by en laat dit 10 minute prut. Roer die gekapte spinasie in."],
    ["Scoop a hollow in each half, mix the flesh with the mince and pile it back.", "Skep ’n holte in elke helfte uit, meng die pulp met die maalvleis en skep dit terug."],
    ["Crumble the feta over and bake for 10 more minutes.", "Krummel die fetakaas oor en bak dit nog 10 minute."],
  ]),

  // ---- stews and bredies
  r("beef-stew", ["Beef stew with potato and carrot", "Beesbredie met aartappels en wortels", "beesbredie"], "supper", "beef", 6, 155, "stew-beef 1000g, onion 2, carrot 4, potato 5, flour 4tbsp, stock-beef 2, tomato-paste 50g, bay-leaves 2, worcester 2tbsp, rice 400g, oil 2tbsp", [
    ["Toss the meat in the flour and brown it in the oil in batches.", "Rol die vleis in die meel en braai dit bietjies-bietjies bruin in die olie."],
    ["Fry the onions, then put the meat back with the tomato paste, stock cubes, bay leaves, Worcester sauce and 1 litre of water.", "Braai die uie en sit dan die vleis terug saam met die tamatiepasta, aftrekselblokkies, lourierblare, Worcestersous en 1 liter water."],
    ["Simmer very gently for 90 minutes with the lid on.", "Laat dit 90 minute baie stadig prut met die deksel op."],
    ["Add the carrots and potatoes in chunks and cook for 40 minutes more, until the meat is soft. Take the lid off towards the end if the gravy is thin.", "Voeg die wortels en aartappels in stukke by en kook dit nog 40 minute, tot die vleis sag is. Haal die deksel teen die einde af as die sous dun is."],
    RICE_NOW,
  ]),
  r("beef-potjie", ["Beef and vegetable potjie", "Beespotjie met groente", "beespotjie"], "supper", "beef", 6, 210, "stew-beef 1200g, onion 3, garlic 4, carrot 4, potato 6, butternut 0.5, green-beans 250g, stock-beef 2, tomato-paste 50g, chutney 2tbsp, mixed-herbs 2tsp, oil 2tbsp", [
    ["Heat the oil in the potjie and brown the meat a few pieces at a time.", "Verhit die olie in die potjie en braai die vleis ’n paar stukke op ’n slag bruin."],
    ["Fry the onions and garlic, put the meat back and add 3 cups of water, the stock cubes, tomato paste, chutney and herbs.", "Braai die uie en knoffel, sit die vleis terug en voeg 3 koppies water, die aftrekselblokkies, tamatiepasta, blatjang en kruie by."],
    ["Let it simmer over low coals for 2 hours. A soft bubble is enough. Add a little boiling water if it gets dry.", "Laat dit 2 uur oor lae kole prut. ’n Sagte borrel is genoeg. Gooi ’n bietjie kookwater by as dit droog word."],
    ["Pack the carrots, potatoes, butternut and beans in layers. Cook for another hour without stirring.", "Pak die wortels, aartappels, botterskorsie en groenbone in lae. Kook dit nog ’n uur sonder om te roer."],
  ], { tip: POTJIE }),
  r("tomato-bredie", ["Tomato bredie", "Tamatiebredie", "tamatiebredie"], "supper", "lamb", 6, 150, "stew-lamb 1000g, onion 2, tomato-tin 2, potato 5, sugar 1tbsp, vinegar 1tbsp, garlic 3, stock-beef 1, rice 400g, oil 1tbsp", [
    ["Brown the meat in the oil, then fry the onions and garlic with it.", "Braai die vleis bruin in die olie en braai dan die uie en knoffel daarby."],
    ["Add the tomatoes, sugar, vinegar, stock cube and a cup of water. Simmer on low for 90 minutes.", "Voeg die tamaties, suiker, asyn, aftrekselblokkie en ’n koppie water by. Laat dit 90 minute op lae hitte prut."],
    ["Add the potatoes in chunks and cook for 40 minutes until everything is soft and the sauce is thick.", "Voeg die aartappels in stukke by en kook dit 40 minute tot alles sag en die sous dik is."],
    RICE_NOW,
  ]),
  r("green-bean-bredie", ["Green bean bredie", "Groenboontjiebredie", "groenboontjiebredie"], "supper", "lamb", 5, 130, "stew-lamb 800g, green-beans 600g, potato 4, onion 2, stock-beef 1, margarine 20g, oil 1tbsp, rice 350g", [
    ["Brown the meat and onions in the oil. Add 3 cups of water and the stock cube and simmer for 75 minutes.", "Braai die vleis en uie bruin in die olie. Voeg 3 koppies water en die aftrekselblokkie by en laat dit 75 minute prut."],
    ["Add the cut beans and the potatoes in chunks and cook for 40 minutes until very soft.", "Voeg die gesnyde groenbone en die aartappels in stukke by en kook dit 40 minute tot dit baie sag is."],
    RICE_NOW,
    ["Mash the bredie lightly with the margarine and plenty of pepper and serve it on the rice.", "Druk die bredie liggies fyn met die margarien en baie peper en skep dit oor die rys."],
  ]),
  r("mutton-curry", ["Mutton curry", "Skaapkerrie", "skaapkerrie"], "supper", "lamb", 6, 135, "stew-lamb 1000g, potato 4, onion 2, tomato 4, garlic 5, ginger 2tbsp, curry-powder 4tbsp, turmeric 1tsp, cinnamon 1tsp, coriander 20g, rice 450g, oil 3tbsp", [
    ["Brown the sliced onions in the oil. Add garlic, ginger and the spices and stir until they smell good.", "Braai die gesnyde uie bruin in die olie. Voeg die knoffel, gemmer en speserye by en roer tot dit lekker ruik."],
    ["Add the meat and turn it in the spices for 10 minutes. Add the grated tomatoes and 1.5 teaspoons of salt.", "Voeg die vleis by en draai dit 10 minute in die speserye om. Voeg die gerasperde tamaties en 1,5 teelepels sout by."],
    ["Add 2 cups of boiling water and simmer on low for 75 minutes. Meat from an older sheep can take half an hour longer.", "Gooi 2 koppies kookwater by en laat dit 75 minute op lae hitte prut. Vleis van ’n ouer skaap kan ’n halfuur langer vat."],
    ["Add the halved potatoes and cook for 30 minutes until they and the meat are soft. Scatter the chopped coriander over.", "Voeg die gehalveerde aartappels by en kook dit 30 minute tot dit en die vleis sag is. Strooi die gekapte koljander oor."],
    RICE_NOW,
  ]),

  // ---- pork, wors and quick meat
  r("pork-chops-apple", ["Pork chops with apple and mash", "Varktjops met appel en kapokaartappels", "varktjops-met-appel"], "supper", "pork", 4, 45, "pork-chops 800g, apple 2, onion 1, potato 6, milk 100ml, margarine 40g, mustard 1tbsp, sugar 1tsp, oil 1tbsp", [
    ["Boil the potatoes in chunks for 15 to 20 minutes and mash them with the milk, salt and half the margarine.", "Kook die aartappels 15 tot 20 minute in stukke en druk dit fyn met die melk, sout en die helfte van die margarien."],
    ["Salt the chops, spread with mustard and fry them in the oil for 5 to 6 minutes a side until cooked through at the bone. Keep warm.", "Sout die tjops, smeer mosterd aan en braai dit 5 tot 6 minute aan elke kant in die olie tot dit by die been gaar is. Hou dit warm."],
    ["Fry the onion and apple slices in the rest of the margarine with the sugar until soft and golden. Add a splash of water and stir loose what sticks to the pan.", "Braai die ui- en appelskywe in die res van die margarien saam met die suiker tot dit sag en goudbruin is. Gooi ’n skeut water in en roer los wat aan die pan vassit."],
    ["Serve the chops on the mash with the apple on top.", "Sit die tjops op die kapokaartappels voor, met die appel bo-op."],
  ]),
  r("sticky-pork-rice", ["Sticky pork strips with rice and beans", "Taai varkrepies met rys en groenbone", "taai-varkrepies-met-rys"], "supper", "pork", 4, 35, "pork-chops 700g, soy-sauce 3tbsp, honey 2tbsp, garlic 3, vinegar 1tbsp, green-beans 300g, corn-flour 1tsp, rice 300g, oil 1tbsp", [
    RICE,
    ["Cut the meat off the bones in strips. Fry the strips and the bones in two batches in the oil on high heat, 6 to 8 minutes each, until brown and cooked through. Take the bones out.", "Sny die vleis in repies van die bene af. Braai die repies en die bene in twee slae in die olie op hoë hitte, 6 tot 8 minute elk, tot dit bruin en gaar is. Haal die bene uit."],
    ["Mix the soy sauce, honey, garlic, vinegar, corn flour and half a cup of water. Pour it in and boil until sticky.", "Meng die sojasous, heuning, knoffel, asyn, mielieblom en ’n halwe koppie water. Gooi dit in en kook dit tot dit taai is."],
    ["Boil or steam the green beans for 6 minutes and serve everything on the rice.", "Kook of stoom die groenbone 6 minute en sit alles op die rys voor."],
  ]),
  r("wors-mash-gravy", ["Wors, mash and onion gravy", "Wors, kapokaartappels en uiesous", "wors-en-kapokaartappels"], "supper", "beef", 4, 40, "boerewors 600g, potato 6, milk 100ml, margarine 30g, onion 2, onion-soup 3tbsp, green-beans 300g, oil 1tbsp", [
    ["Boil the potatoes in chunks for 15 to 20 minutes and mash them with the milk, margarine and salt.", "Kook die aartappels 15 tot 20 minute in stukke en druk dit fyn met die melk, margarien en sout."],
    ["Fry the wors in the oil for about 12 minutes until no pink is left inside, then take it out.", "Braai die wors omtrent 12 minute in die olie tot daar binne geen pienk oor is nie, en haal dit dan uit."],
    ["Fry the sliced onions in the same pan until brown. Mix the soup powder with 1.5 cups of water, add and stir until thick.", "Braai die gesnyde uie in dieselfde pan tot dit bruin is. Meng die soppoeier met 1,5 koppies water, gooi dit by en roer tot dit dik is."],
    ["Boil the green beans for 6 to 8 minutes and serve them with it.", "Kook die groenbone 6 tot 8 minute en sit dit daarby voor."],
  ]),
  r("boerie-rolls", ["Boerie rolls with onion relish", "Boereworsrolle met uiesmoor", "boereworsrolle"], "supper", "beef", 4, 30, "boerewors 600g, rolls 4, onion 2, tomato 2, sugar 1tbsp, vinegar 1tbsp, mustard 1tbsp, tomato-sauce 2tbsp, oil 1tbsp", [
    ["Fry the sliced onions slowly in the oil for 10 minutes. Add chopped tomatoes, sugar and vinegar and cook until sticky.", "Braai die gesnyde uie 10 minute stadig in die olie. Voeg die gekapte tamaties, suiker en asyn by en kook dit tot dit taai is."],
    ["Braai or fry the wors for about 12 minutes, turning once, until no pink is left inside.", "Braai die wors omtrent 12 minute oor die kole of in ’n pan en draai dit een keer om, tot daar binne geen pienk oor is nie."],
    ["Cut the wors to fit the rolls and top with the relish, mustard and tomato sauce.", "Sny die wors dat dit in die broodjies pas en skep die uiesmoor, mosterd en tamatiesous bo-op."],
  ]),
  r("bangers-beans-mash", ["Sausages, beans and mash", "Worsies, boontjies en kapokaartappels", "worsies-boontjies-en-kapokaartappels"], "supper", "pork", 4, 35, "bangers 500g, baked-beans 1, potato 6, milk 100ml, margarine 30g, onion 1, oil 1tbsp", [
    ["Boil the potatoes in chunks for 15 to 20 minutes and mash them with the milk, margarine and salt.", "Kook die aartappels 15 tot 20 minute in stukke en druk dit fyn met die melk, margarien en sout."],
    ["Fry the sausages slowly in the oil for 15 to 20 minutes, turning them, until brown all over and no pink is left inside.", "Braai die worsies 15 tot 20 minute stadig in die olie en draai dit om tot dit rondom bruin is en daar binne geen pienk oor is nie."],
    ["Fry the sliced onion in the same pan and stir in the beans until hot.", "Braai die gesnyde ui in dieselfde pan en roer die boontjies in tot dit warm is."],
  ]),
  r("vienna-macaroni", ["Vienna and tomato macaroni", "Macaroni met Weense worsies en tamatie", "macaroni-met-weense-worsies"], "supper", "pork", 5, 25, "viennas 6, macaroni 400g, onion 1, tomato-onion 1, tomato-sauce 3tbsp, cheddar 60g, oil 1tbsp", [
    ["Boil the macaroni in salted water. Keep a cup of the water and drain the rest.", "Kook die macaroni in soutwater. Hou ’n koppie van die water en dreineer die res."],
    ["Fry the chopped onion and sliced viennas in the oil until the edges brown.", "Braai die gekapte ui en gesnyde worsies in die olie tot die rande bruin word."],
    ["Add the tomato and onion mix, the tomato sauce and half of the water you kept, and simmer for 5 minutes.", "Voeg die tamatie-en-uie-mengsel, die tamatiesous en die helfte van die water wat jy gehou het by en laat dit 5 minute prut."],
    ["Stir in the macaroni, with more of the water if it looks dry, and top with grated cheese.", "Roer die macaroni in, met nog van die water as dit droog lyk, en strooi gerasperde kaas oor."],
  ]),
  r("kota", ["Kota (kasi quarter)", "Kota (’n gevulde kwartbrood)", "kota"], "supper", "pork", 4, 40, "bread-unsliced 1, chips 600g, polony 200g, viennas 4, chutney 3tbsp, cheddar 60g, tomato-sauce 2tbsp, oil 1tbsp", [
    ["Bake the chips at 220 °C for about 25 minutes until crisp and salt them.", "Bak die slaptjips omtrent 25 minute by 220 °C tot dit bros is en sout dit."],
    ["Fry the polony in thick slices and the viennas cut lengthwise in the oil until brown and hot.", "Braai dik skywe polonie en die worsies, in die lengte gesny, in die olie tot dit bruin en warm is."],
    ["Cut the loaf into quarters and hollow out each one. Keep the soft bread for the lid.", "Sny die brood in kwarte en hol elkeen uit. Hou die sagte brood vir die deksel."],
    ["Fill with chips, chutney, polony, vienna and cheese. Finish with tomato sauce and close with the lid.", "Vul dit met slaptjips, blatjang, polonie, worsie en kaas. Gooi tamatiesous oor en maak dit met die deksel toe."],
  ], { tip: ["Atchar instead of chutney makes it the real thing. Not every store we follow sells it.", "Met atjar in plaas van blatjang is dit die ware Jakob. Nie elke winkel wat ons volg, verkoop dit nie."] }),
  r("carbonara-style-pasta", ["Bacon and egg spaghetti", "Spaghetti met spek en eier", "spaghetti-met-spek-en-eier"], "supper", "pork", 4, 25, "spaghetti 400g, bacon 200g, eggs 3, cheddar 80g, garlic 2, oil 1tbsp", [
    ["Boil the spaghetti in salted water. Keep half a cup of the water.", "Kook die spaghetti in soutwater. Hou ’n halwe koppie van die water."],
    ["Fry the chopped bacon in the oil until crisp. Add the garlic for the last minute.", "Braai die gekapte spek in die olie tot dit bros is. Voeg die knoffel vir die laaste minuut by."],
    ["Beat the eggs with the finely grated cheese and black pepper.", "Klits die eiers met die fyn gerasperde kaas en swartpeper."],
    ["Take the pan off the heat. Toss the hot spaghetti with the bacon, then with the egg and a splash of the water until it is creamy. Don't let the egg scramble.", "Haal die pan van die hitte af. Meng die warm spaghetti met die spek, en dan met die eier en ’n skeut van die water tot dit romerig is. Moenie dat die eier skif nie."],
  ], { tip: ["The egg is only lightly cooked. For small children, pregnant women, and old or sick people, put the pan back on low heat and stir until the egg is set.", "Die eier is net liggies gaar. Vir klein kinders, swanger vroue en ou of siek mense: sit die pan terug op lae hitte en roer tot die eier gestol is."] }),
  r("chicken-bunny", ["Chicken bunny chow", "Bunny chow met hoender", "bunny-chow-met-hoender"], "supper", "chicken", 4, 50, "chicken-fillet 500g, bread-unsliced 1, potato 3, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 0.5tsp, carrot 1, vinegar 1tbsp, oil 2tbsp", [
    ["Brown the sliced onion in the oil, add the garlic, ginger and spices, then the chicken cubes and a teaspoon of salt.", "Braai die gesnyde ui bruin in die olie, voeg die knoffel, gemmer en speserye by, en dan die hoenderblokkies en ’n teelepel sout."],
    ["Add grated tomatoes, small potato cubes and 1.5 cups of water. Simmer for 25 minutes until the chicken is cooked through and the potato starts to thicken the gravy.", "Voeg die gerasperde tamaties, klein aartappelblokkies en 1,5 koppies water by. Laat dit 25 minute prut tot die hoender gaar is en die aartappel die sous begin verdik."],
    ["Quarter the loaf and hollow it out.", "Sny die brood in kwarte en hol dit uit."],
    ["Fill with curry and put the bread back on top. Serve with grated carrot in vinegar.", "Vul dit met kerrie en sit die brood weer bo-op. Sit dit voor met gerasperde wortel in asyn."],
  ]),
];
