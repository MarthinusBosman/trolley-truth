/** Soups, lunchbox, breakfast, braai sides. Written for this site. Every text is [English, Afrikaans]; a name also has its address in Afrikaans. */
import type { Recipe } from "../types.ts";
import { r } from "./read.ts";
import { COALS, SOAK_BEANS, SOFT_EGG } from "./say.ts";

export const LIGHT: Recipe[] = [
  // ---- soups
  r("butternut-soup", ["Butternut soup", "Botterskorsiesop", "botterskorsiesop"], "soup", "veg", 5, 45, "butternut 1.5, potato 1, onion 1, garlic 2, curry-powder 1tsp, stock-veg 2, milk 200ml, bread 5, oil 1tbsp", [
    ["Fry the chopped onion and garlic with the curry powder in the oil.", "Braai die gekapte ui en knoffel saam met die kerriepoeier in die olie."],
    ["Add peeled butternut and potato chunks, the stock cubes and 1 litre of water. Boil for 25 minutes until soft.", "Voeg die geskilde stukke botterskorsie en aartappel, die aftrekselblokkies en 1 liter water by. Kook dit 25 minute tot dit sag is."],
    ["Mash or blend until smooth. Stir in the milk and heat it without boiling.", "Druk of maal dit fyn tot dit glad is. Roer die melk in en verhit dit sonder om dit te laat kook."],
    ["Serve with toast.", "Sit dit met roosterbrood voor."],
  ]),
  r("vegetable-soup", ["Thick vegetable and barley soup", "Dik groente-en-garssop", "dik-groente-en-garssop"], "soup", "veg", 6, 105, "soup-mix 250g, carrot 3, potato 3, onion 1, cabbage 300g, tomato-tin 1, stock-veg 2, bread 6, oil 1tbsp", [
    ["Rinse the soup mix. Fry the chopped onion in the oil in a pot of at least 6 litres.", "Spoel die sopmengsel af. Braai die gekapte ui in die olie in ’n pot van minstens 6 liter."],
    ["Add the soup mix and 2.5 litres of water. Boil hard for 10 minutes, then simmer for 45 minutes.", "Voeg die sopmengsel en 2,5 liter water by. Kook dit 10 minute vinnig en laat dit dan 45 minute prut."],
    ["Add the stock cubes, grated carrots, potato cubes, shredded cabbage and tomatoes. Cook for 35 minutes until thick.", "Voeg die aftrekselblokkies, gerasperde wortels, aartappelblokkies, gekerfde kool en tamaties by. Kook dit 35 minute tot dit dik is."],
    ["Serve with bread. It is even better the next day: keep it in the fridge and bring it back to the boil.", "Sit dit met brood voor. Dit is die volgende dag selfs lekkerder: hou dit in die yskas en bring dit weer tot kookpunt."],
  ], { tip: ["Are there beans in your soup mix? Soak it overnight and throw the water away before you start.", "Is daar bone in jou sopmengsel? Week dit oornag en gooi die water af voor jy begin."] }),
  r("lentil-tomato-soup", ["Lentil and tomato soup", "Lensie-en-tamatiesop", "lensie-en-tamatiesop"], "soup", "beans", 5, 40, "red-lentils 250g, tomato-tin 1, onion 1, carrot 2, garlic 3, cumin 2tsp, stock-veg 2, bread 5, oil 1tbsp", [
    ["Fry the chopped onion, grated carrots and garlic in the oil. Add the cumin.", "Braai die gekapte ui, gerasperde wortels en knoffel in die olie. Voeg die komyn by."],
    ["Add the rinsed lentils, tomatoes, stock cubes and 1.5 litres of water. Simmer for 25 minutes.", "Voeg die afgespoelde lensies, tamaties, aftrekselblokkies en 1,5 liter water by. Laat dit 25 minute prut."],
    ["Mash it a little, taste for salt and serve with bread.", "Druk dit ’n bietjie fyn, proe of dit sout nodig het en sit dit met brood voor."],
  ]),
  r("split-pea-soup", ["Pea soup with viennas", "Ertjiesop met Weense worsies", "ertjiesop-met-weense-worsies"], "soup", "pork", 6, 90, "split-peas 400g, onion 1, carrot 2, potato 2, viennas 5, stock-chicken 1, bread 6, oil 1tbsp", [
    ["Fry the chopped onion in the oil. Add the rinsed peas and 2 litres of water and simmer for 50 minutes. Stir now and then: peas burn easily.", "Braai die gekapte ui in die olie. Voeg die afgespoelde ertjies en 2 liter water by en laat dit 50 minute prut. Roer nou en dan: ertjies brand maklik aan."],
    ["Add the carrots and potatoes in small cubes and the stock cube. Cook for 25 minutes until the peas fall apart.", "Voeg die wortels en aartappels in klein blokkies en die aftrekselblokkie by. Kook dit 25 minute tot die ertjies uitmekaarval."],
    ["Slice the viennas in and heat for 5 minutes. Serve with bread.", "Sny die worsies in skyfies in en verhit dit 5 minute. Sit dit met brood voor."],
  ]),
  r("chicken-corn-soup", ["Chicken and sweetcorn soup", "Hoender-en-mieliesop", "hoender-en-mieliesop"], "soup", "chicken", 4, 25, "chicken-fillet 300g, corn-cream 2, stock-chicken 2, garlic 2, eggs 2, corn-flour 1.5tbsp, soy-sauce 1tbsp, spring-onion 3", [
    ["Boil 1 litre of water with the stock cubes and garlic. Add the chicken in tiny cubes and simmer for 6 to 8 minutes until it is white right through.", "Kook 1 liter water met die aftrekselblokkies en knoffel. Voeg die hoender in baie klein blokkies by en laat dit 6 tot 8 minute prut tot dit dwarsdeur wit is."],
    ["Add the sweetcorn and soy sauce. Mix the corn flour with a little cold water, stir it in and cook until thick.", "Voeg die suikermielies en sojasous by. Meng die mielieblom met ’n bietjie koue water, roer dit in en kook dit tot dit dik is."],
    ["While it boils gently, pour in the beaten eggs in a thin stream and stir until they set. Top with spring onion.", "Terwyl dit saggies kook, gooi die geklitste eiers in ’n dun straaltjie in en roer tot dit stol. Strooi die sprietuie oor."],
  ]),
  r("beef-bean-soup", ["Bean and beef soup", "Boontjiesop met beesvleis", "boontjiesop-met-beesvleis"], "soup", "beef", 6, 160, "sugar-beans 400g, stew-beef 500g, onion 2, carrot 3, potato 2, tomato-paste 50g, stock-beef 2, vinegar 1tbsp, bread 6, oil 1tbsp", [
    ["Brown the meat and chopped onions in the oil in a pot of at least 6 litres. Drain the soaked beans and add them with 2.5 litres of fresh water.", "Braai die vleis en gekapte uie bruin in die olie in ’n pot van minstens 6 liter. Gooi die bone se weekwater af en voeg die bone met 2,5 liter vars water by."],
    ["Boil hard for 10 minutes, then simmer for 90 minutes until the beans are soft.", "Kook dit 10 minute vinnig en laat dit dan 90 minute prut tot die bone sag is."],
    ["Add the carrots, potatoes, tomato paste and stock cubes and cook for 40 minutes.", "Voeg die wortels, aartappels, tamatiepasta en aftrekselblokkies by en kook dit 40 minute."],
    ["Take the meat off the bones, mash some of the beans, add the vinegar and serve with bread.", "Haal die vleis van die bene af, druk van die bone fyn, voeg die asyn by en sit dit met brood voor."],
  ], { ahead: SOAK_BEANS }),
  r("potato-soup", ["Potato and onion soup", "Aartappel-en-uiesop", "aartappel-en-uiesop"], "soup", "veg", 4, 40, "potato 6, onion 2, garlic 2, milk 400ml, stock-veg 2, cheddar 60g, margarine 30g, bread 4", [
    ["Fry the sliced onions slowly in the margarine without browning them. Add the garlic.", "Braai die gesnyde uie stadig in die margarien sonder om dit bruin te maak. Voeg die knoffel by."],
    ["Add the potato cubes, stock cubes and 800 ml of water. Boil for 20 minutes.", "Voeg die aartappelblokkies, aftrekselblokkies en 800 ml water by. Kook dit 20 minute."],
    ["Mash until thick, stir in the milk and heat it without boiling. Serve with grated cheese and toast.", "Druk dit fyn tot dit dik is, roer die melk in en verhit dit sonder om dit te laat kook. Sit dit met gerasperde kaas en roosterbrood voor."],
  ]),
  r("cabbage-bean-soup", ["Cabbage and white bean soup", "Kool-en-botterboonsop", "kool-en-botterboonsop"], "soup", "beans", 5, 45, "cabbage 500g, butter-beans 1, carrot 2, onion 1, tomato-tin 1, garlic 3, stock-veg 2, mixed-herbs 1tsp, bread 5, oil 2tbsp", [
    ["Fry the chopped onion, carrots and garlic in the oil.", "Braai die gekapte ui, wortels en knoffel in die olie."],
    ["Add the shredded cabbage, tomatoes, stock cubes, herbs and 1.5 litres of water. Simmer for 25 minutes.", "Voeg die gekerfde kool, tamaties, aftrekselblokkies, kruie en 1,5 liter water by. Laat dit 25 minute prut."],
    ["Add the drained beans for 5 minutes. Serve with bread.", "Voeg die gedreineerde bone by en kook dit nog 5 minute. Sit dit met brood voor."],
  ]),

  // ---- lunchbox
  r("egg-mayo-sandwich", ["Egg mayonnaise sandwiches", "Toebroodjies met eier en mayonnaise", "toebroodjies-met-eier"], "lunchbox", "eggs", 4, 20, "eggs 6, mayonnaise 4tbsp, mustard 1tsp, bread 8, lettuce 60g", [
    ["Boil the eggs for 9 minutes and cool them in cold water.", "Kook die eiers 9 minute en koel dit in koue water af."],
    ["Mash them with the mayonnaise, mustard, salt and pepper.", "Druk dit fyn met die mayonnaise, mosterd, sout en peper."],
    ["Make 4 sandwiches with the lettuce.", "Maak 4 toebroodjies met die blaarslaai."],
  ]),
  r("tuna-mayo-sandwich", ["Tuna mayonnaise sandwiches", "Toebroodjies met tuna en mayonnaise", "toebroodjies-met-tuna"], "lunchbox", "fish", 4, 10, "tuna 1, mayonnaise 4tbsp, corn-tin 0.5, bread 8, cucumber 0.25", [
    ["Drain the tuna and the corn and mix them with the mayonnaise and pepper.", "Dreineer die tuna en die mielies en meng dit met die mayonnaise en peper."],
    ["Make 4 sandwiches with thin slices of cucumber.", "Maak 4 toebroodjies met dun skyfies komkommer."],
  ]),
  r("chicken-mayo-sandwich", ["Chicken mayonnaise sandwiches", "Toebroodjies met hoender en mayonnaise", "toebroodjies-met-hoender"], "lunchbox", "chicken", 4, 45, "chicken-fillet 250g, mayonnaise 4tbsp, stock-chicken 1, bread 8, lettuce 60g", [
    ["Cover the chicken with water, add the stock cube and simmer for 15 minutes until the thickest part has no pink.", "Bedek die hoender met water, voeg die aftrekselblokkie by en laat dit 15 minute prut tot die dikste deel nie meer pienk is nie."],
    ["Shred it finely with two forks and let it cool in the fridge for 20 minutes.", "Trek dit met twee vurke fyn en laat dit 20 minute in die yskas afkoel."],
    ["Mix with the mayonnaise and pepper.", "Meng dit met die mayonnaise en peper."],
    ["Make 4 sandwiches with lettuce.", "Maak 4 toebroodjies met blaarslaai."],
  ]),
  r("tuna-pasta-salad", ["Tuna pasta salad", "Pastaslaai met tuna", "pastaslaai-met-tuna"], "lunchbox", "fish", 4, 25, "macaroni 250g, tuna 1, corn-tin 1, green-pepper 0.5, mayonnaise 5tbsp, yoghurt 3tbsp", [
    ["Boil the pasta in salted water, drain it and rinse it with cold water.", "Kook die pasta in soutwater, dreineer dit en spoel dit met koue water af."],
    ["Mix with the drained tuna, drained corn, diced green pepper, mayonnaise and yoghurt.", "Meng dit met die gedreineerde tuna, gedreineerde mielies, fyngesnyde soetrissie, mayonnaise en jogurt."],
    ["Season well. It keeps for two days in the fridge.", "Geur dit goed. Dit hou twee dae in die yskas."],
  ]),
  r("cheese-tomato-toastie", ["Toasted cheese and tomato", "Geroosterde kaas-en-tamatiebroodjies", "kaas-en-tamatiebroodjies"], "lunchbox", "cheese", 4, 15, "bread 8, cheddar 160g, tomato 2, margarine 30g, chutney 2tbsp", [
    ["Spread the margarine on the outsides of the bread. Fill with cheese, tomato and a little chutney.", "Smeer die margarien aan die buitekant van die brood. Vul dit met kaas, tamatie en ’n bietjie blatjang."],
    ["Toast in a pan over medium heat for 3 minutes a side until the cheese melts.", "Rooster dit in ’n pan oor matige hitte, 3 minute aan elke kant, tot die kaas smelt."],
  ]),
  r("mince-jaffles", ["Mince and bean jaffles", "Jaffels met maalvleis en boontjies", "jaffels-met-maalvleis"], "lunchbox", "beef", 4, 35, "mince 250g, baked-beans 1, onion 1, curry-powder 1tsp, bread 12, margarine 40g, oil 1tbsp", [
    ["Fry the chopped onion in the oil with the curry powder and mince until no pink is left.", "Braai die gekapte ui in die olie saam met die kerriepoeier en maalvleis tot daar geen pienk oor is nie."],
    ["Add the beans and boil until thick. Let it cool a little.", "Voeg die boontjies by en kook dit tot dit dik is. Laat dit ’n bietjie afkoel."],
    ["Spread the margarine on the outside of the bread, fill and toast in a jaffle iron or a pan. Makes 6.", "Smeer die margarien aan die buitekant van die brood, vul dit en rooster dit in ’n jaffelpan of ’n gewone pan. Dit lewer 6."],
  ]),
  r("cheese-muffins", ["Cheese and corn muffins", "Kaas-en-mieliemuffins", "kaas-en-mieliemuffins"], "lunchbox", "cheese", 6, 40, "flour 250g, baking-powder 1tbsp, cheddar 120g, corn-tin 1, eggs 2, milk 200ml, oil 60ml, paprika 0.5tsp", [
    ["Heat the oven to 190 °C and grease a muffin tin.", "Verhit die oond tot 190 °C en smeer ’n muffinpan."],
    ["Mix the flour, baking powder, paprika, a pinch of salt and the grated cheese.", "Meng die meel, bakpoeier, paprika, ’n knippie sout en die gerasperde kaas."],
    ["Beat the eggs, milk and oil, add the drained corn and stir into the flour. Leave it lumpy.", "Klits die eiers, melk en olie, voeg die gedreineerde mielies by en roer dit by die meel in. Los dit klonterig."],
    ["Bake 12 muffins for 20 to 25 minutes, until a knife comes out clean. Two make a lunch.", "Bak 12 muffins 20 tot 25 minute, tot ’n mes skoon uitkom. Twee is genoeg vir ’n middagete."],
  ]),
  r("chickpea-couscous-salad", ["Couscous and chickpea salad", "Koeskoesslaai met kekerertjies", "koeskoesslaai-met-kekerertjies"], "lunchbox", "beans", 4, 20, "couscous 250g, chickpeas 1, cucumber 0.5, tomato 2, feta 80g, lemon 1, parsley 10g, oil 2tbsp", [
    ["Pour 350 ml of boiling water over the couscous, cover for 5 minutes, fluff with a fork and let it cool.", "Gooi 350 ml kookwater oor die koeskoes, maak dit 5 minute toe, roer dit met ’n vurk los en laat dit afkoel."],
    ["Add the drained chickpeas, diced cucumber and tomato, crumbled feta and chopped parsley.", "Voeg die gedreineerde kekerertjies, fyngesnyde komkommer en tamatie, gekrummelde fetakaas en gekapte pietersielie by."],
    ["Dress with lemon juice, oil, salt and pepper.", "Meng dit met suurlemoensap, olie, sout en peper."],
  ]),
  r("ham-cheese-wraps", ["Ham and cheese wraps", "Tortillas met ham en kaas", "tortillas-met-ham-en-kaas"], "lunchbox", "pork", 4, 10, "wraps 4, ham 150g, cheddar 80g, lettuce 60g, mayonnaise 2tbsp, tomato 1", [
    ["Spread the wraps with mayonnaise. Add ham, grated cheese, lettuce and thin slices of tomato.", "Smeer mayonnaise op die tortillas. Pak ham, gerasperde kaas, blaarslaai en dun skyfies tamatie op."],
    ["Roll up tightly and cut in half.", "Rol dit styf op en sny dit middeldeur."],
  ]),
  r("peanut-noodles", ["Cold peanut noodles", "Koue noedels met grondboontjiesous", "koue-noedels-met-grondboontjiesous"], "lunchbox", "veg", 3, 15, "noodles-2min 4, peanut-butter 4tbsp, soy-sauce 2tbsp, vinegar 1tbsp, sugar 1tsp, carrot 2, cucumber 0.5", [
    ["Cook the noodles without the flavour sachets, drain and rinse with cold water.", "Kook die noedels sonder die geurpakkies, dreineer dit en spoel dit met koue water af."],
    ["Mix the peanut butter, soy sauce, vinegar and sugar with a few spoons of boiling water.", "Meng die grondboontjiebotter, sojasous, asyn en suiker met ’n paar lepels kookwater."],
    ["Toss with the noodles, grated carrot and cucumber sticks.", "Meng dit met die noedels, gerasperde wortel en komkommerstokkies."],
  ]),

  // ---- breakfast
  r("oats-banana", ["Oats with banana and peanut butter", "Hawermout met piesang en grondboontjiebotter", "hawermout-met-piesang"], "breakfast", "veg", 4, 10, "oats 200g, milk 500ml, banana 2, peanut-butter 2tbsp, cinnamon 0.5tsp, sugar 1tbsp", [
    ["Boil the oats in 700 ml of water and the milk with a pinch of salt for 5 minutes, stirring.", "Kook die hawermout 5 minute in 700 ml water en die melk met ’n knippie sout en roer dit aanhoudend."],
    ["Serve with sliced banana, a little peanut butter, cinnamon and sugar.", "Sit dit voor met gesnyde piesang, ’n bietjie grondboontjiebotter, kaneel en suiker."],
  ]),
  r("flapjacks", ["Flapjacks", "Plaatkoekies", "plaatkoekies"], "breakfast", "eggs", 4, 30, "flour 250g, baking-powder 1tbsp, sugar 2tbsp, eggs 2, milk 300ml, oil 2tbsp, honey 2tbsp", [
    ["Mix the flour, baking powder, sugar and a pinch of salt. Beat the eggs, milk and oil and stir them in.", "Meng die meel, bakpoeier, suiker en ’n knippie sout. Klits die eiers, melk en olie en roer dit in."],
    ["Drop spoonfuls in a lightly oiled pan over medium heat. Turn when bubbles burst on top and bake the other side golden.", "Skep lepels vol in ’n effens gesmeerde pan oor matige hitte. Draai dit om wanneer die borrels bo-op bars en bak die ander kant goudbruin."],
    ["Serve warm with honey.", "Sit dit warm met heuning voor."],
  ]),
  r("french-toast", ["French toast", "Brood in eier gebak", "brood-in-eier-gebak"], "breakfast", "eggs", 4, 20, "bread 8, eggs 4, milk 150ml, cinnamon 0.5tsp, sugar 2tbsp, margarine 30g", [
    ["Beat the eggs with the milk and a pinch of salt.", "Klits die eiers met die melk en ’n knippie sout."],
    ["Dip the bread in the egg and fry it in the margarine for 2 to 3 minutes a side until golden and set in the middle.", "Doop die brood in die eier en braai dit 2 tot 3 minute aan elke kant in die margarien tot dit goudbruin en in die middel gestol is."],
    ["Sprinkle with cinnamon and sugar.", "Strooi kaneel en suiker oor."],
  ]),
  r("scrambled-egg-beans", ["Scrambled egg and beans on toast", "Roereier en boontjies op roosterbrood", "roereier-en-boontjies"], "breakfast", "eggs", 4, 15, "eggs 6, milk 60ml, baked-beans 1, bread 8, margarine 40g", [
    ["Heat the beans. Toast the bread.", "Maak die boontjies warm. Rooster die brood."],
    ["Beat the eggs with the milk and salt. Stir them slowly in half the margarine over low heat until just set.", "Klits die eiers met die melk en sout. Roer dit stadig in die helfte van die margarien oor lae hitte tot dit net gestol is."],
    ["Spread the toast with the rest of the margarine and serve with the eggs and beans.", "Smeer die roosterbrood met die res van die margarien en sit dit met die eiers en boontjies voor."],
  ], { tip: SOFT_EGG }),
  r("mieliepap-breakfast", ["Soft mealie meal porridge", "Slap mieliepap", "slap-mieliepap"], "breakfast", "veg", 4, 30, "maize-meal 150g, milk 400ml, sugar 3tbsp, margarine 20g", [
    ["Mix the maize meal with 2 cups of cold water. Stir it into 2 cups of boiling water with a pinch of salt.", "Meng die mieliemeel met 2 koppies koue water. Roer dit by 2 koppies kookwater met ’n knippie sout in."],
    ["Cook on low heat for 20 minutes, stirring often.", "Kook dit 20 minute op lae hitte en roer dikwels."],
    ["Serve with milk, sugar and a little margarine.", "Sit dit met melk, suiker en ’n bietjie margarien voor."],
  ]),
  r("avo-egg-toast", ["Avocado and egg on toast", "Avokado en eier op roosterbrood", "avokado-en-eier-op-roosterbrood"], "breakfast", "eggs", 2, 12, "avocado 1, eggs 2, bread 4, lemon 0.5, chilli-flakes 0.25tsp, oil 1tbsp", [
    ["Toast the bread. Mash the avocado with lemon juice and salt.", "Rooster die brood. Druk die avokado fyn met suurlemoensap en sout."],
    ["Fry the eggs in the oil until the whites are set.", "Bak die eiers in die olie tot die eierwit gestol is."],
    ["Spread the avocado, put the eggs on top and sprinkle with chilli.", "Smeer die avokado op, sit die eiers bo-op en strooi brandrissie oor."],
  ], { tip: SOFT_EGG }),

  // ---- sides and braai
  r("potato-salad", ["Potato salad", "Aartappelslaai", "aartappelslaai"], "side", "veg", 6, 50, "potato 7, eggs 3, mayonnaise 150g, onion 0.5, mustard 1tsp, gherkins 60g", [
    ["Boil the potatoes in their skins for 25 to 30 minutes until just soft. Peel them and cut them into cubes while warm.", "Kook die aartappels 25 tot 30 minute in die skil tot dit net sag is. Skil dit en sny dit in blokkies terwyl dit warm is."],
    ["Boil the eggs for 9 minutes, cool them in cold water and chop them.", "Kook die eiers 9 minute, koel dit in koue water af en kap dit."],
    ["Mix the mayonnaise, mustard, salt, finely chopped onion and gherkins. Fold in the potatoes and eggs.", "Meng die mayonnaise, mosterd, sout, fyngekapte ui en agurkies. Vou die aartappels en eiers in."],
    ["Keep it in the fridge until you eat. At a braai it should not stand out for more than two hours, or one on a hot day.", "Hou dit in die yskas tot julle eet. By ’n braai moet dit nie langer as twee uur uitstaan nie, of een op ’n warm dag."],
  ]),
  r("coleslaw", ["Coleslaw", "Koolslaai", "koolslaai"], "side", "veg", 6, 25, "cabbage 500g, carrot 3, mayonnaise 100g, vinegar 1tbsp, sugar 2tsp", [
    ["Shred the cabbage finely and grate the carrots.", "Kerf die kool fyn en rasper die wortels."],
    ["Mix the mayonnaise, vinegar and sugar with salt and pepper.", "Meng die mayonnaise, asyn en suiker met sout en peper."],
    ["Toss and leave for 10 minutes before you serve it.", "Meng alles en laat dit 10 minute staan voor jy dit voorsit."],
  ]),
  r("three-bean-salad", ["Bean salad", "Boontjieslaai", "boontjieslaai"], "side", "beans", 6, 20, "bean-mix 1, butter-beans 1, green-beans 200g, onion 0.5, green-pepper 0.5, vinegar 60ml, sugar 3tbsp, oil 3tbsp", [
    ["Boil the green beans for 5 minutes and cool them. Drain the tins.", "Kook die groenbone 5 minute en laat dit afkoel. Dreineer die blikke."],
    ["Heat the vinegar and sugar until the sugar melts. Add the oil, salt and pepper.", "Verhit die asyn en suiker tot die suiker smelt. Voeg die olie, sout en peper by."],
    ["Mix with all the beans and the finely chopped onion and green pepper. It gets better overnight in the fridge.", "Meng dit met al die bone en die fyngekapte ui en soetrissie. Dit word lekkerder as dit oornag in die yskas staan."],
  ]),
  r("braaibroodjies", ["Braaibroodjies", "Braaibroodjies met kaas en tamatie", "braaibroodjies"], "side", "cheese", 6, 25, "bread 12, cheddar 200g, tomato 3, onion 1, chutney 4tbsp, margarine 50g", [
    ["Spread the bread with margarine on the outside and chutney on the inside.", "Smeer die brood met margarien aan die buitekant en blatjang aan die binnekant."],
    ["Fill with cheese, tomato and thin onion rings. Season with salt and pepper.", "Vul dit met kaas, tamatie en dun uieringe. Geur dit met sout en peper."],
    ["Braai in a closed grid over low coals for 10 to 15 minutes, turning often, until golden and the cheese has melted.", "Braai dit 10 tot 15 minute in ’n toeklaprooster oor lae kole en draai dit dikwels, tot dit goudbruin is en die kaas gesmelt het."],
  ], { tip: COALS }),
  r("roosterkoek", ["Roosterkoek", "Roosterkoek met margarien", "roosterkoek"], "side", "veg", 6, 100, "flour 500g, yeast 1, sugar 1tbsp, margarine 30g", [
    ["Mix the flour, yeast, sugar and a teaspoon of salt. Add 300 ml of warm water and knead for 10 minutes until smooth.", "Meng die meel, gis, suiker en ’n teelepel sout. Voeg 300 ml louwarm water by en knie dit 10 minute tot dit glad is."],
    ["Cover it and let it rise for 45 minutes. Shape 12 flat cakes, flour them and let them rise for 20 minutes.", "Maak dit toe en laat dit 45 minute rys. Vorm 12 plat koeke, strooi meel oor en laat dit 20 minute rys."],
    ["Bake on the grid over low coals for about 15 minutes, turning often. They are done when they sound hollow as you tap them.", "Bak dit omtrent 15 minute op die rooster oor lae kole en draai dit dikwels. Dit is gaar wanneer dit hol klink as jy daarop klop."],
    ["Eat hot with margarine.", "Eet dit warm met margarien."],
  ]),
  r("braai-mealies", ["Mealies with chilli butter", "Braaimielies met brandrissiesmeer", "braaimielies"], "side", "veg", 4, 25, "mealies 4, margarine 40g, chilli-flakes 0.5tsp", [
    ["Boil the mealies for 10 minutes.", "Kook die mielies 10 minute."],
    ["Mix the margarine with the chilli and salt.", "Meng die margarien met die brandrissie en sout."],
    ["Brown the mealies on the grid for about 10 minutes, turning them often, and brush them with the chilli butter.", "Braai die mielies omtrent 10 minute op die rooster bruin, draai dit dikwels en smeer dit met die brandrissiemengsel."],
  ], { tip: COALS }),
  r("creamed-spinach", ["Creamed spinach", "Romerige spinasie", "romerige-spinasie"], "side", "veg", 4, 25, "spinach 500g, onion 1, margarine 20g, flour 1.5tbsp, milk 200ml, cheddar 40g", [
    ["Fry the chopped onion in the margarine. Add the chopped spinach and cook until most of the water is gone.", "Braai die gekapte ui in die margarien. Voeg die gekapte spinasie by en kook dit tot die meeste van die water weg is."],
    ["Sprinkle the flour over, stir, and add the milk slowly until creamy.", "Strooi die meel oor, roer dit, en voeg die melk stadig by tot dit romerig is."],
    ["Stir in the grated cheese and season well.", "Roer die gerasperde kaas in en geur dit goed."],
  ]),
  r("soetpatats", ["Sticky sweet potatoes", "Stowepatats", "stowepatats"], "side", "veg", 6, 50, "sweet-potato 4, sugar 80g, margarine 40g, cinnamon 1tsp", [
    ["Peel the sweet potatoes and cut them into thick slices.", "Skil die patats en sny dit in dik skywe."],
    ["Put them in a wide pot with the sugar, margarine, cinnamon, a pinch of salt and a cup of water.", "Pak dit in ’n wye pot saam met die suiker, margarien, kaneel, ’n knippie sout en ’n koppie water."],
    ["Cook with the lid on for 20 minutes, then without it for 15 minutes until the sauce is sticky. Watch it: sugar burns fast.", "Kook dit 20 minute met die deksel op, en dan 15 minute daarsonder tot die sous taai is. Hou dit dop: suiker brand gou."],
  ]),
  r("pampoenkoekies", ["Pumpkin fritters", "Pampoenkoekies", "pampoenkoekies"], "side", "veg", 6, 45, "pumpkin 500g, flour 120g, baking-powder 2tsp, eggs 1, sugar 3tbsp, cinnamon 1tsp, oil 80ml", [
    ["Boil the pumpkin for 15 minutes until soft, drain it very well and mash it. Let it cool a little.", "Kook die pampoen 15 minute tot dit sag is, dreineer dit baie goed en druk dit fyn. Laat dit ’n bietjie afkoel."],
    ["Mix with the flour, baking powder, egg and a pinch of salt.", "Meng dit met die meel, bakpoeier, eier en ’n knippie sout."],
    ["Fry spoonfuls in shallow oil for 2 to 3 minutes a side until golden and cooked in the middle.", "Braai lepels vol 2 tot 3 minute aan elke kant in vlak olie tot dit goudbruin en in die middel gaar is."],
    ["Sprinkle with cinnamon and sugar while hot.", "Strooi kaneel en suiker oor terwyl dit warm is."],
  ]),
  r("beetroot-salad", ["Fresh beetroot salad", "Vars beetslaai", "vars-beetslaai"], "side", "veg", 6, 70, "beetroot 6, onion 1, vinegar 100ml, sugar 4tbsp", [
    ["Boil the beetroot in their skins for 45 to 60 minutes until a knife slides in. Slip off the skins and slice or grate them.", "Kook die beet 45 tot 60 minute in die skil tot ’n mes maklik ingaan. Trek die skille af en sny of rasper dit."],
    ["Heat the vinegar and sugar with 50 ml of water and a pinch of salt until the sugar melts.", "Verhit die asyn en suiker met 50 ml water en ’n knippie sout tot die suiker smelt."],
    ["Pour it over the beetroot and sliced onion. Serve cold. In a closed jar in the fridge it keeps for five days.", "Gooi dit oor die beet en gesnyde ui. Sit dit koud voor. In ’n toe fles in die yskas hou dit vyf dae."],
  ]),
  r("yellow-rice", ["Yellow rice with raisins", "Geelrys met rosyne", "geelrys-met-rosyne"], "side", "veg", 6, 30, "rice 400g, turmeric 1tsp, cinnamon 0.5tsp, raisins 60g, sugar 1tbsp, margarine 20g", [
    ["Bring the rice to the boil with the turmeric, cinnamon, sugar, raisins, a teaspoon of salt and 1 litre of water. Cover and cook on low heat for 20 minutes until the water is gone.", "Bring die rys tot kookpunt saam met die borrie, kaneel, suiker, rosyne, ’n teelepel sout en 1 liter water. Sit die deksel op en kook dit 20 minute op lae hitte tot die water weg is."],
    ["Leave it for 5 minutes with the lid on and fork in the margarine.", "Laat dit 5 minute met die deksel op staan en roer die margarien met ’n vurk in."],
  ]),
  r("tomato-onion-sous", ["Sheba (tomato and onion sous)", "Sheba (tamatie-en-uiesous)", "sheba"], "side", "veg", 6, 30, "tomato 6, onion 2, chilli 1, garlic 2, sugar 2tsp, vinegar 1tsp, oil 2tbsp", [
    ["Fry the chopped onions slowly in the oil until soft. Add the garlic and chopped chilli.", "Braai die gekapte uie stadig in die olie tot dit sag is. Voeg die knoffel en gekapte brandrissie by."],
    ["Add the chopped tomatoes, sugar, vinegar and salt.", "Voeg die gekapte tamaties, suiker, asyn en sout by."],
    ["Simmer for 15 minutes until thick. Good with pap, wors or bread.", "Laat dit 15 minute prut tot dit dik is. Lekker met pap, wors of brood."],
  ]),
];
