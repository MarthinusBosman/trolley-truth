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
export const SAMP: Both = ["Samp differs from packet to packet. Taste a few pieces: if they are still hard, cook half an hour longer and add boiling water when it gets dry.", "Stampmielies verskil van pakkie tot pakkie. Proe ’n paar pitte: as hulle nog hard is, kook dit ’n halfuur langer en gooi kookwater by as dit droog word."];
export const THAW: Both = ["Put the frozen fish, in a closed bag, in a bowl of cold water to thaw. It takes about 30 minutes for loose fillets and up to an hour for a solid block. Change the water halfway.", "Sit die bevrore vis in ’n toe sak in ’n bak koue water om te ontdooi. Dit vat omtrent 30 minute vir los filette en tot ’n uur vir ’n soliede blok. Maak die water halfpad vars."];
export const SOFT_EGG: Both = ["For small children, pregnant women, and old or sick people, cook the eggs until nothing is runny.", "Vir klein kinders, swanger vroue en ou of siek mense: maak die eiers gaar tot niks meer loperig is nie."];
export const POTJIE: Both = ["A number 3 potjie (about 8 litres) is the right size. The time starts when the coals are ready.", "’n Nommer 3-potjie (omtrent 8 liter) is die regte grootte. Die tyd begin wanneer die kole reg is."];
export const COALS: Both = ["The time starts when the coals are ready.", "Die tyd begin wanneer die kole reg is."];
