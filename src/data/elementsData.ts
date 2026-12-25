export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'halogen'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide'
  | 'unknown';

export type MatterState = 'Solid' | 'Liquid' | 'Gas' | 'Unknown';

export interface ElementData {
  number: number;
  symbol: string;
  name: string;
  mass: string;
  category: ElementCategory;
  block: 's' | 'p' | 'd' | 'f';
  period: number;
  group: number | null;
  row: number;
  col: number;
  electronConfig: string;
  shells: number[];
  electronegativity: number | null;
  atomicRadius: number | null;
  ionizationEnergy: number | null;
  oxidationStates: string;
  standardState: MatterState;
  melt: number | null;
  boil: number | null;
  discoveryYear: string;
  discoverer: string;
  uses: string;
  summary: string;
}

export interface CategoryMeta {
  id: ElementCategory;
  label: string;
  shortLabel: string;
  cssVarPrefix: string;
}

export const CATEGORY_META: Record<ElementCategory, CategoryMeta> = {
  'alkali-metal': { id: 'alkali-metal', label: 'Alkali Metals', shortLabel: 'Alkali', cssVarPrefix: 'alkali' },
  'alkaline-earth': { id: 'alkaline-earth', label: 'Alkaline Earth', shortLabel: 'Alk. Earth', cssVarPrefix: 'alkaline' },
  'transition-metal': { id: 'transition-metal', label: 'Transition Metals', shortLabel: 'Transition', cssVarPrefix: 'transition' },
  'post-transition': { id: 'post-transition', label: 'Post-Transition Metals', shortLabel: 'Post-Trans.', cssVarPrefix: 'post-transition' },
  metalloid: { id: 'metalloid', label: 'Metalloids', shortLabel: 'Metalloid', cssVarPrefix: 'metalloid' },
  'reactive-nonmetal': { id: 'reactive-nonmetal', label: 'Reactive Nonmetals', shortLabel: 'Nonmetal', cssVarPrefix: 'nonmetal' },
  halogen: { id: 'halogen', label: 'Halogens', shortLabel: 'Halogen', cssVarPrefix: 'halogen' },
  'noble-gas': { id: 'noble-gas', label: 'Noble Gases', shortLabel: 'Noble Gas', cssVarPrefix: 'noble' },
  lanthanide: { id: 'lanthanide', label: 'Lanthanides', shortLabel: 'Lanthanide', cssVarPrefix: 'lanthanide' },
  actinide: { id: 'actinide', label: 'Actinides', shortLabel: 'Actinide', cssVarPrefix: 'actinide' },
  unknown: { id: 'unknown', label: 'Unknown Properties', shortLabel: 'Unknown', cssVarPrefix: 'unknown' },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORY_META);

export function getStateAtTemperature(el: ElementData, tempK: number): MatterState {
  const { melt, boil, standardState } = el;
  if (melt === null && boil === null) {
    return tempK >= 270 && tempK <= 320 ? standardState : 'Unknown';
  }
  // Sublimation at 1 atm (e.g., Carbon, Arsenic)
  if (melt !== null && boil !== null && boil < melt) {
    return tempK >= boil ? 'Gas' : 'Solid';
  }
  if (boil !== null && tempK >= boil) {
    return 'Gas';
  }
  if (melt !== null && tempK >= melt) {
    return 'Liquid';
  }
  if (melt !== null && tempK < melt) {
    return 'Solid';
  }
  // Helium remains liquid down to 0 K at 1 atm
  if (melt === null && boil !== null && tempK < boil) {
    return 'Liquid';
  }
  return standardState;
}

export function kelvinToCelsius(k: number): number {
  return Math.round((k - 273.15) * 10) / 10;
}

export function getCategoryStyles(category: ElementCategory): {
  bg: string;
  fg: string;
  border: string;
} {
  const prefix = CATEGORY_META[category].cssVarPrefix;
  return {
    bg: `var(--cat-${prefix}-bg)`,
    fg: `var(--cat-${prefix}-fg)`,
    border: `var(--cat-${prefix}-border)`,
  };
}

/**
 * Compact tuple definition expanded into strongly-typed ElementData objects for all 118 elements.
 * Tuple order:
 * [number, symbol, name, mass, category, block, period, group, row, col,
 *  electronConfig, shells, electronegativity, atomicRadius, ionizationEnergy,
 *  oxidationStates, standardState, melt, boil, discoveryYear, discoverer, uses, summary]
 */
type ElementTuple = [
  number, string, string, string, ElementCategory, 's' | 'p' | 'd' | 'f',
  number, number | null, number, number, string, number[],
  number | null, number | null, number | null, string, MatterState,
  number | null, number | null, string, string, string, string
];

