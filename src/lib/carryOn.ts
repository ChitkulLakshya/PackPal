export type Verdict = "yes" | "limited" | "no";

export interface CarryOnItem {
  name: string;
  /** Other words people type for it. */
  aka: string;
  group: "Batteries & electronics" | "Liquids & toiletries" | "Food & drink" | "Tools & sharp things" | "Health & baby" | "Sport & outdoors";
  cabin: Verdict;
  checked: Verdict;
  note: string;
}

/** General rules most airports and airlines share. Local rules can be stricter, and the page says so. */
export const CARRY_ON_ITEMS: CarryOnItem[] = [
  { name: "Power bank", aka: "portable charger battery pack", group: "Batteries & electronics", cabin: "limited", checked: "no", note: "Up to 100 Wh (about 27,000 mAh) is fine. 100 to 160 Wh needs airline approval. Many airlines also limit how many you bring or do not let you use them on board." },
  { name: "Spare camera or drone batteries", aka: "lithium loose battery", group: "Batteries & electronics", cabin: "limited", checked: "no", note: "Cover the contacts or keep each one in its own pouch. The same 100 Wh limit applies." },
  { name: "Laptop or tablet", aka: "computer ipad macbook", group: "Batteries & electronics", cabin: "yes", checked: "limited", note: "Best in the cabin. If you must check it, switch it off fully and protect it from knocks." },
  { name: "Phone", aka: "mobile smartphone", group: "Batteries & electronics", cabin: "yes", checked: "limited", note: "Keep it with you. A checked phone must be fully switched off." },
  { name: "E-cigarette or vape", aka: "vape pen", group: "Batteries & electronics", cabin: "limited", checked: "no", note: "Cabin only, and never used or charged on board. Some countries ban them completely, including India, Singapore and Thailand." },
  { name: "Smart suitcase", aka: "luggage with battery", group: "Batteries & electronics", cabin: "limited", checked: "limited", note: "The battery has to be removable if you check the case, and it then travels with you in the cabin." },
  { name: "Hair straightener", aka: "flat iron curler hair dryer", group: "Batteries & electronics", cabin: "yes", checked: "yes", note: "Corded ones are fine anywhere. Gas-powered ones have their own limits, so ask your airline." },
  { name: "Drone", aka: "quadcopter", group: "Batteries & electronics", cabin: "yes", checked: "limited", note: "Take the batteries out and carry them in the cabin. Check whether your destination allows drones at all." },
  { name: "Shampoo, gel or lotion", aka: "conditioner body wash cream moisturiser", group: "Liquids & toiletries", cabin: "limited", checked: "yes", note: "Containers of 100 ml (3.4 oz) or less, together in one clear bag of about 1 litre. The container size counts, not how full it is." },
  { name: "Toothpaste", aka: "tooth gel", group: "Liquids & toiletries", cabin: "limited", checked: "yes", note: "It counts as a liquid, so 100 ml or less in the cabin." },
  { name: "Sunscreen", aka: "sun cream spf", group: "Liquids & toiletries", cabin: "limited", checked: "yes", note: "100 ml or less in the cabin. Put the big bottle in a checked bag or buy it there." },
  { name: "Perfume or cologne", aka: "fragrance aftershave", group: "Liquids & toiletries", cabin: "limited", checked: "limited", note: "100 ml or less in the cabin. Checked bottles can be up to 500 ml each." },
  { name: "Deodorant spray", aka: "aerosol antiperspirant", group: "Liquids & toiletries", cabin: "limited", checked: "limited", note: "100 ml or less in the cabin. Stick deodorant has no size limit." },
  { name: "Safety razor blades", aka: "razor blade shaving", group: "Liquids & toiletries", cabin: "no", checked: "yes", note: "Loose blades go in a checked bag. Disposable and cartridge razors are fine in the cabin." },
  { name: "Nail scissors", aka: "scissors nail clippers tweezers", group: "Tools & sharp things", cabin: "limited", checked: "yes", note: "Usually fine when the blades are short: under 6 cm in the EU and UK, under 4 inches in the US. Security has the last word." },
  { name: "Pocket knife or multitool", aka: "swiss army knife leatherman", group: "Tools & sharp things", cabin: "no", checked: "yes", note: "Wrap the blade and check it. Security will take it from a cabin bag." },
  { name: "Tools", aka: "screwdriver spanner wrench hammer", group: "Tools & sharp things", cabin: "limited", checked: "yes", note: "Small ones may pass, but the length limit depends on the country. A checked bag is the safe choice." },
  { name: "Lighter", aka: "cigarette lighter matches", group: "Tools & sharp things", cabin: "limited", checked: "no", note: "One small lighter, carried on you and not in a bag. Some countries, including India and China, do not allow any." },
  { name: "Sandwiches and snacks", aka: "food biscuits fruit", group: "Food & drink", cabin: "yes", checked: "yes", note: "Solid food gets through security. Customs may take fresh fruit, meat and dairy when you land." },
  { name: "Peanut butter, jam or honey", aka: "spread sauce yoghurt chutney", group: "Food & drink", cabin: "limited", checked: "yes", note: "If you can spread or pour it, it counts as a liquid: 100 ml or less in the cabin." },
  { name: "Water bottle", aka: "drink", group: "Food & drink", cabin: "limited", checked: "yes", note: "Bring it empty and fill it after security." },
  { name: "Wine or spirits", aka: "alcohol liquor whisky duty free", group: "Food & drink", cabin: "limited", checked: "limited", note: "Checked: up to 5 litres between 24% and 70% alcohol. Nothing over 70%. Duty-free bottles stay in their sealed bag." },
  { name: "Prescription medicine", aka: "tablets pills medication drugs", group: "Health & baby", cabin: "yes", checked: "limited", note: "Keep it in the cabin in its original box with the prescription. Some common medicines are restricted abroad, so check first." },
  { name: "Liquid medicine", aka: "insulin syrup", group: "Health & baby", cabin: "yes", checked: "yes", note: "Can be over 100 ml when you need it for the trip. Tell security about it and bring proof." },
  { name: "Needles and syringes", aka: "injection epipen", group: "Health & baby", cabin: "limited", checked: "yes", note: "Allowed in the cabin with the medicine they are for and a doctor's note or prescription." },
  { name: "Baby milk and food", aka: "formula breast milk", group: "Health & baby", cabin: "yes", checked: "yes", note: "Can be over 100 ml when you travel with the baby. Security may test it." },
  { name: "Pushchair", aka: "stroller pram buggy", group: "Health & baby", cabin: "limited", checked: "yes", note: "Most airlines take it at the gate for free. Only very compact ones fit on board." },
  { name: "Trekking poles", aka: "hiking sticks walking poles", group: "Sport & outdoors", cabin: "no", checked: "yes", note: "Check them. Walking sticks you need to get around are fine in the cabin." },
  { name: "Camping stove", aka: "cooker burner", group: "Sport & outdoors", cabin: "limited", checked: "limited", note: "Only if it is new or completely free of fuel. Ask your airline before you fly." },
  { name: "Gas canister", aka: "fuel butane propane", group: "Sport & outdoors", cabin: "no", checked: "no", note: "Never allowed. Buy fuel when you arrive and leave the rest behind." },
  { name: "Tent", aka: "pegs camping", group: "Sport & outdoors", cabin: "limited", checked: "yes", note: "The fabric is fine, but pegs and poles are often refused in the cabin." },
  { name: "Tennis racket or bat", aka: "cricket baseball golf club", group: "Sport & outdoors", cabin: "limited", checked: "yes", note: "Bats and clubs must be checked. Rackets are often allowed, depending on the airline." },
  { name: "Bear or pepper spray", aka: "self defence mace", group: "Sport & outdoors", cabin: "no", checked: "no", note: "Treat it as not allowed. Rules differ by country and it is illegal to own in many." },
];

export function searchCarryOn(query: string): CarryOnItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return CARRY_ON_ITEMS;
  return CARRY_ON_ITEMS.filter((item) => {
    const text = `${item.name} ${item.aka} ${item.group}`.toLowerCase();
    return words.every((word) => text.includes(word) || (word.endsWith("s") && text.includes(word.slice(0, -1))));
  });
}
