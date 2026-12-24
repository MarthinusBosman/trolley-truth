/** Fish and meat-free suppers. Written for this site. Every text is [English, Afrikaans]; a name also has its address in Afrikaans. */
import type { Recipe } from "../types.ts";
import { r } from "./read.ts";
import { PAP_400, PAP_450, RICE, RICE_NOW, SAMP, SOAK_BEANS, SOAK_BOTH, SOAK_SAMP, SOFT_EGG, THAW } from "./say.ts";

export const MEATLESS: Recipe[] = [
  // ---- fish
  r("pap-pilchards", ["Pilchard smoor on pap", "Gesmoorde pilchards op pap", "gesmoorde-pilchards-op-pap"], "supper", "fish", 4, 45, "maize-meal 400g, pilchards 1, onion 2, green-pepper 1, tomato 2, curry-powder 2tsp, sugar 1tsp, oil 1tbsp", [
    PAP_400,
    ["Fry the sliced onions and green pepper in the oil with the curry powder.", "Braai die gesnyde uie en soetrissie in die olie saam met die kerriepoeier."],
    ["Add the chopped tomatoes, sugar and salt and cook for 10 minutes.", "Voeg die gekapte tamaties, suiker en sout by en kook dit 10 minute."],
    ["Break the fish into big pieces and add it with its sauce. Heat for 5 minutes without stirring it to bits. Serve on the pap.", "Breek die vis in groot stukke en voeg dit saam met die sous by. Verhit dit 5 minute sonder om dit stukkend te roer. Skep dit oor die pap."],
  ]),
  r("pilchard-fishcakes", ["Pilchard fishcakes", "Viskoekies met pilchards", "viskoekies-met-pilchards"], "supper", "fish", 4, 50, "pilchards 1, potato 4, onion 1, eggs 1, breadcrumbs 60g, parsley 10g, lemon 1, cabbage 300g, carrot 1, mayonnaise 3tbsp, oil 4tbsp", [
    ["Boil the potatoes in chunks for 15 to 20 minutes, drain them and mash them dry.", "Kook die aartappels 15 tot 20 minute in stukke, dreineer dit en druk dit droog fyn."],
    ["Drain the fish well, take out the big bones if you like, and mix it with the mash, grated onion, egg, chopped parsley and salt.", "Dreineer die vis goed, haal die groot grate uit as jy wil, en meng dit met die fyngedrukte aartappel, gerasperde ui, eier, gekapte pietersielie en sout."],
    ["Shape 12 cakes, press them in the crumbs and fry them in the oil for 3 minutes a side until brown and hot in the middle.", "Vorm 12 koekies, druk dit in die krummels en braai dit 3 minute aan elke kant in die olie tot dit bruin en in die middel warm is."],
    ["Shred the cabbage, grate the carrot and mix them with the mayonnaise. Serve with lemon.", "Kerf die kool, rasper die wortel en meng dit met die mayonnaise. Sit dit met suurlemoen voor."],
  ]),
  r("pilchard-rice-curry", ["Tinned fish curry", "Kerrievis uit ’n blik", "kerrievis-uit-n-blik"], "supper", "fish", 4, 35, "pilchards 1, rice 300g, onion 1, tomato 2, potato 2, garlic 3, curry-powder 1.5tbsp, turmeric 0.5tsp, oil 2tbsp", [
    RICE,
    ["Fry the chopped onion in the oil, then the garlic and spices. Add the grated tomatoes, potatoes in small cubes, salt and a cup of water. Simmer for 15 minutes until the potato is soft.", "Braai die gekapte ui in die olie, en dan die knoffel en speserye. Voeg die gerasperde tamaties, aartappels in klein blokkies, sout en ’n koppie water by. Laat dit 15 minute prut tot die aartappel sag is."],
    ["Slide in the fish with its sauce and heat for 5 minutes with the lid on.", "Skuif die vis met die sous in en verhit dit 5 minute met die deksel op."],
    ["Serve on the rice.", "Skep dit oor die rys."],
  ]),
  r("pilchard-pasta", ["Pilchard and chilli spaghetti", "Spaghetti met pilchards en brandrissie", "spaghetti-met-pilchards"], "supper", "fish", 4, 25, "pilchards 1, spaghetti 400g, onion 1, garlic 3, chilli-flakes 0.5tsp, tomato-paste 50g, parsley 10g, oil 2tbsp", [
    ["Boil the spaghetti in salted water and keep a cup of the water.", "Kook die spaghetti in soutwater en hou ’n koppie van die water."],
    ["Fry the chopped onion, garlic and chilli in the oil.", "Braai die gekapte ui, knoffel en brandrissie in die olie."],
    ["Add the tomato paste and the sauce from the tin with some pasta water. Simmer for 3 minutes.", "Voeg die tamatiepasta en die sous uit die blik by, met ’n bietjie van die pastawater. Laat dit 3 minute prut."],
    ["Add the fish in pieces and heat it through, then add the spaghetti and chopped parsley.", "Voeg die vis in stukke by en maak dit deurwarm, en voeg dan die spaghetti en gekapte pietersielie by."],
  ]),
  r("tuna-pasta-bake", ["Tuna and sweetcorn pasta bake", "Oondpasta met tuna en suikermielies", "oondpasta-met-tuna"], "supper", "fish", 5, 55, "tuna 2, macaroni 400g, corn-cream 1, onion 1, margarine 30g, flour 3tbsp, milk 500ml, cheddar 120g, bread 2, paprika 0.5tsp", [
    ["Boil the pasta in salted water until almost done and drain it. Heat the oven to 190 °C.", "Kook die pasta in soutwater tot dit amper gaar is en dreineer dit. Verhit die oond tot 190 °C."],
    ["Fry the chopped onion in the margarine, stir in the flour, then add the milk slowly and stir until thick. Season with salt.", "Braai die gekapte ui in die margarien, roer die meel in, voeg dan die melk stadig by en roer tot dit dik is. Geur dit met sout."],
    ["Mix in the sweetcorn, drained tuna, half the cheese and the pasta. Put it in an oven dish.", "Meng die suikermielies, gedreineerde tuna, die helfte van die kaas en die pasta in. Skep dit in ’n oondbak."],
    ["Top with crumbled bread, the rest of the cheese and the paprika. Bake for 25 minutes.", "Strooi die gekrummelde brood, die res van die kaas en die paprika oor. Bak dit 25 minute."],
  ]),
  r("tuna-corn-fritters", ["Tuna and corn fritters", "Tuna-en-mieliekoekies", "tuna-en-mieliekoekies"], "supper", "fish", 4, 35, "tuna 1, corn-tin 1, flour 150g, baking-powder 1tsp, eggs 2, milk 100ml, onion 0.5, cabbage 250g, carrot 1, mayonnaise 3tbsp, oil 4tbsp", [
    ["Mix the flour, baking powder and a little salt with the eggs and milk to a thick batter.", "Meng die meel, bakpoeier en ’n bietjie sout met die eiers en melk tot ’n dik beslag."],
    ["Stir in the drained tuna, drained corn and grated onion.", "Roer die gedreineerde tuna, gedreineerde mielies en gerasperde ui in."],
    ["Shred the cabbage, grate the carrot and mix them with the mayonnaise.", "Kerf die kool, rasper die wortel en meng dit met die mayonnaise."],
    ["Fry big spoonfuls of the batter in the oil for 3 minutes a side until golden and set in the middle. Serve with the slaw.", "Braai groot lepels vol van die beslag 3 minute aan elke kant in die olie tot dit goudbruin en in die middel gaar is. Sit dit met die koolslaai voor."],
  ]),
  r("hake-chips", ["Oven hake and chips", "Stokvis en skyfies uit die oond", "stokvis-en-skyfies"], "supper", "fish", 4, 60, "hake 600g, potato 6, flour 4tbsp, eggs 1, breadcrumbs 80g, lemon 1, peas 250g, mayonnaise 3tbsp, oil 4tbsp", [
    THAW,
    ["Heat the oven to 220 °C. Cut the potatoes into chips, toss them with half the oil and salt and bake for 40 minutes. Turn them once.", "Verhit die oond tot 220 °C. Sny die aartappels in skyfies, meng dit met die helfte van die olie en sout en bak dit 40 minute. Draai dit een keer om."],
    ["Dry the thawed fish. Dip it in the flour, then the beaten egg, then the crumbs.", "Druk die ontdooide vis droog. Doop dit in die meel, dan in die geklitste eier, en dan in die krummels."],
    ["Put it on an oiled tray, sprinkle with the rest of the oil and bake it with the chips for the last 20 minutes. It is done when it flakes in the thickest part.", "Pak dit op ’n gesmeerde bakplaat, sprinkel die res van die olie oor en bak dit vir die laaste 20 minute saam met die skyfies. Dit is gaar as die dikste deel maklik uitmekaarval."],
    ["Boil the peas for 3 minutes and serve with lemon and mayonnaise.", "Kook die ertjies 3 minute en sit alles met suurlemoen en mayonnaise voor."],
  ]),
  r("cape-fish-curry", ["Cape fish curry", "Kaapse kerrievis", "kaapse-kerrievis"], "supper", "fish", 4, 45, "hake 600g, onion 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 1tsp, apricot-jam 1tbsp, vinegar 1tbsp, coconut-milk 1, rice 300g, oil 2tbsp", [
    THAW,
    RICE_NOW,
    ["Fry the sliced onions in the oil until soft and golden. Add the garlic, ginger and spices.", "Braai die gesnyde uie in die olie tot dit sag en goudbruin is. Voeg die knoffel, gemmer en speserye by."],
    ["Add the coconut milk, jam, vinegar and a teaspoon of salt and simmer for 10 minutes.", "Voeg die klappermelk, konfyt, asyn en ’n teelepel sout by en laat dit 10 minute prut."],
    ["Lay the thawed fish in the sauce, cover and cook gently for 10 minutes until it flakes in the thickest part. Serve on the rice.", "Pak die ontdooide vis in die sous, sit die deksel op en kook dit 10 minute saggies tot die dikste deel maklik uitmekaarval. Skep dit oor die rys."],
  ]),
  r("tuna-fried-rice", ["Tuna fried rice", "Gebraaide rys met tuna", "gebraaide-rys-met-tuna"], "supper", "fish", 4, 45, "rice 300g, tuna 1, eggs 2, mixed-veg 250g, onion 1, garlic 2, soy-sauce 3tbsp, oil 2tbsp", [
    RICE,
    ["Spread the rice out on a tray for 10 minutes so that it dries.", "Sprei die rys 10 minute op ’n bakplaat uit sodat dit kan droog word."],
    ["Scramble the eggs in a little of the oil and take them out.", "Maak roereier in ’n bietjie van die olie en haal dit uit."],
    ["Fry the chopped onion, garlic and vegetables in the rest of the oil on high heat for 5 minutes. Add the rice and soy sauce and fry until it steams.", "Braai die gekapte ui, knoffel en groente 5 minute in die res van die olie op hoë hitte. Voeg die rys en sojasous by en braai dit tot dit stoom."],
    ["Stir in the drained tuna and the egg.", "Roer die gedreineerde tuna en die eier in."],
  ], { tip: ["Rice from yesterday works even better, but only if it went into the fridge within an hour after cooking.", "Gister se rys werk selfs beter, maar net as dit binne ’n uur ná die kook in die yskas was."] }),

  // ---- beans and lentils
  r("umngqusho", ["Umngqusho (samp and beans)", "Umngqusho (stampmielies en bone)", "umngqusho"], "supper", "beans", 6, 150, "samp 300g, sugar-beans 300g, onion 2, potato 3, stock-veg 2, margarine 40g, oil 1tbsp", [
    ["Drain the soaked samp and beans and cover them with plenty of fresh water in a pot of at least 5 litres. Boil hard for 10 minutes, then gently for 90 minutes. Add boiling water when it gets low.", "Gooi die weekwater af en bedek die stampmielies en bone met baie vars water in ’n pot van minstens 5 liter. Kook dit 10 minute vinnig en dan 90 minute stadig. Gooi kookwater by as dit min word."],
    ["Fry the chopped onions in the oil until golden and add them with the potato cubes and stock cubes.", "Braai die gekapte uie in die olie tot dit goudbruin is en voeg dit saam met die aartappelblokkies en aftrekselblokkies by."],
    ["Cook for 30 to 40 minutes more until soft and creamy. Stir so that it doesn't catch.", "Kook dit nog 30 tot 40 minute tot dit sag en romerig is. Roer sodat dit nie aanbrand nie."],
    ["Stir in the margarine and salt it at the end.", "Roer die margarien in en voeg die sout heel laaste by."],
  ], { ahead: SOAK_BOTH, tip: SAMP }),
  r("sugar-bean-stew", ["Sugar bean stew with pap", "Suikerboonbredie met pap", "suikerboonbredie-met-pap"], "supper", "beans", 5, 120, "sugar-beans 400g, maize-meal 450g, onion 2, carrot 2, green-pepper 1, tomato-onion 1, curry-powder 1tbsp, stock-veg 1, oil 2tbsp", [
    ["Drain the soaked beans and cover them with fresh water without salt. Boil hard for 10 minutes, then gently for about 70 minutes until soft.", "Gooi die weekwater af en bedek die bone met vars water sonder sout. Kook dit 10 minute vinnig en dan omtrent 70 minute stadig tot dit sag is."],
    ["Fry the chopped onions, green pepper and grated carrots in the oil with the curry powder.", "Braai die gekapte uie, soetrissie en gerasperde wortels in die olie saam met die kerriepoeier."],
    ["Add the tomato and onion mix, the stock cube and the beans with 2 cups of their water. Simmer for 25 minutes. Mash a few beans to thicken it and taste for salt.", "Voeg die tamatie-en-uie-mengsel, die aftrekselblokkie en die bone by, met 2 koppies van die bone se water. Laat dit 25 minute prut. Druk ’n paar bone fyn om dit te verdik en proe of dit sout nodig het."],
    PAP_450,
  ], { ahead: SOAK_BEANS }),
  r("chakalaka-pap", ["Home-made chakalaka with pap", "Tuisgemaakte chakalaka met pap", "chakalaka-met-pap"], "supper", "beans", 5, 45, "maize-meal 450g, onion 2, green-pepper 1, carrot 3, chilli 1, garlic 3, curry-powder 1tbsp, tomato-tin 1, baked-beans 1, oil 2tbsp", [
    PAP_450,
    ["Fry the chopped onions, green pepper and chilli in the oil. Add the garlic and curry powder.", "Braai die gekapte uie, soetrissie en brandrissie in die olie. Voeg die knoffel en kerriepoeier by."],
    ["Add the grated carrots, tomatoes and salt and cook for 12 minutes.", "Voeg die gerasperde wortels, tamaties en sout by en kook dit 12 minute."],
    ["Stir in the beans and heat through. Serve with the pap. What is left is good cold, straight from the fridge.", "Roer die boontjies in en maak dit deurwarm. Sit dit met die pap voor. Wat oorbly, is koud ook lekker, reguit uit die yskas."],
  ]),
  r("lentil-curry", ["Red lentil curry", "Rooilensiekerrie", "rooilensiekerrie"], "supper", "beans", 4, 40, "red-lentils 300g, rice 300g, onion 1, garlic 4, ginger 1tbsp, curry-powder 1.5tbsp, turmeric 1tsp, tomato 2, coriander 15g, oil 2tbsp", [
    ["Rinse the lentils. Fry the chopped onion in the oil until golden.", "Spoel die lensies af. Braai die gekapte ui in die olie tot dit goudbruin is."],
    ["Add the garlic, ginger and spices, then the grated tomatoes.", "Voeg die knoffel, gemmer en speserye by, en dan die gerasperde tamaties."],
    ["Add the lentils and 1 litre of water. Simmer for 20 minutes, stirring often, until thick.", "Voeg die lensies en 1 liter water by. Laat dit 20 minute prut tot dit dik is en roer dikwels."],
    RICE_NOW,
    ["Salt the curry, add the chopped coriander and serve on the rice.", "Sout die kerrie, voeg die gekapte koljander by en skep dit oor die rys."],
  ]),
  r("lentil-bobotie", ["Lentil bobotie", "Lensiebobotie", "lensiebobotie"], "supper", "beans", 5, 80, "lentils 350g, bread 2, milk 300ml, onion 2, curry-powder 2tbsp, turmeric 1tsp, chutney 4tbsp, raisins 50g, eggs 2, bay-leaves 3, rice 350g, oil 2tbsp", [
    ["Boil the lentils for 30 minutes until soft and drain them well. Heat the oven to 180 °C.", "Kook die lensies 30 minute tot dit sag is en dreineer dit goed. Verhit die oond tot 180 °C."],
    ["Soak the bread in the milk, squeeze it out and keep the milk. Fry the chopped onions in the oil with the curry powder and turmeric. Mix with the lentils, bread, chutney, raisins and a teaspoon of salt.", "Week die brood in die melk, druk dit uit en hou die melk. Braai die gekapte uie in die olie saam met die kerriepoeier en borrie. Meng dit met die lensies, brood, blatjang, rosyne en ’n teelepel sout."],
    ["Press into an oven dish. Beat the eggs with the milk that is left (top up to 250 ml) and pour over. Add the bay leaves.", "Druk dit in ’n oondbak vas. Klits die eiers met die melk wat oor is (vul aan tot 250 ml) en gooi dit oor. Druk die lourierblare in."],
    ["Bake for 30 minutes until set.", "Bak dit 30 minute tot die eier gestol is."],
    RICE_NOW,
  ]),
  r("lentil-patties", ["Lentil burgers", "Lensieburgers", "lensieburgers"], "supper", "beans", 4, 60, "lentils 200g, breadcrumbs 60g, eggs 1, onion 1, carrot 1, cumin 1tsp, paprika 1tsp, garlic 2, rolls 4, tomato 1, lettuce 60g, mayonnaise 3tbsp, oil 3tbsp", [
    ["Boil the lentils for 30 minutes until very soft. Drain well and mash half of them.", "Kook die lensies 30 minute tot dit baie sag is. Dreineer dit goed en druk die helfte fyn."],
    ["Mix with the crumbs, egg, grated onion and carrot, garlic, spices and a teaspoon of salt. Rest for 10 minutes.", "Meng dit met die krummels, eier, gerasperde ui en wortel, knoffel, speserye en ’n teelepel sout. Laat dit 10 minute staan."],
    ["Shape 8 flat patties and fry them in the oil for 4 minutes a side until brown and firm.", "Vorm 8 plat koekies en braai dit 4 minute aan elke kant in die olie tot dit bruin en ferm is."],
    ["Serve two on each roll with lettuce, tomato and mayonnaise.", "Sit twee op elke broodjie met blaarslaai, tamatie en mayonnaise."],
  ]),
  r("chickpea-curry", ["Chickpea and coconut curry", "Kekerertjiekerrie met klappermelk", "kekerertjiekerrie-met-klappermelk"], "supper", "beans", 4, 30, "chickpeas 2, coconut-milk 1, onion 1, garlic 3, ginger 1tbsp, curry-powder 1.5tbsp, tomato-tin 1, spinach 200g, rice 300g, oil 2tbsp", [
    RICE,
    ["Fry the chopped onion in the oil, then the garlic, ginger and curry powder.", "Braai die gekapte ui in die olie, en dan die knoffel, gemmer en kerriepoeier."],
    ["Add the tomatoes, coconut milk, drained chickpeas and a teaspoon of salt. Simmer for 15 minutes.", "Voeg die tamaties, klappermelk, gedreineerde kekerertjies en ’n teelepel sout by. Laat dit 15 minute prut."],
    ["Stir in the chopped spinach until it wilts and serve on the rice.", "Roer die gekapte spinasie in tot dit verlep is en skep dit oor die rys."],
  ]),
  r("butternut-chickpea-stew", ["Butternut and chickpea stew", "Botterskorsie-en-kekerertjiebredie", "botterskorsie-en-kekerertjiebredie"], "supper", "beans", 4, 45, "butternut 1, chickpeas 1, onion 1, garlic 3, tomato-tin 1, cumin 2tsp, cinnamon 0.5tsp, paprika 1tsp, stock-veg 1, couscous 250g, oil 2tbsp", [
    ["Fry the chopped onion in the oil. Add the garlic and spices.", "Braai die gekapte ui in die olie. Voeg die knoffel en speserye by."],
    ["Add peeled butternut cubes, tomatoes, stock cube and a cup of water. Simmer for 20 minutes.", "Voeg die geskilde botterskorsieblokkies, tamaties, aftrekselblokkie en ’n koppie water by. Laat dit 20 minute prut."],
    ["Add the drained chickpeas and cook for 10 minutes.", "Voeg die gedreineerde kekerertjies by en kook dit 10 minute."],
    ["Pour 350 ml of boiling salted water over the couscous, cover for 5 minutes and fluff it with a fork. Serve the stew on top.", "Gooi 350 ml kokende soutwater oor die koeskoes, maak dit 5 minute toe en roer dit met ’n vurk los. Skep die bredie bo-oor."],
  ]),
  r("bean-bunny", ["Bean bunny chow", "Bunny chow met bone", "bunny-chow-met-bone"], "supper", "beans", 4, 45, "sugar-beans-tin 2, bread-unsliced 1, potato 3, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 0.5tsp, carrot 1, vinegar 1tbsp, oil 2tbsp", [
    ["Brown the sliced onion in the oil. Add the garlic, ginger and spices.", "Braai die gesnyde ui bruin in die olie. Voeg die knoffel, gemmer en speserye by."],
    ["Add grated tomatoes, small potato cubes, a teaspoon of salt and 2 cups of water. Cook for 15 minutes.", "Voeg die gerasperde tamaties, klein aartappelblokkies, ’n teelepel sout en 2 koppies water by. Kook dit 15 minute."],
    ["Add the drained beans and simmer for 10 minutes until the gravy is thick.", "Voeg die gedreineerde bone by en laat dit 10 minute prut tot die sous dik is."],
    ["Quarter the loaf, hollow it out and fill with curry. Serve with grated carrot in vinegar.", "Sny die brood in kwarte, hol dit uit en vul dit met kerrie. Sit dit voor met gerasperde wortel in asyn."],
  ]),
  r("butter-bean-tomato", ["Butter beans in tomato on toast", "Botterbone in tamatie op roosterbrood", "botterbone-op-roosterbrood"], "supper", "beans", 3, 20, "butter-beans 2, tomato-onion 1, garlic 3, paprika 1tsp, mixed-herbs 1tsp, spinach 150g, bread 6, oil 1tbsp", [
    ["Fry the garlic and paprika in the oil for half a minute.", "Braai die knoffel en paprika ’n halwe minuut in die olie."],
    ["Add the tomato and onion mix, herbs and drained beans. Simmer for 10 minutes.", "Voeg die tamatie-en-uie-mengsel, kruie en gedreineerde bone by. Laat dit 10 minute prut."],
    ["Stir in the chopped spinach until soft, taste for salt and serve on toast.", "Roer die gekapte spinasie in tot dit sag is, proe of dit sout nodig het en skep dit oor roosterbrood."],
  ]),
  r("bean-chilli-potato", ["Baked potatoes with chilli beans", "Gebakte aartappels met brandrissieboontjies", "gebakte-aartappels-met-boontjies"], "supper", "beans", 4, 80, "potato 8, kidney-beans 1, baked-beans 1, onion 1, garlic 2, cumin 1tsp, chilli-flakes 0.5tsp, cheddar 80g, oil 1tbsp", [
    ["Prick the potatoes and bake them at 200 °C for 60 to 70 minutes until soft.", "Prik die aartappels en bak dit 60 tot 70 minute by 200 °C tot dit sag is."],
    ["Fry the chopped onion, garlic and spices in the oil. Add the drained kidney beans and the baked beans and simmer for 10 minutes.", "Braai die gekapte ui, knoffel en speserye in die olie. Voeg die gedreineerde nierbone en die boontjies in tamatiesous by en laat dit 10 minute prut."],
    ["Cut the potatoes open, spoon the beans in and top with grated cheese.", "Sny die aartappels oop, skep die boontjies in en strooi gerasperde kaas oor."],
  ]),
  r("soya-mince-pap", ["Soya mince and pap", "Sojamaalvleis en pap", "sojamaalvleis-en-pap"], "supper", "beans", 5, 45, "maize-meal 450g, soya-mince 200g, onion 1, carrot 2, green-pepper 1, tomato 2, oil 2tbsp", [
    PAP_450,
    ["Fry the chopped onion, green pepper and grated carrots in the oil. Add the chopped tomatoes.", "Braai die gekapte ui, soetrissie en gerasperde wortels in die olie. Voeg die gekapte tamaties by."],
    ["Add the soya mince and the water that the packet asks for. Simmer for 12 minutes, stirring. Serve on the pap.", "Voeg die sojamaalvleis by met soveel water as wat die pakkie sê. Laat dit 12 minute prut en roer dit. Skep dit oor die pap."],
  ], { tip: ["Soya mince is made from soya, but many flavours are named after meat. Read the packet if you eat no animal products.", "Sojamaalvleis word van soja gemaak, maar baie geure het vleisname. Lees die pakkie as jy geen diereprodukte eet nie."] }),
  r("soya-spaghetti", ["Soya bolognese", "Soja-bolognese", "soja-bolognese"], "supper", "beans", 5, 30, "soya-mince 200g, spaghetti 450g, onion 1, carrot 2, garlic 2, tomato-tin 1, mixed-herbs 1tsp, oil 2tbsp", [
    ["Boil the spaghetti in salted water and drain it.", "Kook die spaghetti in soutwater en dreineer dit."],
    ["Fry the chopped onion, grated carrots and garlic in the oil.", "Braai die gekapte ui, gerasperde wortels en knoffel in die olie."],
    ["Add the tomatoes, herbs, soya mince and 2.5 cups of water. Simmer for 12 minutes until thick, and serve on the spaghetti. Packets differ: add a little water if it gets dry.", "Voeg die tamaties, kruie, sojamaalvleis en 2,5 koppies water by. Laat dit 12 minute prut tot dit dik is, en skep dit oor die spaghetti. Pakkies verskil: gooi ’n bietjie water by as dit droog word."],
  ]),
  r("sweet-potato-bean-wraps", ["Sweet potato and bean wraps", "Tortillas met patat en bone", "tortillas-met-patat-en-bone"], "supper", "beans", 4, 45, "sweet-potato 2, bean-mix 1, wraps 8, onion 1, cumin 2tsp, paprika 1tsp, yoghurt 150g, lettuce 80g, lemon 1, oil 2tbsp", [
    ["Heat the oven to 210 °C. Cut the sweet potatoes into small cubes and the onion into wedges. Mix them with the oil, spices and salt on a tray and roast for 25 minutes.", "Verhit die oond tot 210 °C. Sny die patats in klein blokkies en die ui in skywe. Meng dit op ’n bakplaat met die olie, speserye en sout en rooster dit 25 minute."],
    ["Add the drained beans for the last 5 minutes.", "Voeg die gedreineerde bone vir die laaste 5 minute by."],
    ["Mix the yoghurt with lemon juice and salt.", "Meng die jogurt met suurlemoensap en sout."],
    ["Fill warm wraps with lettuce, the vegetables and the sauce.", "Vul warm tortillas met blaarslaai, die groente en die sous."],
  ]),
  r("lentil-stew-rice", ["Lentil and vegetable stew on rice", "Lensie-en-groentebredie op rys", "lensie-en-groentebredie-op-rys"], "supper", "beans", 5, 55, "lentils 300g, mixed-veg 400g, potato 3, onion 1, tomato-paste 50g, stock-veg 2, mixed-herbs 1tsp, rice 350g, oil 1tbsp", [
    ["Fry the chopped onion in the oil. Add the lentils, potato cubes, tomato paste, stock cubes, herbs and 1.5 litres of water.", "Braai die gekapte ui in die olie. Voeg die lensies, aartappelblokkies, tamatiepasta, aftrekselblokkies, kruie en 1,5 liter water by."],
    ["Simmer for 35 minutes until the lentils are soft.", "Laat dit 35 minute prut tot die lensies sag is."],
    RICE_NOW,
    ["Add the vegetables to the lentils and cook for 8 minutes. It should be like a thick gravy. Serve on the rice.", "Voeg die groente by die lensies en kook dit 8 minute. Dit moet soos ’n dik sous wees. Skep dit oor die rys."],
  ]),

  // ---- vegetables, eggs and cheese
  r("pap-morogo", ["Pap with spinach and peanut sauce", "Pap met spinasie en grondboontjiesous", "pap-met-spinasie-en-grondboontjiesous"], "supper", "veg", 4, 45, "maize-meal 400g, spinach 400g, onion 1, tomato 2, peanut-butter 4tbsp, chilli-flakes 0.5tsp, oil 1tbsp", [
    PAP_400,
    ["Fry the chopped onion in the oil, add the chopped tomatoes and chilli and cook until soft.", "Braai die gekapte ui in die olie, voeg die gekapte tamaties en brandrissie by en kook dit tot dit sag is."],
    ["Add the chopped spinach (or real morogo when you can get it) and let it wilt.", "Voeg die gekapte spinasie by (of regte morogo as jy dit kan kry) en kook dit tot dit verlep is."],
    ["Thin the peanut butter with half a cup of boiling water, stir it in with some salt and cook for 5 minutes. Serve on the pap.", "Verdun die grondboontjiebotter met ’n halwe koppie kookwater, roer dit met ’n bietjie sout in en kook dit 5 minute. Skep dit oor die pap."],
  ]),
  r("phuthu-maas", ["Phuthu and maas", "Krummelpap en maas", "krummelpap-en-maas"], "supper", "veg", 4, 45, "maize-meal 500g, maas 1000ml, margarine 20g", [
    ["Boil 600 ml of water with a teaspoon of salt. Pour in the maize meal in one heap and make a hole in the middle with a spoon handle. Cover for 10 minutes on low heat.", "Kook 600 ml water met ’n teelepel sout. Gooi die mieliemeel op een hoop in en maak met die steel van ’n lepel ’n gat in die middel. Sit die deksel 10 minute op en hou die hitte laag."],
    ["Stir with a fork until it makes crumbs. Cover and steam on the lowest heat for 20 to 25 minutes, forking it now and then. Fork in the margarine.", "Roer dit met ’n vurk tot dit krummels maak. Sit die deksel op, stoom dit 20 tot 25 minute op die laagste hitte en roer dit nou en dan met die vurk. Roer die margarien met die vurk in."],
    ["Let it cool a little and serve with cold maas.", "Laat dit ’n bietjie afkoel en sit dit met koue maas voor."],
  ]),
  r("mealie-meal-tart", ["Pap tart with mushroom and cheese", "Paptert met sampioene en kaas", "paptert-met-sampioene-en-kaas"], "supper", "cheese", 6, 90, "maize-meal 400g, mushroom 250g, tomato-onion 1, onion 1, cream 250ml, cheddar 200g, garlic 2, mixed-herbs 1tsp, oil 1tbsp", [
    PAP_400,
    ["Fry the chopped onion, garlic and mushrooms in the oil. Add the tomato and onion mix, herbs and salt and simmer for 8 minutes. Heat the oven to 180 °C.", "Braai die gekapte ui, knoffel en sampioene in die olie. Voeg die tamatie-en-uie-mengsel, kruie en sout by en laat dit 8 minute prut. Verhit die oond tot 180 °C."],
    ["Press half of the pap into an oiled oven dish while it is hot. Spread half the sauce on it, then half the grated cheese. Repeat with the rest of the pap, sauce and cheese.", "Druk die helfte van die pap in ’n gesmeerde oondbak vas terwyl dit warm is. Smeer die helfte van die sous oor, en dan die helfte van die gerasperde kaas. Herhaal dit met die res van die pap, sous en kaas."],
    ["Pour the cream over and bake for 35 minutes. Let it stand for 5 minutes before you cut it.", "Gooi die room oor en bak dit 35 minute. Laat dit 5 minute staan voor jy dit sny."],
  ]),
  r("creamy-samp-mushroom", ["Creamy samp with mushrooms", "Romerige stampmielies met sampioene", "romerige-stampmielies-met-sampioene"], "supper", "veg", 5, 120, "samp 450g, mushroom 250g, onion 1, garlic 3, stock-veg 2, cream 200ml, mixed-herbs 1tsp, margarine 30g", [
    ["Drain the soaked samp and boil it in plenty of fresh water for about 90 minutes until soft. Drain most of the water.", "Gooi die weekwater af en kook die stampmielies omtrent 90 minute in baie vars water tot dit sag is. Gooi die meeste van die water af."],
    ["Fry the chopped onion, mushrooms and garlic in the margarine until brown.", "Braai die gekapte ui, sampioene en knoffel in die margarien tot dit bruin is."],
    ["Stir them into the samp with the crumbled stock cubes, herbs and cream. Simmer for 10 minutes.", "Roer dit saam met die fyngedrukte aftrekselblokkies, kruie en room by die stampmielies in. Laat dit 10 minute prut."],
  ], { ahead: SOAK_SAMP, tip: SAMP }),
  r("macaroni-cheese", ["Macaroni cheese", "Macaroni en kaas", "macaroni-en-kaas"], "supper", "cheese", 5, 50, "macaroni 400g, cheddar 200g, milk 700ml, margarine 50g, flour 5tbsp, mustard 2tsp, tomato 2, bread 2", [
    ["Boil the macaroni in salted water and drain it. Heat the oven to 200 °C.", "Kook die macaroni in soutwater en dreineer dit. Verhit die oond tot 200 °C."],
    ["Melt the margarine, stir in the flour, then add the milk bit by bit and stir until smooth and thick.", "Smelt die margarien, roer die meel in, voeg dan die melk bietjie vir bietjie by en roer tot dit glad en dik is."],
    ["Add the mustard, salt and most of the grated cheese. Mix with the macaroni.", "Voeg die mosterd, sout en die meeste van die gerasperde kaas by. Meng dit met die macaroni."],
    ["Put it in an oven dish with sliced tomato, crumbled bread and the rest of the cheese on top. Bake for 20 minutes.", "Skep dit in ’n oondbak met gesnyde tamatie, gekrummelde brood en die res van die kaas bo-op. Bak dit 20 minute."],
  ]),
  r("spinach-feta-pasta", ["Spinach and feta pasta", "Pasta met spinasie en feta", "pasta-met-spinasie-en-feta"], "supper", "cheese", 4, 25, "macaroni 400g, spinach 300g, feta 150g, garlic 3, lemon 1, chilli-flakes 0.5tsp, oil 3tbsp", [
    ["Boil the pasta in salted water and keep a cup of the water.", "Kook die pasta in soutwater en hou ’n koppie van die water."],
    ["Fry the garlic and chilli gently in the oil. Add the chopped spinach until it wilts.", "Braai die knoffel en brandrissie saggies in die olie. Voeg die gekapte spinasie by en kook dit tot dit verlep is."],
    ["Add the pasta, crumbled feta, lemon juice and some of the water. Toss until it is saucy.", "Voeg die pasta, gekrummelde fetakaas, suurlemoensap en ’n bietjie van die water by. Meng dit tot dit lekker sousig is."],
  ]),
  r("tomato-garlic-spaghetti", ["Spaghetti with tomato and garlic", "Spaghetti met tamatie en knoffel", "spaghetti-met-tamatie-en-knoffel"], "supper", "veg", 4, 30, "spaghetti 400g, tomato-tin 2, onion 1, garlic 5, sugar 1tsp, mixed-herbs 2tsp, cheddar 60g, oil 3tbsp", [
    ["Fry the finely chopped onion and garlic slowly in the oil.", "Braai die fyngekapte ui en knoffel stadig in die olie."],
    ["Add the tomatoes, sugar, herbs and salt and simmer for 15 minutes.", "Voeg die tamaties, suiker, kruie en sout by en laat dit 15 minute prut."],
    ["Boil the spaghetti in salted water, toss it in the sauce and top with grated cheese.", "Kook die spaghetti in soutwater, meng dit met die sous en strooi gerasperde kaas oor."],
  ]),
  r("veg-curry-roti", ["Vegetable curry with roti", "Groentekerrie met roti", "groentekerrie-met-roti"], "supper", "veg", 4, 45, "potato 3, carrot 2, cauliflower 0.5, peas 150g, onion 1, tomato 2, garlic 3, ginger 1tbsp, curry-powder 2tbsp, turmeric 1tsp, roti 5, oil 2tbsp", [
    ["Fry the chopped onion in the oil until golden, then the garlic, ginger and spices.", "Braai die gekapte ui in die olie tot dit goudbruin is, en dan die knoffel, gemmer en speserye."],
    ["Add the potatoes and carrots in small cubes, the grated tomatoes, a teaspoon of salt and 1.5 cups of water. Simmer for 15 minutes.", "Voeg die aartappels en wortels in klein blokkies, die gerasperde tamaties, ’n teelepel sout en 1,5 koppies water by. Laat dit 15 minute prut."],
    ["Add the cauliflower in florets and cook for 12 minutes. Add the peas for the last 3.", "Voeg die blomkool in blommetjies by en kook dit 12 minute. Voeg die ertjies vir die laaste 3 by."],
    ["Serve with warm rotis.", "Sit dit met warm roti’s voor."],
  ]),
  r("potato-pea-curry", ["Potato and pea curry", "Aartappel-en-ertjiekerrie", "aartappel-en-ertjiekerrie"], "supper", "veg", 4, 40, "potato 6, peas 250g, onion 1, tomato 2, garlic 3, curry-powder 1.5tbsp, turmeric 0.5tsp, rice 250g, oil 2tbsp", [
    ["Fry the chopped onion in the oil, then the garlic and spices.", "Braai die gekapte ui in die olie, en dan die knoffel en speserye."],
    ["Add the potatoes in small cubes and stir until they are yellow. Add the grated tomatoes, a teaspoon of salt and 2 cups of water.", "Voeg die aartappels in klein blokkies by en roer tot dit geel is. Voeg die gerasperde tamaties, ’n teelepel sout en 2 koppies water by."],
    ["Simmer for 20 minutes until soft, then add the peas for 5 minutes.", "Laat dit 20 minute prut tot dit sag is, voeg dan die ertjies by en kook dit nog 5 minute."],
    RICE_NOW,
  ]),
  r("egg-fried-rice", ["Egg fried rice", "Gebraaide rys met eier", "gebraaide-rys-met-eier"], "supper", "eggs", 4, 45, "rice 300g, eggs 5, mixed-veg 400g, onion 1, garlic 2, soy-sauce 3tbsp, oil 3tbsp", [
    RICE,
    ["Spread the rice out on a tray for 10 minutes so that it dries.", "Sprei die rys 10 minute op ’n bakplaat uit sodat dit kan droog word."],
    ["Scramble the eggs in a spoon of the oil until set and take them out.", "Maak roereier in ’n lepel van die olie tot dit gestol is en haal dit uit."],
    ["Fry the chopped onion, garlic and vegetables in the rest of the oil on high heat for 5 minutes.", "Braai die gekapte ui, knoffel en groente 5 minute in die res van die olie op hoë hitte."],
    ["Add the rice and soy sauce, fry until it steams and stir the eggs back in.", "Voeg die rys en sojasous by, braai dit tot dit stoom en roer die eier weer in."],
  ], { tip: ["Rice from yesterday works even better, but only if it went into the fridge within an hour after cooking.", "Gister se rys werk selfs beter, maar net as dit binne ’n uur ná die kook in die yskas was."] }),
  r("shakshuka", ["Eggs in spicy tomato", "Eiers in pittige tamatiesous", "eiers-in-pittige-tamatiesous"], "supper", "eggs", 4, 35, "eggs 8, tomato-tin 2, onion 1, green-pepper 1, garlic 3, cumin 1tsp, paprika 2tsp, chilli-flakes 0.5tsp, bread 8, oil 2tbsp", [
    ["Fry the chopped onion and green pepper in the oil in a wide pan until soft. Add the garlic and spices.", "Braai die gekapte ui en soetrissie in die olie in ’n wye pan tot dit sag is. Voeg die knoffel en speserye by."],
    ["Add the tomatoes and salt and simmer for 10 minutes until thick.", "Voeg die tamaties en sout by en laat dit 10 minute prut tot dit dik is."],
    ["Make 8 hollows with a spoon and break an egg into each. Cover and cook for 6 to 8 minutes until the whites are set.", "Maak met ’n lepel 8 holtes en breek ’n eier in elkeen. Sit die deksel op en kook dit 6 tot 8 minute tot die eierwit gestol is."],
    ["Serve from the pan with toast.", "Skep dit uit die pan op en sit dit met roosterbrood voor."],
  ], { tip: SOFT_EGG }),
  r("cheese-omelette", ["Cheese and tomato omelette with toast", "Omelet met kaas en tamatie", "omelet-met-kaas-en-tamatie"], "supper", "eggs", 2, 15, "eggs 5, cheddar 60g, tomato 1, onion 0.5, bread 4, margarine 20g", [
    ["Fry the chopped onion and tomato in half the margarine for 3 minutes and take them out.", "Braai die gekapte ui en tamatie 3 minute in die helfte van die margarien en haal dit uit."],
    ["Beat the eggs with salt and pepper. Cook them in the rest of the margarine, pulling the edges to the middle.", "Klits die eiers met sout en peper. Bak dit in die res van die margarien en trek die rande na die middel toe."],
    ["When the top is almost set, add the grated cheese and vegetables, fold over, cook for one more minute and serve with toast.", "Wanneer dit bo amper gestol is, voeg die gerasperde kaas en groente by, vou dit toe, bak dit nog een minuut en sit dit met roosterbrood voor."],
  ], { tip: SOFT_EGG }),
  r("cabbage-noodles", ["Cabbage and egg noodles", "Noedels met kool en eier", "noedels-met-kool-en-eier"], "supper", "eggs", 4, 25, "noodles-2min 5, cabbage 400g, carrot 2, eggs 4, garlic 3, soy-sauce 4tbsp, sweet-chilli 2tbsp, oil 2tbsp", [
    ["Cook the noodles without the flavour sachets and drain.", "Kook die noedels sonder die geurpakkies en dreineer dit."],
    ["Beat the eggs, fry them in half the oil as a thin omelette and cut it into strips.", "Klits die eiers, bak dit in die helfte van die olie as ’n dun omelet en sny dit in repies."],
    ["Fry the shredded cabbage, carrot sticks and garlic in the rest of the oil on high heat for 4 minutes.", "Braai die gekerfde kool, wortelstokkies en knoffel 4 minute in die res van die olie op hoë hitte."],
    ["Toss with the noodles, sauces and egg until hot.", "Meng dit met die noedels, souse en eier tot alles warm is."],
  ]),
  r("mushroom-barley", ["Mushroom barley", "Gars met sampioene", "gars-met-sampioene"], "supper", "veg", 4, 60, "barley 300g, mushroom 250g, onion 1, garlic 3, stock-veg 2, spinach 150g, cheddar 60g, mixed-herbs 1tsp, margarine 30g", [
    ["Fry the chopped onion and mushrooms in the margarine until brown. Add the garlic and barley and stir for a minute.", "Braai die gekapte ui en sampioene in die margarien tot dit bruin is. Voeg die knoffel en gars by en roer dit ’n minuut lank."],
    ["Add the stock cubes, herbs and 1.3 litres of boiling water. Simmer for 40 minutes, stirring now and then, until soft and creamy.", "Voeg die aftrekselblokkies, kruie en 1,3 liter kookwater by. Laat dit 40 minute prut tot dit sag en romerig is en roer nou en dan."],
    ["Stir in the chopped spinach until it wilts, then the grated cheese.", "Roer die gekapte spinasie in tot dit verlep is, en dan die gerasperde kaas."],
  ]),
  r("spinach-pancakes", ["Savoury pancakes with spinach and cheese", "Soutpannekoek met spinasie en kaas", "soutpannekoek-met-spinasie-en-kaas"], "supper", "cheese", 4, 60, "flour 200g, eggs 2, milk 450ml, vinegar 1tbsp, oil 4tbsp, spinach 300g, cottage-cheese 250g, cheddar 100g, onion 1", [
    ["Whisk the flour, eggs, milk, vinegar, 2 tablespoons of the oil and a pinch of salt. Let it rest for 15 minutes.", "Klits die meel, eiers, melk, asyn, 2 eetlepels van die olie en ’n knippie sout. Laat dit 15 minute staan."],
    ["Fry the chopped onion in a tablespoon of the oil, add the chopped spinach and cook until dry. Mix with the cottage cheese and salt.", "Braai die gekapte ui in ’n eetlepel van die olie, voeg die gekapte spinasie by en kook dit tot dit droog is. Meng dit met die maaskaas en sout."],
    ["Fry 10 thin pancakes in a hot pan, wiped with a little of the oil each time.", "Bak 10 dun pannekoeke in ’n warm pan en smeer die pan elke keer met ’n bietjie van die olie."],
    ["Fill, roll up, put in an oven dish and top with the grated cheese. Put it under a hot grill until the cheese melts.", "Vul dit, rol dit op, pak dit in ’n oondbak en strooi die gerasperde kaas oor. Sit dit onder ’n warm oondrooster tot die kaas smelt."],
  ]),
  r("potato-egg-bake", ["Potato and egg bake", "Aartappel-en-eiergebak", "aartappel-en-eiergebak"], "supper", "eggs", 4, 60, "potato 7, eggs 5, onion 2, milk 250ml, cheddar 100g, paprika 1tsp, oil 1tbsp", [
    ["Heat the oven to 190 °C. Boil the potatoes in slices of about 5 mm for 8 minutes and drain them.", "Verhit die oond tot 190 °C. Kook die aartappels 8 minute in skywe van omtrent 5 mm en dreineer dit."],
    ["Fry the sliced onions in the oil until golden. Layer the potatoes and onions in an oven dish.", "Braai die gesnyde uie in die olie tot dit goudbruin is. Pak die aartappels en uie in lae in ’n oondbak."],
    ["Beat the eggs with the milk, salt and paprika and pour over. Top with the grated cheese.", "Klits die eiers met die melk, sout en paprika en gooi dit oor. Strooi die gerasperde kaas bo-oor."],
    ["Bake for 30 to 35 minutes until the egg is set in the middle.", "Bak dit 30 tot 35 minute tot die eier in die middel gestol is."],
  ]),
  r("cauliflower-cheese", ["Cauliflower and potato cheese bake", "Blomkool en aartappel in kaassous", "blomkool-en-aartappel-in-kaassous"], "supper", "cheese", 4, 55, "cauliflower 1, potato 4, milk 500ml, margarine 40g, flour 4tbsp, cheddar 150g, mustard 2tsp, breadcrumbs 30g", [
    ["Heat the oven to 200 °C. Boil the potatoes in slices of about 1 cm for 6 minutes, add the cauliflower in florets and boil for 5 more. Drain well.", "Verhit die oond tot 200 °C. Kook die aartappels 6 minute in skywe van omtrent 1 cm, voeg die blomkool in blommetjies by en kook dit nog 5. Dreineer dit goed."],
    ["Melt the margarine, stir in the flour, then add the milk bit by bit and stir until thick. Stir in the mustard, salt and most of the grated cheese.", "Smelt die margarien, roer die meel in, voeg dan die melk bietjie vir bietjie by en roer tot dit dik is. Roer die mosterd, sout en die meeste van die gerasperde kaas in."],
    ["Pour it over the vegetables in an oven dish and top with the rest of the cheese and the crumbs.", "Gooi dit in ’n oondbak oor die groente en strooi die res van die kaas en die krummels bo-oor."],
    ["Bake for 25 minutes until brown.", "Bak dit 25 minute tot dit bruin is."],
  ]),
];
