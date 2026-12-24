/** Steps that come back in many recipes, so that they are the same everywhere. English first, then Afrikaans. */
import type { Both } from "../types.ts";

export const RICE: Both = ["Boil the rice in plenty of salted water for about 20 minutes and drain it.", "Kook die rys omtrent 20 minute in baie soutwater en dreineer dit."];
export const RICE_NOW: Both = ["Meanwhile boil the rice in plenty of salted water for about 20 minutes and drain it.", "Kook intussen die rys omtrent 20 minute in baie soutwater en dreineer dit."];
/** 2.5 ml of water for every gram of maize meal: 1.5 cups of water on a cup of meal, as most South African cooks measure it. */
const pap = (en: string, af: string): Both => [
  `Make stiff pap: boil ${en} of salted water, pour in the maize meal in a heap, cover and leave on low heat for 10 minutes. Stir hard until smooth, cover again and steam on the lowest heat for 25 minutes.`,
  `Maak stywe pap: kook ${af} soutwater, gooi die mieliemeel op ’n hoop in, sit die deksel op en los dit 10 minute op lae hitte. Roer hard tot dit glad is, sit die deksel weer op en stoom dit 25 minute op die laagste hitte.`,
];
/** For 400 g and for 450 g of maize meal. */
export const PAP_400 = pap("1 litre", "1 liter"), PAP_450 = pap("1.1 litres", "1,1 liter");
export const SOAK_BOTH: Both = ["Soak the samp and beans overnight in plenty of cold water, in the fridge when it is hot.", "Week die stampmielies en bone oornag in baie koue water, in die yskas as dit warm is."];
export const SOAK_SAMP: Both = ["Soak the samp overnight in plenty of cold water, in the fridge when it is hot.", "Week die stampmielies oornag in baie koue water, in die yskas as dit warm is."];
export const SOAK_BEANS: Both = ["Soak the beans overnight in plenty of cold water, in the fridge when it is hot.", "Week die bone oornag in baie koue water, in die yskas as dit warm is."];
export const COALS: Both = ["The time starts when the coals are ready.", "Die tyd begin wanneer die kole reg is."];
