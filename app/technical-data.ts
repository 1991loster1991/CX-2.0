export type GlassOption = "none" | "single" | "dvh";

export type ProfileCut = {
  code: string;
  description: string;
  quantity: number;
  lengthMm: number;
  angle: string;
  kilogramsPerMeter: number;
};

type CutFormula = {
  dimension: "width" | "height";
  divisor: number;
  adjustment: number;
};

type CutRule = {
  code: string;
  description: string;
  quantity: number;
  formula: CutFormula;
  angle: string;
};

export const modenaSources = {
  cuts: {
    title: "Sistema Módena, Catálogo Técnico",
    version: "Impreso en julio de 2003",
    url: "https://alkealuminio.com.ar/wp-content/uploads/2021/04/Modena.pdf",
  },
  profiles: {
    title: "Catálogo Técnico Módena V0421",
    version: "04/2021",
    url: "https://www.linealaluminio.com.ar/Catalogo/Catalogo_Tecnico_Modena_V0421.pdf",
  },
  officialLibrary: "https://soluciones-arquitectura.aluar.com.ar/area-profesionales-catalogos-tecnicos",
};

export const modenaProfiles = [
  { code: "6200", description: "Umbral y dintel de marco", kilogramsPerMeter: 1.169 },
  { code: "6201", description: "Jamba de marco", kilogramsPerMeter: 0.632 },
  { code: "6203", description: "Parante lateral de hoja, vidrio simple", kilogramsPerMeter: 0.618 },
  { code: "6204", description: "Zócalo y cabezal de hoja, vidrio simple", kilogramsPerMeter: 0.653 },
  { code: "6205", description: "Premarco", kilogramsPerMeter: 0.410 },
  { code: "6206", description: "Tapa de premarco", kilogramsPerMeter: 0.186 },
  { code: "6240", description: "Umbral y dintel de marco de 3 guías", kilogramsPerMeter: 1.841 },
  { code: "6241", description: "Jamba de marco de 3 guías", kilogramsPerMeter: 0.972 },
  { code: "6248", description: "Parante lateral de hoja, DVH", kilogramsPerMeter: 0.594 },
  { code: "6249", description: "Zócalo y cabezal de hoja, DVH", kilogramsPerMeter: 0.626 },
  { code: "6255", description: "Bastidor de mosquitero", kilogramsPerMeter: 0.424 },
  { code: "6256", description: "Travesaño de mosquitero", kilogramsPerMeter: 0.543 },
];

export const modenaAccessoryReferences = [
  { code: "S9", description: "Grapa de amure", mosquitoOnly: false },
  { code: "T88", description: "Taco regulador marco-premarco", mosquitoOnly: false },
  { code: "B57", description: "Burlete tapa premarco", mosquitoOnly: false },
  { code: "B69", description: "Burlete marco-premarco", mosquitoOnly: false },
  { code: "B60", description: "Burlete U para vidrio", mosquitoOnly: false },
  { code: "T130", description: "Boca de desagüe de caja de agua", mosquitoOnly: false },
  { code: "T131", description: "Tapa de desagote", mosquitoOnly: false },
  { code: "R43", description: "Patín para mosquitero", mosquitoOnly: true },
];

export const modenaGlassOptions: Record<GlassOption, { label: string; rebateMm: number | null }> = {
  none: { label: "Sin vidrio", rebateMm: null },
  single: { label: "Vidrio simple", rebateMm: 11 },
  dvh: { label: "DVH", rebateMm: 25 },
};

const baseCutRules: CutRule[] = [
  { code: "6205", description: "Jambas de premarco", quantity: 2, formula: { dimension: "height", divisor: 1, adjustment: 36 }, angle: "45°-45°" },
  { code: "6205", description: "Umbral y dintel de premarco", quantity: 2, formula: { dimension: "width", divisor: 1, adjustment: 36 }, angle: "45°-45°" },
  { code: "6206", description: "Jambas tapa-premarco", quantity: 2, formula: { dimension: "height", divisor: 1, adjustment: 53 }, angle: "45°-45°" },
  { code: "6206", description: "Umbral y dintel tapa-premarco", quantity: 2, formula: { dimension: "width", divisor: 1, adjustment: 53 }, angle: "45°-45°" },
  { code: "6201", description: "Jambas de marco", quantity: 2, formula: { dimension: "height", divisor: 1, adjustment: 0 }, angle: "90°-90°" },
  { code: "6200", description: "Umbral y dintel de marco", quantity: 2, formula: { dimension: "width", divisor: 1, adjustment: -42 }, angle: "90°-90°" },
];

const sashCutRules: Record<Exclude<GlassOption, "none">, CutRule[]> = {
  single: [
    { code: "6203", description: "Parantes laterales de hoja", quantity: 2, formula: { dimension: "height", divisor: 1, adjustment: -79 }, angle: "90°-90°" },
    { code: "6204", description: "Zócalos y cabezales de hoja", quantity: 4, formula: { dimension: "width", divisor: 2, adjustment: -24 }, angle: "90°-90°" },
  ],
  dvh: [
    { code: "6248", description: "Parantes laterales de hoja DVH", quantity: 2, formula: { dimension: "height", divisor: 1, adjustment: -79 }, angle: "90°-90°" },
    { code: "6249", description: "Zócalos y cabezales de hoja DVH", quantity: 4, formula: { dimension: "width", divisor: 2, adjustment: -24 }, angle: "90°-90°" },
  ],
};

const mosquitoCutRules: CutRule[] = [
  { code: "6255", description: "Jambas de bastidor mosquitero", quantity: 2, formula: { dimension: "height", divisor: 1, adjustment: -88 }, angle: "45°-45°" },
  { code: "6255", description: "Zócalo y cabezal de mosquitero", quantity: 2, formula: { dimension: "width", divisor: 2, adjustment: -7 }, angle: "45°-45°" },
];

const threeTrackCutRules: CutRule[] = [
  { code: "6241", description: "Jambas de marco de 3 guías", quantity: 2, formula: { dimension: "height", divisor: 1, adjustment: 0 }, angle: "90°-90°" },
  { code: "6240", description: "Umbral y dintel de marco de 3 guías", quantity: 2, formula: { dimension: "width", divisor: 1, adjustment: -42 }, angle: "90°-90°" },
];

function evaluateFormula(formula: CutFormula, widthMm: number, heightMm: number) {
  const dimension = formula.dimension === "width" ? widthMm : heightMm;
  return Math.round(dimension / formula.divisor + formula.adjustment);
}

export function calculateModenaSlidingTwoLeafCuts(input: {
  widthMm: number;
  heightMm: number;
  glass: GlassOption;
  includeMosquito: boolean;
}) {
  const rules = [
    ...baseCutRules,
    ...(input.glass === "none" ? sashCutRules.single : sashCutRules[input.glass]),
    ...(input.includeMosquito ? [...threeTrackCutRules, ...mosquitoCutRules] : []),
  ];

  return rules.map((rule) => {
    const profile = modenaProfiles.find((item) => item.code === rule.code);
    const lengthMm = evaluateFormula(rule.formula, input.widthMm, input.heightMm);
    return {
      code: rule.code,
      description: rule.description,
      quantity: rule.quantity,
      lengthMm,
      angle: rule.angle,
      kilogramsPerMeter: profile?.kilogramsPerMeter ?? null,
      totalLengthMeters: lengthMm * rule.quantity / 1000,
      totalWeightKg: profile ? lengthMm * rule.quantity / 1000 * profile.kilogramsPerMeter : null,
    };
  });
}