const RAW_ELEMENTS: ElementTuple[] = [
  [1, 'H', 'Hydrogen', '1.008', 'reactive-nonmetal', 's', 1, 1, 1, 1, '1s¹', [1], 2.20, 53, 1312, '-1, +1', 'Gas', 13.99, 20.27, '1766', 'Henry Cavendish', 'Rocket fuel, ammonia synthesis, fuel cells, petroleum refining', 'The lightest and most abundant chemical element in the universe, fueling stellar fusion and forming water with oxygen.'],
  [2, 'He', 'Helium', '4.0026', 'noble-gas', 's', 1, 18, 1, 18, '1s²', [2], null, 31, 2372, '0', 'Gas', null, 4.22, '1868', 'Pierre Janssen & Norman Lockyer', 'MRI superconducting magnet cooling, deep-sea breathing mixes, balloons, leak detection', 'A colorless, odorless, inert monatomic gas with the lowest boiling point of all elements.'],
  [3, 'Li', 'Lithium', '6.94', 'alkali-metal', 's', 2, 1, 2, 1, '[He] 2s¹', [2, 1], 0.98, 167, 520, '+1', 'Solid', 453.65, 1603, '1817', 'Johan August Arfwedson', 'Rechargeable EV & smartphone batteries, heat-resistant glass, mood-stabilizing medicine', 'The lightest metal and least dense solid element; reacts briskly with water to yield hydrogen gas.'],
  [4, 'Be', 'Beryllium', '9.0122', 'alkaline-earth', 's', 2, 2, 2, 2, '[He] 2s²', [2, 2], 1.57, 112, 900, '+2', 'Solid', 1560, 2742, '1798', 'Louis Nicolas Vauquelin', 'Aerospace structural alloys, X-ray tube windows, James Webb Space Telescope mirrors', 'A stiff, lightweight, steel-gray alkaline earth metal transparent to X-rays and highly toxic as dust.'],
  [5, 'B', 'Boron', '10.81', 'metalloid', 'p', 2, 13, 2, 13, '[He] 2s² 2p¹', [2, 3], 2.04, 87, 801, '+3', 'Solid', 2349, 4200, '1808', 'Joseph Louis Gay-Lussac & Humphry Davy', 'Borosilicate lab glassware, fiberglass insulation, neodymium magnets, semiconductor doping', 'A hard, brittle metalloid essential to plant cell walls and high-strength composite fibers.'],
  [6, 'C', 'Carbon', '12.011', 'reactive-nonmetal', 'p', 2, 14, 2, 14, '[He] 2s² 2p²', [2, 4], 2.55, 67, 1086, '-4, +2, +4', 'Solid', 3823, 3915, 'Ancient', 'Known since antiquity', 'Organic life, steel alloys, graphite electrodes, diamond cutting tools, carbon fiber', 'Tetravalent backbone of organic chemistry, capable of forming long chains and allotropes from graphite to diamond.'],
  [7, 'N', 'Nitrogen', '14.007', 'reactive-nonmetal', 'p', 2, 15, 2, 15, '[He] 2s² 2p³', [2, 5], 3.04, 56, 1402, '-3, +3, +5', 'Gas', 63.15, 77.36, '1772', 'Daniel Rutherford', 'Fertilizers (Haber process), cryogenic liquid nitrogen, food packaging, amino acids', 'Makes up 78% of Earth’s atmosphere as a triple-bonded diatomic gas vital to proteins and DNA.'],
  [8, 'O', 'Oxygen', '15.999', 'reactive-nonmetal', 'p', 2, 16, 2, 16, '[He] 2s² 2p⁴', [2, 6], 3.44, 48, 1314, '-2, -1', 'Gas', 54.36, 90.19, '1774', 'Carl Wilhelm Scheele & Joseph Priestley', 'Cellular respiration, steelmaking, medical life support, rocket oxidizers, ozone shielding', 'Highly reactive chalcogen forming oxides with nearly every element and sustaining aerobic life.'],
  [9, 'F', 'Fluorine', '18.998', 'halogen', 'p', 2, 17, 2, 17, '[He] 2s² 2p⁵', [2, 7], 3.98, 42, 1681, '-1', 'Gas', 53.48, 85.03, '1886', 'Henri Moissan', 'PTFE (Teflon) coatings, toothpaste fluorides, uranium enrichment, refrigerants', 'The most electronegative and chemically reactive element, appearing as a pale yellow corrosive gas.'],
  [10, 'Ne', 'Neon', '20.180', 'noble-gas', 'p', 2, 18, 2, 18, '[He] 2s² 2p⁶', [2, 8], null, 38, 2081, '0', 'Gas', 24.56, 27.10, '1898', 'William Ramsay & Morris Travers', 'High-voltage discharge signs, helium-neon lasers, cryogenic refrigeration', 'A chemically inert noble gas that emits a brilliant reddish-orange glow in electrical discharge tubes.'],
  [11, 'Na', 'Sodium', '22.990', 'alkali-metal', 's', 3, 1, 3, 1, '[Ne] 3s¹', [2, 8, 1], 0.93, 190, 496, '+1', 'Solid', 370.94, 1156, '1807', 'Humphry Davy', 'Table salt (NaCl), street lamps, liquid-metal reactor coolants, soap manufacturing', 'A soft, silvery alkali metal that reacts vigorously with water to release heat and hydrogen gas.'],
  [12, 'Mg', 'Magnesium', '24.305', 'alkaline-earth', 's', 3, 2, 3, 2, '[Ne] 3s²', [2, 8, 2], 1.31, 145, 738, '+2', 'Solid', 923, 1363, '1755', 'Joseph Black', 'Lightweight automotive alloys, flares, chlorophyll center atom, antacids', 'A bright structural metal that burns with an intense white flame and powers photosynthesis in chlorophyll.'],
  [13, 'Al', 'Aluminum', '26.982', 'post-transition', 'p', 3, 13, 3, 13, '[Ne] 3s² 3p¹', [2, 8, 3], 1.61, 118, 578, '+3', 'Solid', 933.47, 2743, '1825', 'Hans Christian Ørsted', 'Aircraft frames, beverage cans, power transmission lines, architectural foil', 'The most abundant metal in Earth’s crust, prized for its low density and self-passivating oxide layer.'],
  [14, 'Si', 'Silicon', '28.085', 'metalloid', 'p', 3, 14, 3, 14, '[Ne] 3s² 3p²', [2, 8, 4], 1.90, 111, 787, '-4, +4', 'Solid', 1687, 3538, '1824', 'Jöns Jacob Berzelius', 'Microchips, solar photovoltaic cells, glass, silicone polymers, concrete', 'A hard crystalline metalloid forming silicate rocks and serving as the foundation of modern electronics.'],
  [15, 'P', 'Phosphorus', '30.974', 'reactive-nonmetal', 'p', 3, 15, 3, 15, '[Ne] 3s² 3p³', [2, 8, 5], 2.19, 98, 1012, '-3, +3, +5', 'Solid', 317.3, 553.7, '1669', 'Hennig Brand', 'Fertilizers, safety matches, ATP energy molecules, DNA sugar-phosphate backbone', 'A multivalent nonmetal existing as reactive white and stable red allotropes, essential to all living cells.'],
  [16, 'S', 'Sulfur', '32.06', 'reactive-nonmetal', 'p', 3, 16, 3, 16, '[Ne] 3s² 3p⁴', [2, 8, 6], 2.58, 88, 1000, '-2, +4, +6', 'Solid', 388.36, 717.8, 'Ancient', 'Known since antiquity', 'Sulfuric acid production, rubber vulcanization, fungicides, amino acids', 'A bright lemon-yellow crystalline solid forming rings of S₈ molecules and vital industrial acids.'],
  [17, 'Cl', 'Chlorine', '35.45', 'halogen', 'p', 3, 17, 3, 17, '[Ne] 3s² 3p⁵', [2, 8, 7], 3.16, 79, 1251, '-1, +1, +5, +7', 'Gas', 171.6, 239.11, '1774', 'Carl Wilhelm Scheele', 'Drinking water disinfection, PVC plastics, bleach, pharmaceutical synthesis', 'A yellow-green oxidizing halogen gas essential for public water sanitation and salt chemistry.'],
  [18, 'Ar', 'Argon', '39.948', 'noble-gas', 'p', 3, 18, 3, 18, '[Ne] 3s² 3p⁶', [2, 8, 8], null, 71, 1521, '0', 'Gas', 83.81, 87.30, '1894', 'Lord Rayleigh & William Ramsay', 'MIG/TIG arc welding shielding gas, double-pane window insulation, incandescent bulbs', 'The third most abundant gas in Earth’s atmosphere (0.93%), providing an economical inert blanket.'],
  [19, 'K', 'Potassium', '39.098', 'alkali-metal', 's', 4, 1, 4, 1, '[Ar] 4s¹', [2, 8, 8, 1], 0.82, 243, 419, '+1', 'Solid', 336.7, 1032, '1807', 'Humphry Davy', 'Agricultural potash fertilizers, nerve signal transmission, liquid soaps, gunpowder', 'A soft silvery metal that ignites spontaneously with a lilac flame when dropped in water.'],
  [20, 'Ca', 'Calcium', '40.078', 'alkaline-earth', 's', 4, 2, 4, 2, '[Ar] 4s²', [2, 8, 8, 2], 1.00, 194, 590, '+2', 'Solid', 1115, 1757, '1808', 'Humphry Davy', 'Portland cement, limestone construction, human bones & teeth, steel deoxidizer', 'An essential structural mineral for skeletons and shells, widely distributed as calcium carbonate.'],
  [21, 'Sc', 'Scandium', '44.956', 'transition-metal', 'd', 4, 3, 4, 3, '[Ar] 3d¹ 4s²', [2, 8, 9, 2], 1.36, 184, 633, '+3', 'Solid', 1814, 3109, '1879', 'Lars Fredrik Nilson', 'High-strength aluminum-scandium aerospace frames, stadium halide lamps, solid oxide fuel cells', 'A silvery-white d-block metal historically classified among the rare-earth elements.'],
  [22, 'Ti', 'Titanium', '47.867', 'transition-metal', 'd', 4, 4, 4, 4, '[Ar] 3d² 4s²', [2, 8, 10, 2], 1.54, 176, 659, '+2, +3, +4', 'Solid', 1941, 3560, '1791', 'William Gregor', 'Jet engines, biocompatible surgical implants, white TiO₂ pigment, submarine hulls', 'Renowned for an unmatched strength-to-weight ratio and near-total corrosion resistance in seawater.'],
  [23, 'V', 'Vanadium', '50.942', 'transition-metal', 'd', 4, 5, 4, 5, '[Ar] 3d³ 4s²', [2, 8, 11, 2], 1.63, 171, 651, '+2, +3, +4, +5', 'Solid', 2183, 3680, '1801', 'Andrés Manuel del Río', 'High-strength tool steel alloys, grid-scale redox flow batteries, sulfuric acid catalyst', 'A hard ductile transition metal exhibiting vivid multicolored oxidation states in aqueous solution.'],
  [24, 'Cr', 'Chromium', '51.996', 'transition-metal', 'd', 4, 6, 4, 6, '[Ar] 3d⁵ 4s¹', [2, 8, 13, 1], 1.66, 166, 653, '+2, +3, +6', 'Solid', 2180, 2944, '1797', 'Louis Nicolas Vauquelin', 'Stainless steel corrosion protection, chrome electroplating, emerald & ruby coloration', 'A lustrous steely metal named for the vivid hues of its compounds, critical to stainless steel.'],
  [25, 'Mn', 'Manganese', '54.938', 'transition-metal', 'd', 4, 7, 4, 7, '[Ar] 3d⁵ 4s²', [2, 8, 13, 2], 1.55, 161, 717, '+2, +4, +7', 'Solid', 1519, 2334, '1774', 'Johan Gottlieb Gahn', 'Steel desulfurization, alkaline battery cathodes, water-splitting enzymes in plants', 'An indispensable metallurgical element that removes brittle sulfur impurities from molten steel.'],
  [26, 'Fe', 'Iron', '55.845', 'transition-metal', 'd', 4, 8, 4, 8, '[Ar] 3d⁶ 4s²', [2, 8, 14, 2], 1.83, 156, 763, '+2, +3', 'Solid', 1811, 3134, 'Ancient', 'Known since antiquity', 'Structural steel, permanent magnets, hemoglobin oxygen transport, Haber catalyst', 'Earth’s most abundant element by mass, forming our planet’s core and carrying oxygen in blood.'],
  [27, 'Co', 'Cobalt', '58.933', 'transition-metal', 'd', 4, 9, 4, 9, '[Ar] 3d⁷ 4s²', [2, 8, 15, 2], 1.88, 152, 760, '+2, +3', 'Solid', 1768, 3200, '1735', 'Georg Brandt', 'Lithium-ion battery cathodes, jet turbine superalloys, cobalt-blue glass, vitamin B₁₂', 'A ferromagnetic transition metal valued for high-temperature superalloys and deep blue pigments.'],
  [28, 'Ni', 'Nickel', '58.693', 'transition-metal', 'd', 4, 10, 4, 10, '[Ar] 3d⁸ 4s²', [2, 8, 16, 2], 1.91, 149, 737, '+2, +3', 'Solid', 1728, 3003, '1751', 'Axel Fredrik Cronstedt', 'Stainless steel, coinage, rechargeable batteries, hydrogenation catalysts', 'A silvery corrosion-resistant metal essential for austenitic stainless steels and industrial catalysis.'],
  [29, 'Cu', 'Copper', '63.546', 'transition-metal', 'd', 4, 11, 4, 11, '[Ar] 3d¹⁰ 4s¹', [2, 8, 18, 1], 1.90, 145, 746, '+1, +2', 'Solid', 1357.77, 2835, 'Ancient', 'Known since antiquity', 'Electrical wiring, plumbing, bronze & brass alloys, antimicrobial touch surfaces', 'A reddish-orange ductile metal with exceptional thermal and electrical conductivity.'],
  [30, 'Zn', 'Zinc', '65.38', 'transition-metal', 'd', 4, 12, 4, 12, '[Ar] 3d¹⁰ 4s²', [2, 8, 18, 2], 1.65, 142, 906, '+2', 'Solid', 692.68, 1180, '1746', 'Andreas Sigismund Marggraf', 'Hot-dip steel galvanizing, brass alloys, sunscreen (ZnO), immune system enzymes', 'A bluish-white metal protecting millions of tons of steel from rust through sacrificial galvanization.'],
  [31, 'Ga', 'Gallium', '69.723', 'post-transition', 'p', 4, 13, 4, 13, '[Ar] 3d¹⁰ 4s² 4p¹', [2, 8, 18, 3], 1.81, 136, 579, '+3', 'Solid', 302.91, 2673, '1875', 'Paul-Émile Lecoq de Boisbaudran', 'Blue/white LEDs (GaN), RF microwave chips (GaAs), high-temperature thermometers', 'A silvery metal that melts right in the palm of a human hand (29.76 °C) while staying liquid up to 2400 °C.'],
  [32, 'Ge', 'Germanium', '72.630', 'metalloid', 'p', 4, 14, 4, 14, '[Ar] 3d¹⁰ 4s² 4p²', [2, 8, 18, 4], 2.01, 125, 762, '+2, +4', 'Solid', 1211.4, 3106, '1886', 'Clemens Winkler', 'Fiber-optic cores, infrared night-vision lenses, high-efficiency space solar cells', 'A lustrous grayish-white metalloid whose properties famously matched Mendeleev’s predictions.'],
  [33, 'As', 'Arsenic', '74.922', 'metalloid', 'p', 4, 15, 4, 15, '[Ar] 3d¹⁰ 4s² 4p³', [2, 8, 18, 5], 2.18, 114, 947, '-3, +3, +5', 'Solid', 1090, 887, '1250', 'Albertus Magnus', 'Gallium arsenide semiconductors, specialized lead-acid battery alloys, wood preservatives', 'A notoriously toxic metalloid that sublimates directly from solid to gas at atmospheric pressure.'],
  [34, 'Se', 'Selenium', '78.971', 'reactive-nonmetal', 'p', 4, 16, 4, 16, '[Ar] 3d¹⁰ 4s² 4p⁴', [2, 8, 18, 6], 2.55, 103, 941, '-2, +4, +6', 'Solid', 494, 958, '1817', 'Jöns Jacob Berzelius', 'Thin-film CIGS solar panels, glass decolorization, photocopiers, antioxidant enzymes', 'A photoconductive nonmetal whose electrical conductivity increases dramatically under illumination.'],
  [35, 'Br', 'Bromine', '79.904', 'halogen', 'p', 4, 17, 4, 17, '[Ar] 3d¹⁰ 4s² 4p⁵', [2, 8, 18, 7], 2.96, 94, 1140, '-1, +1, +5', 'Liquid', 265.8, 332.0, '1826', 'Antoine Jérôme Balard', 'Flame retardants, oil-well drilling brines, water sanitation, organic synthesis', 'One of only two elements that are liquid at room temperature, emitting dense reddish-brown vapor.'],
  [36, 'Kr', 'Krypton', '83.798', 'noble-gas', 'p', 4, 18, 4, 18, '[Ar] 3d¹⁰ 4s² 4p⁶', [2, 8, 18, 8], 3.00, 88, 1351, '0, +2', 'Gas', 115.78, 119.93, '1898', 'William Ramsay & Morris Travers', 'High-speed photography flashes, excimer lasers, energy-efficient window fills', 'A heavy noble gas producing bright white spectral emission lines used in precision metrology.'],
  [37, 'Rb', 'Rubidium', '85.468', 'alkali-metal', 's', 5, 1, 5, 1, '[Kr] 5s¹', [2, 8, 18, 8, 1], 0.82, 265, 403, '+1', 'Solid', 312.45, 961, '1861', 'Robert Bunsen & Gustav Kirchhoff', 'Atomic clocks for GPS satellites, Bose-Einstein condensate research, vacuum tube getters', 'An ultra-reactive soft alkali metal that ignites in air and reacts explosively with water.'],
  [38, 'Sr', 'Strontium', '87.62', 'alkaline-earth', 's', 5, 2, 5, 2, '[Kr] 5s²', [2, 8, 18, 8, 2], 0.95, 219, 550, '+2', 'Solid', 1050, 1650, '1790', 'Adair Crawford', 'Crimson fireworks & distress flares, optical lattice atomic clocks, ferrite magnets', 'A silvery-yellow metal famous for imparting a brilliant crimson color to flames and pyrotechnics.'],
  [39, 'Y', 'Yttrium', '88.906', 'transition-metal', 'd', 5, 3, 5, 3, '[Kr] 4d¹ 5s²', [2, 8, 18, 9, 2], 1.22, 212, 600, '+3', 'Solid', 1799, 3203, '1794', 'Johan Gadolin', 'YAG solid-state lasers, white LED phosphors, YBCO high-temperature superconductors', 'A silvery rare-earth transition metal named after the Swedish village of Ytterby.'],
  [40, 'Zr', 'Zirconium', '91.224', 'transition-metal', 'd', 5, 4, 5, 4, '[Kr] 4d² 5s²', [2, 8, 18, 10, 2], 1.33, 206, 640, '+4', 'Solid', 2128, 4650, '1789', 'Martin Heinrich Klaproth', 'Nuclear fuel rod cladding, ceramic knives, cubic zirconia gemstones, dental crowns', 'A corrosion-proof transition metal with remarkably low thermal neutron absorption.'],
  [41, 'Nb', 'Niobium', '92.906', 'transition-metal', 'd', 5, 5, 5, 5, '[Kr] 4d⁴ 5s¹', [2, 8, 18, 12, 1], 1.60, 198, 652, '+3, +5', 'Solid', 2750, 5017, '1801', 'Charles Hatchett', 'Superconducting MRI magnets (NbTi), rocket nozzle superalloys, pipeline steel', 'A ductile refractory metal that becomes superconducting at cryogenic temperatures.'],
  [42, 'Mo', 'Molybdenum', '95.95', 'transition-metal', 'd', 5, 6, 5, 6, '[Kr] 4d⁵ 5s¹', [2, 8, 18, 13, 1], 2.16, 190, 684, '+4, +6', 'Solid', 2896, 4912, '1778', 'Carl Wilhelm Scheele', 'High-temperature steel alloys, MoS₂ solid lubricants, nitrogen-fixing enzymes', 'Possesses one of the highest melting points among elements and strengthens steel at extreme heat.'],
  [43, 'Tc', 'Technetium', '(98)', 'transition-metal', 'd', 5, 7, 5, 7, '[Kr] 4d⁵ 5s²', [2, 8, 18, 13, 2], 1.90, 183, 702, '+4, +7', 'Solid', 2430, 4538, '1937', 'Carlo Perrier & Emilio Segrè', 'Medical nuclear imaging (Tc-99m), corrosion inhibitors in closed steel loops', 'The lightest element with no stable isotopes; the first element ever produced artificially.'],
  [44, 'Ru', 'Ruthenium', '101.07', 'transition-metal', 'd', 5, 8, 5, 8, '[Kr] 4d⁷ 5s¹', [2, 8, 18, 15, 1], 2.20, 178, 710, '+3, +4, +8', 'Solid', 2607, 4423, '1844', 'Karl Ernst Claus', 'Olefin metathesis catalysts, thick-film chip resistors, wear-resistant electrical contacts', 'A rare platinum-group metal powering Nobel Prize-winning organic synthesis catalysts.'],
  [45, 'Rh', 'Rhodium', '102.91', 'transition-metal', 'd', 5, 9, 5, 9, '[Kr] 4d⁸ 5s¹', [2, 8, 18, 16, 1], 2.28, 173, 720, '+3', 'Solid', 2237, 3968, '1803', 'William Hyde Wollaston', 'Three-way automotive catalytic converters, mirror-bright white gold plating, nitric acid production', 'An extraordinarily reflective, corrosion-immune noble metal essential for reducing NOₓ exhaust emissions.'],
  [46, 'Pd', 'Palladium', '106.42', 'transition-metal', 'd', 5, 10, 5, 10, '[Kr] 4d¹⁰', [2, 8, 18, 18], 2.20, 169, 804, '+2, +4', 'Solid', 1828.05, 3236, '1803', 'William Hyde Wollaston', 'Catalytic converters, hydrogen purification membranes, cross-coupling chemistry, electronics', 'A silvery platinum-group metal able to absorb up to 900 times its own volume of hydrogen gas.'],
  [47, 'Ag', 'Silver', '107.87', 'transition-metal', 'd', 5, 11, 5, 11, '[Kr] 4d¹⁰ 5s¹', [2, 8, 18, 18, 1], 1.93, 165, 731, '+1', 'Solid', 1234.93, 2435, 'Ancient', 'Known since antiquity', 'Solar panel conductive paste, precision mirrors, electronics, antimicrobial dressings, coinage', 'Holds the highest electrical conductivity, thermal conductivity, and optical reflectivity of any metal.'],
  [48, 'Cd', 'Cadmium', '112.41', 'transition-metal', 'd', 5, 12, 5, 12, '[Kr] 4d¹⁰ 5s²', [2, 8, 18, 18, 2], 1.69, 161, 868, '+2', 'Solid', 594.22, 1040, '1817', 'Friedrich Stromeyer', 'CdTe thin-film solar panels, quantum dot displays, nuclear control rods', 'A soft bluish-white metal used in specialized solar photovoltaics and neutron-absorbing barriers.'],
  [49, 'In', 'Indium', '114.82', 'post-transition', 'p', 5, 13, 5, 13, '[Kr] 4d¹⁰ 5s² 5p¹', [2, 8, 18, 18, 3], 1.78, 156, 558, '+3', 'Solid', 429.75, 2345, '1863', 'Ferdinand Reich & Hieronymus Theodor Richter', 'Transparent ITO touchscreens & OLED displays, low-melting solders, cryogenic seals', 'A remarkably soft silvery metal that emits a crisp crackling “cry” when bent; enables touchscreens.'],
  [50, 'Sn', 'Tin', '118.71', 'post-transition', 'p', 5, 14, 5, 14, '[Kr] 4d¹⁰ 5s² 5p²', [2, 8, 18, 18, 4], 1.96, 145, 709, '+2, +4', 'Solid', 505.08, 2875, 'Ancient', 'Known since antiquity', 'Lead-free electronics solder, bronze alloys, float-glass manufacturing, tinplate cans', 'A malleable metal that launched the Bronze Age and now connects virtually every modern circuit board.'],
  [51, 'Sb', 'Antimony', '121.76', 'metalloid', 'p', 5, 15, 5, 15, '[Kr] 4d¹⁰ 5s² 5p³', [2, 8, 18, 18, 5], 2.05, 133, 834, '-3, +3, +5', 'Solid', 903.78, 1908, 'Ancient', 'Known since antiquity', 'Flame-retardant textiles, lead-acid battery hardening, infrared detectors', 'A lustrous gray metalloid that expands slightly upon freezing, making it ideal for crisp metal castings.'],
  [52, 'Te', 'Tellurium', '127.60', 'metalloid', 'p', 5, 16, 5, 16, '[Kr] 4d¹⁰ 5s² 5p⁴', [2, 8, 18, 18, 6], 2.10, 123, 869, '-2, +4, +6', 'Solid', 722.66, 1261, '1782', 'Franz-Joseph Müller von Reichenstein', 'Thermoelectric coolers (Bi₂Te₃), CdTe solar panels, phase-change memory alloys', 'A rare brittle metalloid essential to solid-state thermoelectric generators and thin-film solar cells.'],
  [53, 'I', 'Iodine', '126.90', 'halogen', 'p', 5, 17, 5, 17, '[Kr] 4d¹⁰ 5s² 5p⁵', [2, 8, 18, 18, 7], 2.66, 115, 1008, '-1, +1, +5, +7', 'Solid', 386.85, 457.4, '1811', 'Bernard Courtois', 'Iodized salt (thyroid hormones), surgical antiseptics, X-ray contrast agents, LCD polarizers', 'A lustrous violet-black crystalline halogen that sublimes gently into vivid purple vapor.'],
  [54, 'Xe', 'Xenon', '131.29', 'noble-gas', 'p', 5, 18, 5, 18, '[Kr] 4d¹⁰ 5s² 5p⁶', [2, 8, 18, 18, 8], 2.60, 108, 1170, '0, +2, +4, +6', 'Gas', 161.4, 165.05, '1898', 'William Ramsay & Morris Travers', 'Spacecraft Hall-effect ion thrusters, cinema projection lamps, dark-matter detectors', 'A dense noble gas capable of forming real fluorides and propelling deep-space electric spacecraft.'],
  [55, 'Cs', 'Cesium', '132.91', 'alkali-metal', 's', 6, 1, 6, 1, '[Xe] 6s¹', [2, 8, 18, 18, 8, 1], 0.79, 298, 376, '+1', 'Solid', 301.7, 944, '1860', 'Robert Bunsen & Gustav Kirchhoff', 'SI standard atomic clocks, oil drilling fluids, photoelectric cells, ion propulsion', 'A golden-silvery alkali metal with the lowest electronegativity; explodes violently upon touching water.'],
  [56, 'Ba', 'Barium', '137.33', 'alkaline-earth', 's', 6, 2, 6, 2, '[Xe] 6s²', [2, 8, 18, 18, 8, 2], 0.89, 253, 503, '+2', 'Solid', 1000, 2118, '1808', 'Humphry Davy', 'Medical GI tract X-ray contrast (BaSO₄), green fireworks, petroleum drilling mud', 'A dense alkaline earth metal whose insoluble sulfate safely blocks X-rays for digestive imaging.'],
  [57, 'La', 'Lanthanum', '138.91', 'lanthanide', 'f', 6, null, 9, 4, '[Xe] 5d¹ 6s²', [2, 8, 18, 18, 9, 2], 1.10, 195, 538, '+3', 'Solid', 1193, 3737, '1839', 'Carl Gustaf Mosander', 'High-refractive camera lenses, hybrid car NiMH batteries, fluid catalytic cracking', 'The namesake prototype of the lanthanide series, valued for high-clarity optical glass.'],
  [58, 'Ce', 'Cerium', '140.12', 'lanthanide', 'f', 6, null, 9, 5, '[Xe] 4f¹ 5d¹ 6s²', [2, 8, 18, 19, 9, 2], 1.12, 185, 534, '+3, +4', 'Solid', 1068, 3716, '1803', 'Martin Heinrich Klaproth & Jöns Jacob Berzelius', 'Ferrocerium lighter flints, precision optical glass polishing, catalytic converters', 'The most abundant rare-earth element; sparks readily when struck and polishes glass to optical flatness.'],
  [59, 'Pr', 'Praseodymium', '140.91', 'lanthanide', 'f', 6, null, 9, 6, '[Xe] 4f³ 6s²', [2, 8, 18, 21, 8, 2], 1.13, 247, 527, '+3', 'Solid', 1208, 3403, '1885', 'Carl Auer von Welsbach', 'Aircraft engine magnesium alloys, glassblower protective didymium goggles, wind-turbine magnets', 'A silvery lanthanide that produces bright yellow-green glass filtering harsh sodium flare.'],
  [60, 'Nd', 'Neodymium', '144.24', 'lanthanide', 'f', 6, null, 9, 7, '[Xe] 4f⁴ 6s²', [2, 8, 18, 22, 8, 2], 1.14, 206, 533, '+3', 'Solid', 1297, 3347, '1885', 'Carl Auer von Welsbach', 'Nd₂Fe₁₄B permanent magnets (EV motors, headphones, wind turbines), Nd:YAG lasers', 'Forms the strongest commercially available permanent magnets on Earth.'],
  [61, 'Pm', 'Promethium', '(145)', 'lanthanide', 'f', 6, null, 9, 8, '[Xe] 4f⁵ 6s²', [2, 8, 18, 23, 8, 2], 1.13, 205, 540, '+3', 'Solid', 1315, 3273, '1945', 'Jacob A. Marinsky, Lawrence E. Glendenin & Charles D. Coryell', 'Miniature nuclear betavoltaic batteries, luminous watch dial research, thickness gauges', 'The only radioactive lanthanide with no stable isotopes, produced in trace amounts in nuclear reactors.'],
  [62, 'Sm', 'Samarium', '150.36', 'lanthanide', 'f', 6, null, 9, 9, '[Xe] 4f⁶ 6s²', [2, 8, 18, 24, 8, 2], 1.17, 238, 545, '+2, +3', 'Solid', 1345, 2173, '1879', 'Paul-Émile Lecoq de Boisbaudran', 'High-temperature SmCo₅ permanent magnets, nuclear reactor neutron absorbers, cancer therapy', 'Forms cobalt magnets that retain their magnetic field even at temperatures exceeding 700 °C.'],
  [63, 'Eu', 'Europium', '151.96', 'lanthanide', 'f', 6, null, 9, 10, '[Xe] 4f⁷ 6s²', [2, 8, 18, 25, 8, 2], 1.20, 231, 547, '+2, +3', 'Solid', 1099, 1802, '1901', 'Eugène-Anatole Demarçay', 'Anti-counterfeiting euro banknote UV phosphors, red & blue LED phosphors, quantum optics', 'The most reactive lanthanide, prized for crisp red and blue fluorescence under ultraviolet light.'],
  [64, 'Gd', 'Gadolinium', '157.25', 'lanthanide', 'f', 6, null, 9, 11, '[Xe] 4f⁷ 5d¹ 6s²', [2, 8, 18, 25, 9, 2], 1.20, 233, 593, '+3', 'Solid', 1585, 3273, '1880', 'Jean Charles Galissard de Marignac', 'Intravenous MRI contrast agents, nuclear reactor shielding, magnetic refrigeration', 'Possesses seven unpaired f-electrons, giving it extraordinary paramagnetic properties for MRI imaging.'],
  [65, 'Tb', 'Terbium', '158.93', 'lanthanide', 'f', 6, null, 9, 12, '[Xe] 4f⁹ 6s²', [2, 8, 18, 27, 8, 2], 1.20, 225, 566, '+3', 'Solid', 1629, 3396, '1843', 'Carl Gustaf Mosander', 'Green solid-state phosphors, Terfenol-D magnetostrictive sonar actuators, EV magnets', 'A silvery lanthanide whose compounds glow bright emerald green and expand cleanly in magnetic fields.'],
  [66, 'Dy', 'Dysprosium', '162.50', 'lanthanide', 'f', 6, null, 9, 13, '[Xe] 4f¹⁰ 6s²', [2, 8, 18, 28, 8, 2], 1.22, 228, 573, '+3', 'Solid', 1680, 2840, '1886', 'Paul-Émile Lecoq de Boisbaudran', 'EV traction motor magnet heat stabilizers, nuclear control rods, magnetostrictive alloys', 'Essential additive preventing neodymium magnets from demagnetizing inside hot electric vehicle motors.'],
  [67, 'Ho', 'Holmium', '164.93', 'lanthanide', 'f', 6, null, 9, 14, '[Xe] 4f¹¹ 6s²', [2, 8, 18, 29, 8, 2], 1.23, 226, 581, '+3', 'Solid', 1734, 2873, '1878', 'Marc Delafontaine & Jacques-Louis Soret', 'Magnetic flux concentrators, medical Ho:YAG surgical lasers, yellow glass tinting', 'Possesses the highest magnetic moment of any naturally occurring element.'],
  [68, 'Er', 'Erbium', '167.26', 'lanthanide', 'f', 6, null, 9, 15, '[Xe] 4f¹² 6s²', [2, 8, 18, 30, 8, 2], 1.24, 226, 589, '+3', 'Solid', 1802, 3141, '1843', 'Carl Gustaf Mosander', 'Undersea fiber-optic optical amplifiers (EDFAs), dermatology lasers, pink optical glass', 'Powers the global internet by directly amplifying light signals inside erbium-doped optical fibers.'],
  [69, 'Tm', 'Thulium', '168.93', 'lanthanide', 'f', 6, null, 9, 16, '[Xe] 4f¹³ 6s²', [2, 8, 18, 31, 8, 2], 1.25, 222, 597, '+3', 'Solid', 1818, 2223, '1879', 'Per Teodor Cleve', 'Portable medical X-ray sources, surgical infrared fiber lasers, blue UV-security inks', 'The second rarest non-radioactive lanthanide, prized for compact eye-safe infrared lasers.'],
  [70, 'Yb', 'Ytterbium', '173.05', 'lanthanide', 'f', 6, null, 9, 17, '[Xe] 4f¹⁴ 6s²', [2, 8, 18, 32, 8, 2], 1.10, 222, 603, '+2, +3', 'Solid', 1097, 1469, '1878', 'Jean Charles Galissard de Marignac', 'Ultra-precise optical lattice atomic clocks, industrial fiber lasers, stress gauges', 'A bright ductile rare earth enabling atomic clocks accurate to within one second over the age of the universe.'],
  [71, 'Lu', 'Lutetium', '174.97', 'lanthanide', 'd', 6, null, 9, 18, '[Xe] 4f¹⁴ 5d¹ 6s²', [2, 8, 18, 32, 9, 2], 1.27, 217, 524, '+3', 'Solid', 1925, 3675, '1907', 'Georges Urbain & Carl Auer von Welsbach', 'PET medical scanner scintillator crystals, petroleum cracking catalysts, targeted cancer therapy', 'The hardest, densest, and highest-melting element of the lanthanide series.'],
  [72, 'Hf', 'Hafnium', '178.49', 'transition-metal', 'd', 6, 4, 6, 4, '[Xe] 4f¹⁴ 5d² 6s²', [2, 8, 18, 32, 10, 2], 1.30, 208, 659, '+4', 'Solid', 2506, 4876, '1923', 'Dirk Coster & George de Hevesy', 'High-k transistor gate dielectrics (HfO₂) in modern CPUs, submarine nuclear control rods, plasma cutters', 'Chemically almost identical to zirconium, yet a fierce neutron absorber critical to modern microchips.'],
  [73, 'Ta', 'Tantalum', '180.95', 'transition-metal', 'd', 6, 5, 6, 5, '[Xe] 4f¹⁴ 5d³ 6s²', [2, 8, 18, 32, 11, 2], 1.50, 200, 761, '+5', 'Solid', 3290, 5731, '1802', 'Anders Gustaf Ekeberg', 'Miniature smartphone capacitors, corrosion-proof chemical vessels, surgical bone implants', 'An ultra-refractory blue-gray metal completely impervious to almost all acids below 150 °C.'],
  [74, 'W', 'Tungsten', '183.84', 'transition-metal', 'd', 6, 6, 6, 6, '[Xe] 4f¹⁴ 5d⁴ 6s²', [2, 8, 18, 32, 12, 2], 2.36, 193, 770, '+4, +6', 'Solid', 3695, 6203, '1783', 'Juan José & Fausto Elhuyar', 'Tungsten carbide drill bits, X-ray targets, fusion reactor armor, high-temp filaments', 'Possesses the highest melting point of all pure metals (3695 K) and exceptional density.'],
  [75, 'Re', 'Rhenium', '186.21', 'transition-metal', 'd', 6, 7, 6, 7, '[Xe] 4f¹⁴ 5d⁵ 6s²', [2, 8, 18, 32, 13, 2], 1.90, 188, 760, '+4, +7', 'Solid', 3459, 5869, '1925', 'Walter Noddack, Ida Tacke & Otto Berg', 'Single-crystal jet engine turbine blades, platinum-rhenium petroleum reforming catalysts, thermocouples', 'One of the rarest elements in Earth’s crust; allows jet turbine blades to survive blazing exhaust gas.'],
  [76, 'Os', 'Osmium', '190.23', 'transition-metal', 'd', 6, 8, 6, 8, '[Xe] 4f¹⁴ 5d⁶ 6s²', [2, 8, 18, 32, 14, 2], 2.20, 185, 840, '+4, +8', 'Solid', 3306, 5285, '1803', 'Smithson Tennant', 'Ultra-hard fountain pen nib tips, instrument pivots, biological electron microscopy staining', 'The densest naturally occurring element on Earth (22.59 g/cm³), with a striking blue-silver luster.'],
  [77, 'Ir', 'Iridium', '192.22', 'transition-metal', 'd', 6, 9, 6, 9, '[Xe] 4f¹⁴ 5d⁷ 6s²', [2, 8, 18, 32, 15, 2], 2.20, 180, 880, '+3, +4', 'Solid', 2719, 4403, '1803', 'Smithson Tennant', 'Long-life spark plugs, OLED emitter complexes, green hydrogen electrolyzers, crucibles', 'The most corrosion-resistant metal known; its global clay layer marks the dinosaur-ending asteroid impact.'],
  [78, 'Pt', 'Platinum', '195.08', 'transition-metal', 'd', 6, 10, 6, 10, '[Xe] 4f¹⁴ 5d⁹ 6s¹', [2, 8, 18, 32, 17, 1], 2.28, 177, 870, '+2, +4', 'Solid', 2041.4, 4098, '1735', 'Antonio de Ulloa', 'Hydrogen fuel cells, catalytic converters, cisplatin chemotherapy, laboratory electrodes', 'A dense, malleable noble metal indispensable for clean energy fuel cells and industrial catalysis.'],
  [79, 'Au', 'Gold', '196.97', 'transition-metal', 'd', 6, 11, 6, 11, '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', [2, 8, 18, 32, 18, 1], 2.54, 174, 890, '+1, +3', 'Solid', 1337.33, 3243, 'Ancient', 'Known since antiquity', 'Corrosion-free microchip bonding wire, spacecraft infrared reflectors, jewelry, bullion', 'An extraordinarily malleable noble metal whose relativistic 6s electrons give it its warm yellow luster.'],
  [80, 'Hg', 'Mercury', '200.59', 'transition-metal', 'd', 6, 12, 6, 12, '[Xe] 4f¹⁴ 5d¹⁰ 6s²', [2, 8, 18, 32, 18, 2], 2.00, 171, 1007, '+1, +2', 'Liquid', 234.32, 629.88, 'Ancient', 'Known since antiquity', 'Historic barometers & thermometers, fluorescent lamps, precision tilt switches, dental amalgams', 'The only metallic element that is liquid at standard room temperature, historically called quicksilver.'],
  [81, 'Tl', 'Thallium', '204.38', 'post-transition', 'p', 6, 13, 6, 13, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹', [2, 8, 18, 32, 18, 3], 1.62, 156, 589, '+1, +3', 'Solid', 577, 1746, '1861', 'William Crookes', 'Infrared optical crystals, cardiac stress-test imaging (Tl-201), high-temp superconductors', 'A soft gray metal discovered by its bright green spectral emission line; toxic due to mimicking potassium.'],
  [82, 'Pb', 'Lead', '207.2', 'post-transition', 'p', 6, 14, 6, 14, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²', [2, 8, 18, 32, 18, 4], 2.33, 154, 716, '+2, +4', 'Solid', 600.61, 2022, 'Ancient', 'Known since antiquity', 'Automotive lead-acid starter batteries, X-ray radiation shielding, acoustic dampening', 'A dense, soft, easily cast metal representing the heaviest stable endpoint of major radioactive decay chains.'],
  [83, 'Bi', 'Bismuth', '208.98', 'post-transition', 'p', 6, 15, 6, 15, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³', [2, 8, 18, 32, 18, 5], 2.02, 143, 703, '+3, +5', 'Solid', 544.7, 1837, '1753', 'Claude François Geoffroy', 'Stomach soothing medicine (bismuth subsalicylate), fire sprinkler fusible plugs, iridescent crystals', 'A remarkably non-toxic heavy metal that grows stepped rainbow hopper crystals and repels magnets.'],
  [84, 'Po', 'Polonium', '(209)', 'post-transition', 'p', 6, 16, 6, 16, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴', [2, 8, 18, 32, 18, 6], 2.00, 135, 812, '+2, +4', 'Solid', 527, 1235, '1898', 'Marie & Pierre Curie', 'Industrial anti-static dust brushes, early lunar rover radioisotope heaters', 'An intensely radioactive alpha-emitting element discovered by Marie and Pierre Curie in pitchblende ore.'],
  [85, 'At', 'Astatine', '(210)', 'halogen', 'p', 6, 17, 6, 17, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵', [2, 8, 18, 32, 18, 7], 2.20, 127, 899, '-1, +1', 'Solid', 575, 610, '1940', 'Dale R. Corson, Kenneth Ross MacKenzie & Emilio Segrè', 'Experimental targeted alpha-particle cancer radiotherapy (At-211)', 'The rarest naturally occurring element in Earth’s crust, with less than 30 grams existing at any moment.'],
  [86, 'Rn', 'Radon', '(222)', 'noble-gas', 'p', 6, 18, 6, 18, '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶', [2, 8, 18, 32, 18, 8], 2.20, 120, 1037, '0', 'Gas', 202, 211.5, '1900', 'Friedrich Ernst Dorn', 'Geological earthquake & groundwater tracing, historic radiotherapy seeds', 'A dense, colorless, radioactive noble gas naturally seeping from uranium-bearing soil and granite.'],
  [87, 'Fr', 'Francium', '(223)', 'alkali-metal', 's', 7, 1, 7, 1, '[Rn] 7s¹', [2, 8, 18, 32, 18, 8, 1], 0.70, 348, 380, '+1', 'Solid', 300, 950, '1939', 'Marguerite Perey', 'Fundamental atomic parity-violation physics experiments', 'An extraordinarily unstable alkali metal with a longest half-life of only 22 minutes.'],
  [88, 'Ra', 'Radium', '(226)', 'alkaline-earth', 's', 7, 2, 7, 2, '[Rn] 7s²', [2, 8, 18, 32, 18, 8, 2], 0.90, 283, 509, '+2', 'Solid', 973, 2010, '1898', 'Marie & Pierre Curie', 'Targeted bone-metastasis radiotherapy (Ra-223), historic luminous instrument dials', 'A luminescent alkaline earth metal isolated by Marie Curie that glows faint blue in the dark.'],
  [89, 'Ac', 'Actinium', '(227)', 'actinide', 'f', 7, null, 10, 4, '[Rn] 6d¹ 7s²', [2, 8, 18, 32, 18, 9, 2], 1.10, 195, 499, '+3', 'Solid', 1323, 3471, '1899', 'André-Louis Debierne', 'Targeted alpha cancer therapy (Ac-225), neutron sources', 'A silvery radioactive metal that glows pale blue in air due to intense Cherenkov-like ionization.'],
  [90, 'Th', 'Thorium', '232.04', 'actinide', 'f', 7, null, 10, 5, '[Rn] 6d² 7s²', [2, 8, 18, 32, 18, 10, 2], 1.30, 180, 587, '+4', 'Solid', 2115, 5061, '1829', 'Jöns Jacob Berzelius', 'Next-generation molten-salt nuclear reactors, TIG welding electrodes, gas lantern mantles', 'A weakly radioactive primordial actinide three times more abundant in Earth’s crust than uranium.'],
  [91, 'Pa', 'Protactinium', '231.04', 'actinide', 'f', 7, null, 10, 6, '[Rn] 5f² 6d¹ 7s²', [2, 8, 18, 32, 20, 9, 2], 1.50, 180, 568, '+4, +5', 'Solid', 1841, 4300, '1913', 'Kasimir Fajans & Oswald Helmuth Göhring', 'Radiometric ocean sediment dating and nuclear physics research', 'A dense, scarce, highly radiotoxic actinide sitting between thorium and uranium in decay chains.'],
  [92, 'U', 'Uranium', '238.03', 'actinide', 'f', 7, null, 10, 7, '[Rn] 5f³ 6d¹ 7s²', [2, 8, 18, 32, 21, 9, 2], 1.38, 175, 598, '+4, +6', 'Solid', 1405.3, 4404, '1789', 'Martin Heinrich Klaproth', 'Nuclear fission power generation, naval propulsion, uranium-lead geological dating', 'A dense silvery actinide whose fissile U-235 isotope supplies carbon-free baseload nuclear power.'],
  [93, 'Np', 'Neptunium', '(237)', 'actinide', 'f', 7, null, 10, 8, '[Rn] 5f⁴ 6d¹ 7s²', [2, 8, 18, 32, 22, 9, 2], 1.36, 175, 605, '+3, +4, +5, +6', 'Solid', 917, 4273, '1940', 'Edwin McMillan & Philip H. Abelson', 'Precursor for producing deep-space Pu-238 batteries, high-energy neutron detectors', 'The first synthetic transuranium element, named after planet Neptune beyond Uranus.'],
  [94, 'Pu', 'Plutonium', '(244)', 'actinide', 'f', 7, null, 10, 9, '[Rn] 5f⁶ 7s²', [2, 8, 18, 32, 24, 8, 2], 1.28, 175, 585, '+3, +4, +5, +6', 'Solid', 912.5, 3505, '1940', 'Glenn T. Seaborg et al.', 'RTG power sources for Voyager, Curiosity & Perseverance Mars rovers, MOX nuclear fuel', 'A complex actinide with six crystalline allotropes; Pu-238 decay heat powers deep-space explorers.'],
  [95, 'Am', 'Americium', '(243)', 'actinide', 'f', 7, null, 10, 10, '[Rn] 5f⁷ 7s²', [2, 8, 18, 32, 25, 8, 2], 1.30, 175, 578, '+3', 'Solid', 1449, 2880, '1944', 'Glenn T. Seaborg et al.', 'Household ionization smoke detectors (Am-241), industrial density gauges', 'A synthetic silvery actinide found in tiny, safe quantities inside household ionization smoke alarms.'],
  [96, 'Cm', 'Curium', '(247)', 'actinide', 'f', 7, null, 10, 11, '[Rn] 5f⁷ 6d¹ 7s²', [2, 8, 18, 32, 25, 9, 2], 1.30, 176, 581, '+3', 'Solid', 1613, 3383, '1944', 'Glenn T. Seaborg, Ralph A. James & Albert Ghiorso', 'Alpha-particle X-ray spectrometers on Mars rovers analyzing Martian rock chemistry', 'Named after Marie and Pierre Curie; emits energetic alpha particles used to probe rocks on Mars.'],
  [97, 'Bk', 'Berkelium', '(247)', 'actinide', 'f', 7, null, 10, 12, '[Rn] 5f⁹ 7s²', [2, 8, 18, 32, 27, 8, 2], 1.30, 176, 601, '+3, +4', 'Solid', 1259, 2900, '1949', 'Stanley G. Thompson, Albert Ghiorso & Glenn T. Seaborg', 'Target material for synthesizing superheavy elements like Tennessine (117)', 'A rare transuranic metal produced in milligram quantities in high-flux research reactors.'],
  [98, 'Cf', 'Californium', '(251)', 'actinide', 'f', 7, null, 10, 13, '[Rn] 5f¹⁰ 7s²', [2, 8, 18, 32, 28, 8, 2], 1.30, 176, 608, '+3', 'Solid', 1173, 1743, '1950', 'Stanley G. Thompson, Kenneth Street Jr., Albert Ghiorso & Glenn T. Seaborg', 'Nuclear reactor startup neutron sources, coal & cement online analyzers, neutron radiography', 'A potent spontaneous neutron emitter capable of initiating nuclear reactors and inspecting aircraft wings.'],
  [99, 'Es', 'Einsteinium', '(252)', 'actinide', 'f', 7, null, 10, 14, '[Rn] 5f¹¹ 7s²', [2, 8, 18, 32, 29, 8, 2], 1.30, 176, 619, '+3', 'Solid', 1133, 1269, '1952', 'Albert Ghiorso et al.', 'Heavy-element synthesis research and actinide coordination chemistry', 'Discovered in thermonuclear test debris and named in honor of Albert Einstein.'],
  [100, 'Fm', 'Fermium', '(257)', 'actinide', 'f', 7, null, 10, 15, '[Rn] 5f¹² 7s²', [2, 8, 18, 32, 30, 8, 2], 1.30, 176, 627, '+3', 'Solid', 1800, null, '1952', 'Albert Ghiorso et al.', 'Fundamental nuclear structure and heavy-actinide spectroscopy', 'The heaviest element that can be formed by neutron bombardment of lighter elements.'],
  [101, 'Md', 'Mendelevium', '(258)', 'actinide', 'f', 7, null, 10, 16, '[Rn] 5f¹³ 7s²', [2, 8, 18, 32, 31, 8, 2], 1.30, 176, 635, '+2, +3', 'Solid', 1100, null, '1955', 'Albert Ghiorso, Bernard Harvey, Gregory Choppin, Stanley Thompson & Glenn Seaborg', 'Basic nuclear physics and single-atom chemistry experiments', 'Named after periodic table creator Dmitri Mendeleev; produced atom-by-atom in particle accelerators.'],
  [102, 'No', 'Nobelium', '(259)', 'actinide', 'f', 7, null, 10, 17, '[Rn] 5f¹⁴ 7s²', [2, 8, 18, 32, 32, 8, 2], 1.30, 176, 642, '+2, +3', 'Solid', 1100, null, '1966', 'JINR Dubna', 'Scientific research into relativistic electron behavior in heavy atoms', 'Named for Alfred Nobel; exhibits an unusually stable +2 oxidation state in solution.'],
  [103, 'Lr', 'Lawrencium', '(266)', 'actinide', 'd', 7, null, 10, 18, '[Rn] 5f¹⁴ 7s² 7p¹', [2, 8, 18, 32, 32, 8, 3], 1.30, 171, 470, '+3', 'Solid', 1900, null, '1961', 'Albert Ghiorso et al.', 'Relativistic quantum chemistry and heavy-ion nuclear physics', 'The final member of the actinide series, named after cyclotron inventor Ernest Lawrence.'],
  [104, 'Rf', 'Rutherfordium', '(267)', 'transition-metal', 'd', 7, 4, 7, 4, '[Rn] 5f¹⁴ 6d² 7s²', [2, 8, 18, 32, 32, 10, 2], null, 157, 580, '+4', 'Solid', 2400, 5800, '1964', 'JINR Dubna & LBNL Berkeley', 'Superheavy transition-metal chemistry experiments', 'The first transactinide (superheavy) element, named in honor of nuclear pioneer Ernest Rutherford.'],
  [105, 'Db', 'Dubnium', '(268)', 'transition-metal', 'd', 7, 5, 7, 5, '[Rn] 5f¹⁴ 6d³ 7s²', [2, 8, 18, 32, 32, 11, 2], null, 149, 665, '+5', 'Solid', null, null, '1968', 'JINR Dubna & LBNL Berkeley', 'Fundamental nuclear stability and group-5 chemical homology research', 'Named after the Russian nuclear research town of Dubna; behaves broadly like tantalum and niobium.'],
  [106, 'Sg', 'Seaborgium', '(269)', 'transition-metal', 'd', 7, 6, 7, 6, '[Rn] 5f¹⁴ 6d⁴ 7s²', [2, 8, 18, 32, 32, 12, 2], null, 143, 757, '+6', 'Solid', null, null, '1974', 'LBNL Berkeley', 'Single-molecule carbonyl chemistry research', 'The first element named after a living person, Glenn T. Seaborg; forms volatile Sg(CO)₆ like tungsten.'],
  [107, 'Bh', 'Bohrium', '(270)', 'transition-metal', 'd', 7, 7, 7, 7, '[Rn] 5f¹⁴ 6d⁵ 7s²', [2, 8, 18, 32, 32, 13, 2], null, 141, 740, '+7', 'Solid', null, null, '1981', 'GSI Darmstadt', 'Gas-phase thermochromatography studies of superheavy oxychlorides', 'Named for quantum physicist Niels Bohr; its oxychloride volatility confirms group-7 periodicity.'],
  [108, 'Hs', 'Hassium', '(277)', 'transition-metal', 'd', 7, 8, 7, 8, '[Rn] 5f¹⁴ 6d⁶ 7s²', [2, 8, 18, 32, 32, 14, 2], null, 134, 730, '+8', 'Solid', null, null, '1984', 'GSI Darmstadt', 'Superheavy oxide synthesis (HsO₄) and nuclear shell-closure studies', 'Named after the German state of Hesse; forms a volatile tetroxide analogous to osmium tetroxide.'],
  [109, 'Mt', 'Meitnerium', '(278)', 'unknown', 'd', 7, 9, 7, 9, '[Rn] 5f¹⁴ 6d⁷ 7s²', [2, 8, 18, 32, 32, 15, 2], null, 129, 800, '+3', 'Unknown', null, null, '1982', 'GSI Darmstadt', 'Heavy-ion nuclear fusion research', 'Honors nuclear fission pioneer Lise Meitner; predicted to be a noble, extremely dense metal.'],
  [110, 'Ds', 'Darmstadtium', '(281)', 'unknown', 'd', 7, 10, 7, 10, '[Rn] 5f¹⁴ 6d⁸ 7s²', [2, 8, 18, 32, 32, 16, 2], null, 128, 960, '+2, +4', 'Unknown', null, null, '1994', 'GSI Darmstadt', 'Superheavy isotope decay spectroscopy', 'Synthesized by fusing nickel-62 with lead-208 at the GSI accelerator in Darmstadt, Germany.'],
  [111, 'Rg', 'Roentgenium', '(282)', 'unknown', 'd', 7, 11, 7, 11, '[Rn] 5f¹⁴ 6d⁹ 7s²', [2, 8, 18, 32, 32, 17, 2], null, 121, 1020, '+3', 'Unknown', null, null, '1994', 'GSI Darmstadt', 'Relativistic gold-homologue nuclear research', 'Named after X-ray discoverer Wilhelm Röntgen; sits directly beneath gold in group 11.'],
  [112, 'Cn', 'Copernicium', '(285)', 'transition-metal', 'd', 7, 12, 7, 12, '[Rn] 5f¹⁴ 6d¹⁰ 7s²', [2, 8, 18, 32, 32, 18, 2], null, 122, 1155, '+2', 'Unknown', null, 340, '1996', 'GSI Darmstadt', 'Relativistic volatility experiments on single superheavy atoms', 'Named for Nicolaus Copernicus; strong relativistic effects make it unusually volatile like mercury or a noble gas.'],
  [113, 'Nh', 'Nihonium', '(286)', 'unknown', 'p', 7, 13, 7, 13, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹', [2, 8, 18, 32, 32, 18, 3], null, 136, 704, '+1', 'Unknown', 700, 1400, '2004', 'RIKEN Japan', 'Superheavy p-block nuclear synthesis research', 'The first element discovered in Asia, named after Nihon (Japan) by researchers at RIKEN.'],
  [114, 'Fl', 'Flerovium', '(289)', 'unknown', 'p', 7, 14, 7, 14, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²', [2, 8, 18, 32, 32, 18, 4], null, 143, 824, '+2', 'Unknown', 200, 380, '1999', 'JINR Dubna & LLNL', 'Probing the theoretical Island of Stability in nuclear physics', 'Named after physicist Georgy Flyorov; relativistic shell closure makes it strikingly volatile.'],
  [115, 'Mc', 'Moscovium', '(290)', 'unknown', 'p', 7, 15, 7, 15, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³', [2, 8, 18, 32, 32, 18, 5], null, 162, 538, '+1, +3', 'Unknown', 670, 1400, '2003', 'JINR Dubna & LLNL', 'Decay-chain synthesis of Nihonium and superheavy nuclear research', 'Named after the Moscow region; its alpha decay provided independent verification of Nihonium.'],
  [116, 'Lv', 'Livermorium', '(293)', 'unknown', 'p', 7, 16, 7, 16, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴', [2, 8, 18, 32, 32, 18, 6], null, 175, 664, '+2', 'Unknown', 709, 1085, '2000', 'JINR Dubna & LLNL', 'Heavy-ion nuclear fusion and Island of Stability research', 'Honors Lawrence Livermore National Laboratory; survives for only milliseconds before alpha decay.'],
  [117, 'Ts', 'Tennessine', '(294)', 'unknown', 'p', 7, 17, 7, 17, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵', [2, 8, 18, 32, 32, 18, 7], null, 165, 743, '-1, +1', 'Unknown', 723, 883, '2010', 'JINR Dubna, ORNL & Vanderbilt', 'Superheavy halogen-group relativistic physics research', 'Named for the state of Tennessee; predicted to behave more like a volatile metalloid than a classic halogen.'],
  [118, 'Og', 'Oganesson', '(294)', 'unknown', 'p', 7, 18, 7, 18, '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶', [2, 8, 18, 32, 32, 18, 8], null, 157, 860, '0, +2', 'Unknown', 325, 450, '2002', 'JINR Dubna & LLNL', 'Theoretical extreme-relativistic atomic physics', 'The heaviest confirmed element on the periodic table, named for Yuri Oganessian; predicted to be a reactive semiconductor solid at room temperature.'],
];

export const ELEMENTS: ElementData[] = RAW_ELEMENTS.map((t) => ({
  number: t[0],
  symbol: t[1],
  name: t[2],
  mass: t[3],
  category: t[4],
  block: t[5],
  period: t[6],
  group: t[7],
  row: t[8],
  col: t[9],
  electronConfig: t[10],
  shells: t[11],
  electronegativity: t[12],
  atomicRadius: t[13],
  ionizationEnergy: t[14],
  oxidationStates: t[15],
  standardState: t[16],
  melt: t[17],
  boil: t[18],
  discoveryYear: t[19],
  discoverer: t[20],
  uses: t[21],
  summary: t[22],
}));

export const ELEMENTS_BY_SYMBOL: Record<string, ElementData> = Object.fromEntries(
  ELEMENTS.map((el) => [el.symbol, el])
);

export const ELEMENTS_BY_NUMBER: Record<number, ElementData> = Object.fromEntries(
  ELEMENTS.map((el) => [el.number, el])
);
