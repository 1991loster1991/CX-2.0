"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ClipboardList,
  Layers3,
  Pencil,
  Plus,
  Ruler,
  Save,
  Sparkles,
  Trash2,
  ExternalLink,
  FileText,
  Upload,
} from "lucide-react";
import { calculateModenaSlidingTwoLeafCuts, modenaAccessoryReferences, modenaSources, type GlassOption } from "./technical-data";

type SavedQuote = {
  id: string;
  client: string;
  opening: string;
  dimensions: string;
  total: number;
  createdAt: string;
};

type OpeningKind = "sliding" | "fixed" | "hinged" | "projecting" | "awning" | "screen" | "screen-fixed" | "screen-hinged" | "screen-roller" | "subframe" | "counterframe" | "accessory" | "fixed-sliding" | "folding";
type TypologyGroup = "Ventanas" | "Puertas" | "Complementos";
type StandardOpeningSize = { id: string; label: string; width: number; height: number };

type Typology = {
  id: string;
  name: string;
  kind: OpeningKind;
  panels: number;
  seriesId: string;
  group: TypologyGroup;
};

type AluminumSeries = {
  id: string;
  name: string;
  reference: string;
  features?: string[];
};

type SupplierPrice = { id: string; supplier: string; profileCode: string; description: string; unit: "kg" | "m"; price: number };
type SupplierAttachment = { id: string; supplier: string; fileName: string; mimeType: string; dataUrl: string; addedAt: string };
type CatalogPart = { series: string; category: string; code: string; name: string; aliases: string };
type ProfileReference = { series: string; code: string; description: string; kilogramsPerMeter?: number };
type LibraryManual = { title: string; detail: string; url: string };
type WorkspaceView = "quotes" | "catalog" | "library" | "suppliers";

const defaultManuals: LibraryManual[] = [
  { title: "Sistema Módena · Catálogo técnico", detail: "Aluar · cortes, perfiles y secciones", url: modenaSources.cuts.url },
  { title: "Catálogo técnico Módena V0421", detail: "Aluar · edición abril 2021", url: modenaSources.profiles.url },
  { title: "Línea Herrero · Catálogo de perfiles", detail: "TEGNAL · perfiles de carpintería, códigos y secciones", url: "https://tegnal.com.ar/wp-content/uploads/2025/07/CATALOGO-PERFILES-CARPINTERIA-HERRERO-TEGNAL-1.pdf" },
  { title: "Biblioteca oficial Aluar", detail: "Catálogos técnicos de líneas", url: modenaSources.officialLibrary },
];

function makeCatalogParts(series: string, groups: Record<string, Array<[string, string, string]>>): CatalogPart[] {
  return Object.entries(groups).flatMap(([category, items]) => items.map(([code, name, aliases]) => ({ series, category, code, name, aliases })));
}

const accessoryParts: CatalogPart[] = [
  ...makeCatalogParts("Línea Herrero", {
    "Cierres": [["H14", "Cierre central simple", "cierre central uña"], ["H21", "Cierre lateral", "traba lateral"]],
    "Rodamientos": [["R01", "Rodamiento simple", "ruedita común"], ["C01", "Carro plástico estándar", "carrito"]],
    "Burletes y felpas": [["F01", "Felpa estándar", "felpa"], ["B01", "Burlete simple EPDM", "burlete simple"]],
    "Tapones": [["PJ01", "Tapón PJ", "tapón de junta"], ["TG01", "Tapón de guía", "tapón de riel"], ["TD01", "Tapón de drenaje", "tapón de desagüe"]],
    "Vidrio": [["X26", "Grampa vidrio simple", "grampa simple"], ["G01", "Goma vidrio simple", "goma simple"], ["J01", "Junquillo simple", "junquillo"]],
  }),
  ...makeCatalogParts("Línea Módena", {
    "Cierres": [["H39", "Cierre embutido", "embutido"], ["H40", "Cierre embutido doble", "embutido doble"], ["CR01", "Cremona estándar", "cremona"]],
    "Rodamientos": [["R02", "Rodamiento reforzado", "ruedita reforzada"], ["C02", "Carro regulable metálico", "carrito regulable"]],
    "Burletes y felpas": [["B02", "Burlete doble contacto", "burlete doble"], ["F02", "Felpa premium", "felpa gruesa"], ["A01", "Burlete antirruido", "antirruido"]],
    "Tapones": [["PJ01", "Tapón PJ", "tapón de junta"], ["TG01", "Tapón de guía", "tapón de riel"], ["TD01", "Tapón de drenaje", "tapón de desagüe"]],
    "Vidrio": [["X26P", "Grampa doble vidrio", "grampa dvh grampa doble"], ["G02", "Goma DVH", "goma dvh"], ["J02", "Junquillo DVH", "junquillo dvh"]],
  }),
  ...makeCatalogParts("Línea A30 New", {
    "Cierres": [["CR02", "Cremona europea", "cremona a30"], ["MP01", "Cierre multipunto", "multipunto"], ["OB01", "Herraje oscilobatiente", "oscilobatiente"]],
    "Rodamientos": [["R02", "Rodamiento reforzado", "ruedita reforzada"], ["C02", "Carro regulable alta prestación", "carrito a30"]],
    "Burletes y felpas": [["B02", "Burlete doble contacto", "burlete doble"], ["A01", "Burlete antirruido", "antirruido"], ["F03", "Felpa triple", "felpa triple"]],
    "Tapones": [["PJ01", "Tapón PJ", "tapón de junta"], ["TG01", "Tapón de guía", "tapón de riel"], ["TD01", "Tapón de drenaje", "tapón de desagüe"], ["TB01", "Tapa de bisagra", "tapa de bisagra"]],
    "Vidrio": [["X26P", "Grampa doble vidrio", "grampa dvh"], ["G02", "Goma DVH", "goma dvh"], ["J02", "Junquillo DVH", "junquillo dvh"]],
  }),
  ...makeCatalogParts("Línea A40 / A40 RPT", {
    "Cierres": [["CR02", "Cremona europea premium", "cremona a40"], ["MP01", "Cierre multipunto europeo", "multipunto a40"], ["OB01", "Herraje oscilobatiente europeo", "oscilobatiente a40"]],
    "Rodamientos": [["H56", "Rodamiento reforzado pesado", "ruedita h56"], ["C02", "Carro alta carga regulable", "carrito pesado"]],
    "Burletes y felpas": [["B03", "Burlete triple contacto", "burlete triple"], ["A01", "Burlete antirruido premium", "antirruido"], ["F03", "Felpa triple", "felpa triple"]],
    "Tapones": [["PJ01", "Tapón PJ", "tapón de junta"], ["TG01", "Tapón de guía", "tapón de riel"], ["TD01", "Tapón de drenaje", "tapón de desagüe"], ["TM01", "Tapón de terminación estética", "tapón final"]],
    "Vidrio": [["X26P", "Grampa doble vidrio", "grampa dvh"], ["G02", "Goma DVH gruesa", "goma dvh gruesa"], ["J02", "Junquillo DVH grueso", "junquillo pesado"]],
  }),
];

function makeProfileReferences(series: string, profiles: Array<[string, string, number?]>): ProfileReference[] {
  return profiles.map(([code, description, kilogramsPerMeter]) => ({ series, code, description, kilogramsPerMeter }));
}

const profileReferences: ProfileReference[] = [
  ...makeProfileReferences("Ekonal / Herrero", [
    ["690", "Marco simple corrediza", 0.489], ["691", "Marco corrediza de 3 guías", 1.38], ["901", "Marco ventana corrediza", 0.756], ["907", "Marco 75 mm paño fijo", 0.553],
    ["6565", "Marco 32 mm banderola / ventiluz", 0.556], ["6566", "Acople marcos de 32 mm", 0.184], ["6569", "Acople marcos de 75 mm", 0.416],
    ["902", "Zócalo y cabezal hoja corrediza", 0.451], ["903", "Parante lateral hoja ventana corrediza", 0.478], ["904", "Parante central hoja ventana corrediza", 0.456],
    ["6313", "Hoja puerta de rebatir 25 mm", 0.641], ["5822", "Hoja puerta mosquitero", 0.424], ["905", "Perfil mosquitero", 0.327], ["5599", "Travesaño hoja puerta mosquitero", 0.607],
    ["718", "Acople 135° marcos de 75 mm", 1.32], ["185", "Acople cuadrado marcos de 75 mm", 1.35], ["5746", "Bota agua", 0.127], ["5820", "Encuentro central PR hoja 25 mm / postigón de rebatir", 0.284], ["920", "Guía de cortina común", 0.456],
  ]),
  ...makeProfileReferences("Módena", [
    ["6200", "Umbral y dintel de marco corredizo", 1.169], ["6201", "Jamba de marco corredizo", 0.632], ["6203", "Parante lateral de hoja para vidrio simple", 0.618], ["6204", "Zócalo y cabezal de hoja para vidrio simple", 0.653],
    ["6205", "Premarco", 0.41], ["6206", "Tapa premarco", 0.186], ["6207", "Parante central de hoja para vidrio simple", 0.613], ["6240", "Umbral y dintel de marco de 3 guías", 1.841], ["6241", "Jamba de marco de 3 guías", 0.972],
    ["6243", "Guía de cortina común", 0.548], ["6248", "Parante lateral de hoja DVH", 0.594], ["6249", "Zócalo y cabezal de hoja DVH", 0.626], ["6250", "Parante central de hoja DVH", 0.583], ["6255", "Perfil mosquitero", 0.424], ["6256", "Travesaño mosquitero", 0.543],
    ["6225", "Contravidrio recto 22 mm", 0.257], ["6226", "Contravidrio recto 15 mm", 0.211], ["6232", "Contravidrio curvo 22 mm", 0.181], ["6233", "Contravidrio curvo 8 mm", 0.135],
    ["6902", "Acople de 45 mm a marco de 80 mm", 0.47], ["6903", "Acople de marcos de 80 mm", 0.462],
  ]),
  ...makeProfileReferences("Módena 2", [
    ["8245", "Adaptador DVH corrediza 90°", 0.374], ["7713", "Umbral y dintel de marco corredizo", 1.31], ["7714", "Jamba de marco corredizo", 0.724], ["7715", "Jamba de marco corredizo", 0.678], ["7731", "Marco corredizo corte 45°", 1.21],
  ]),
  ...makeProfileReferences("Módena RPT", [["RPT-042", "Acople de 45 mm", 1.189], ["RPT-043", "Acople reforzado 105 mm", 1.955]]),
  ...makeProfileReferences("A30 New", [
    ["6034", "Parante lateral corrediza vidrio simple", 1.399], ["6035", "Parante central corrediza vidrio simple", 1.531], ["6036", "Jamba de marco corredizo", 0.891], ["6037", "Umbral y dintel de marco corredizo", 1.744],
    ["6045", "Contravidrio recto vidrio simple", 0.351], ["6046", "Contravidrio recto DVH", 0.259], ["6047", "Contravidrio curvo vidrio simple", 0.254], ["6048", "Contravidrio curvo DVH", 0.197],
    ["6051", "Marco ventana de abrir", 0.986], ["6052", "Hoja ventana de abrir", 1.139], ["6054", "Hoja recta ventana de abrir", 1.148], ["6055", "Marco paño fijo / ventana de abrir", 1.037], ["6059", "Marco recto paño fijo / ventana de abrir", 1.053],
    ["6061", "Zócalo y cabezal ventana corrediza vidrio simple", 0.926], ["6066", "Premarco", 0.545], ["6068", "Acople 60 mm a marco de 3 guías", 0.753], ["6069", "Acople 90° marcos 60 mm", 0.937], ["6070", "Acople 135° marcos 60 mm", 0.743],
    ["6071", "Parante lateral corrediza DVH", 1.334], ["6072", "Parante central corrediza DVH", 1.466], ["6073", "Zócalo y cabezal corrediza DVH", 0.861], ["6079", "Premarco 108 mm", 0.994], ["7754", "Umbral marco puerta A30", 3.672],
  ]),
  ...makeProfileReferences("A40", [
    ["8215", "Umbral y dintel de marco de 2 guías", 1.766], ["8220", "Jamba de marco corredizo de 2 guías", 1.253], ["8248", "Parante lateral hoja corte 90° vidrio simple", 1.087], ["8249", "Parante central hoja corte 90° vidrio simple", 1.352],
    ["8251", "Hoja corte 45° vidrio simple", 1.357], ["8253", "Zócalo y cabezal hoja corte 90° vidrio simple", 1.02], ["8263", "Umbral y dintel de marco de 3 guías", 3.02], ["8264", "Jamba de marco corredizo de 3 guías", 2.265], ["8265", "Premarco 70 mm", 0.535],
    ["7933", "Acople simple marcos 114 mm", 0.699], ["8346", "Acople simple marcos 114 mm / 60 mm", 0.708], ["8348", "Acople 135° marcos 114 mm / 60 mm", 1.858], ["8349", "Acople 90° marcos de 114 mm", 2.525], ["8636", "Jamba de marco de 4 guías", 2.948], ["8637", "Umbral y dintel de marco de 4 guías", 4.001],
  ]),
  ...makeProfileReferences("A40 Compact", [["8708", "Acople recto marcos de 90 mm", 0.524], ["8709", "Acople esquina 90° marcos de 90 mm", 1.821], ["8710", "Acople esquina 135° marcos de 90 mm", 1.334], ["8711", "Acople recto reforzado marcos de 90 mm / 135 mm", 1.928]]),
  ...makeProfileReferences("A40 RPT", [["RPT-029", "Acople 90° para marcos de 60 mm", 1.913], ["RPT-048", "Acople 90° marcos de 60 mm a 114 mm", 2.439], ["RPT-049", "Acople reforzado (ext. 8578 + int. 8427)", 2.963]]),
];

const profileCatalogUrls: Record<string, string> = {
  "Ekonal / Herrero": "https://www.exaaluminio.com.ar/exa/catalogos/Catalogo_tecnico_Herrero.pdf",
  "Módena": "https://catalogo.aluoest.com.ar/lineas/modena",
  "Módena 2": "https://catalogo.aluoest.com.ar/lineas/modena-2",
  "Módena RPT": "https://catalogo.aluoest.com.ar/lineas/modena-rpt",
  "A30 New": "https://catalogo.aluoest.com.ar/lineas/a30-new",
  "A40": "https://catalogo.aluoest.com.ar/lineas/a40",
  "A40 Compact": "https://catalogo.aluoest.com.ar/lineas/a40-compact",
  "A40 RPT": "https://catalogo.aluoest.com.ar/lineas/a40-rpt",
};

const profileImageSeriesSlugs: Record<string, string> = {
  "Ekonal / Herrero": "ekonal-herrero",
  "Módena": "modena",
  "Módena 2": "modena-2",
  "Módena RPT": "modena-rpt",
  "A30 New": "a30-new",
  "A40": "a40",
  "A40 Compact": "a40-compact",
  "A40 RPT": "a40-rpt",
};

function profileFigureUrl(profile: ProfileReference) {
  const lineSlug = profileImageSeriesSlugs[profile.series];
  if (!lineSlug) return "";
  return `https://catalogo.aluoest.com.ar/img/perfil-aluar-${profile.code.toLocaleLowerCase("es-AR")}-${lineSlug}-aluoest.jpg`;
}

const emptyQuotes: SavedQuote[] = [];
const emptySupplierPrices: SupplierPrice[] = [];
const emptySupplierAttachments: SupplierAttachment[] = [];
function makeTypology(seriesId: string, group: TypologyGroup, id: string, name: string, kind: OpeningKind, panels = 1): Typology {
  return { id, name, kind, panels, seriesId, group };
}

const defaultTypologies: Typology[] = [
  makeTypology("modena", "Ventanas", "modena-ventana-corrediza", "Ventana corrediza", "sliding", 2),
  makeTypology("modena", "Ventanas", "modena-ventana-corrediza-45", "Ventana corrediza corte 45°", "sliding", 2),
  makeTypology("modena", "Ventanas", "modena-ventana-corrediza-90", "Ventana corrediza corte 90°", "sliding", 2),
  makeTypology("modena", "Ventanas", "modena-ventana-abrir", "Ventana de abrir (practicable)", "hinged"),
  makeTypology("modena", "Ventanas", "modena-ventana-oscilobatiente", "Ventana oscilobatiente", "hinged"),
  makeTypology("modena", "Ventanas", "modena-ventana-banderola", "Ventana banderola", "awning"),
  makeTypology("modena", "Ventanas", "modena-ventana-proyectante", "Ventana proyectante", "projecting"),
  makeTypology("modena", "Ventanas", "modena-ventana-brazo-empuje", "Ventana brazo de empuje", "projecting"),
  makeTypology("modena", "Ventanas", "modena-ventana-guillotina", "Ventana guillotina", "sliding", 2),
  makeTypology("modena", "Ventanas", "modena-ventiluz", "Ventiluz", "awning"),
  makeTypology("modena", "Ventanas", "modena-raja-abrir", "Raja de abrir", "hinged"),
  makeTypology("modena", "Ventanas", "modena-pano-fijo", "Paño fijo", "fixed"),
  makeTypology("modena", "Puertas", "modena-puerta-corrediza", "Puerta corrediza", "sliding", 2),
  makeTypology("modena", "Puertas", "modena-puerta-corrediza-45", "Puerta corrediza corte 45°", "sliding", 2),
  makeTypology("modena", "Puertas", "modena-puerta-corrediza-90", "Puerta corrediza corte 90°", "sliding", 2),
  makeTypology("modena", "Puertas", "modena-puerta-abrir-1", "Puerta de abrir (1 hoja)", "hinged"),
  makeTypology("modena", "Puertas", "modena-puerta-abrir-2", "Puerta de abrir (2 hojas)", "hinged", 2),
  makeTypology("modena", "Complementos", "modena-mosquitero", "Mosquiteros", "screen", 2),
  makeTypology("modena", "Complementos", "modena-premarco", "Premarcos", "subframe"),
  makeTypology("modena", "Complementos", "modena-contramarco", "Contramarcos", "counterframe"),
  makeTypology("modena", "Complementos", "modena-tapajuntas", "Tapajuntas", "accessory"),
  makeTypology("modena", "Complementos", "modena-cierre-multipunto", "Cierres multipunto", "accessory"),
  makeTypology("modena", "Complementos", "modena-burletes", "Burletes y sellos de hermeticidad", "accessory"),
  makeTypology("herrero", "Ventanas", "herrero-ventana-corrediza", "Ventana corrediza", "sliding", 2),
  makeTypology("herrero", "Ventanas", "herrero-ventana-abrir", "Ventana de abrir (batiente)", "hinged"),
  makeTypology("herrero", "Ventanas", "herrero-ventana-banderola", "Ventana banderola", "awning"),
  makeTypology("herrero", "Ventanas", "herrero-ventana-brazo-empuje", "Ventana brazo de empuje", "projecting"),
  makeTypology("herrero", "Ventanas", "herrero-ventiluz-bano", "Ventiluz de baño", "awning"),
  makeTypology("herrero", "Ventanas", "herrero-ventana-guillotina", "Ventana guillotina", "sliding", 2),
  makeTypology("herrero", "Ventanas", "herrero-ventana-patagonica", "Ventana patagónica", "sliding", 2),
  makeTypology("herrero", "Ventanas", "herrero-ventana-desplazante", "Ventana desplazante", "sliding", 2),
  makeTypology("herrero", "Ventanas", "herrero-raja-abrir", "Raja de abrir", "hinged"),
  makeTypology("herrero", "Ventanas", "herrero-pano-fijo", "Paño fijo", "fixed"),
  makeTypology("herrero", "Puertas", "herrero-puerta-corrediza", "Puerta corrediza", "sliding", 2),
  makeTypology("herrero", "Puertas", "herrero-puerta-abrir-1", "Puerta de abrir (1 hoja)", "hinged"),
  makeTypology("herrero", "Puertas", "herrero-puerta-abrir-2", "Puerta de abrir (2 hojas)", "hinged", 2),
  makeTypology("herrero", "Puertas", "herrero-puerta-pesada", "Puerta pesada / encolizada", "hinged"),
  makeTypology("herrero", "Puertas", "herrero-puerta-vaiven", "Puerta vaivén", "hinged", 2),
  makeTypology("herrero", "Complementos", "herrero-postigon-corredizo", "Postigón corredizo", "sliding", 2),
  makeTypology("herrero", "Complementos", "herrero-postigon-abrir", "Postigón de abrir", "hinged"),
  makeTypology("herrero", "Complementos", "herrero-mosquitero", "Mosquiteros", "screen", 2),
  makeTypology("herrero", "Complementos", "herrero-premarco", "Premarcos", "subframe"),
  makeTypology("herrero", "Complementos", "herrero-tapajuntas", "Tapajuntas", "accessory"),
  makeTypology("herrero", "Complementos", "herrero-guia-cortina", "Guías para cortinas", "accessory"),
  makeTypology("a40", "Ventanas", "a40-ventana-corrediza-2", "Ventana corrediza · 2 guías", "sliding", 2),
  makeTypology("a40", "Ventanas", "a40-ventana-corrediza-3", "Ventana corrediza · 3 guías", "sliding", 3),
  makeTypology("a40", "Ventanas", "a40-ventana-corrediza-4", "Ventana corrediza · 4 guías", "sliding", 4),
  makeTypology("a40", "Ventanas", "a40-ventana-corrediza-fijo", "Ventana corrediza + paño fijo", "fixed-sliding", 3),
  makeTypology("a40", "Ventanas", "a40-ventana-desplazable", "Ventana desplazable", "sliding", 2),
  makeTypology("a40", "Ventanas", "a40-ventana-abrir-1", "Ventana de abrir · 1 hoja", "hinged"),
  makeTypology("a40", "Ventanas", "a40-ventana-abrir-2", "Ventana de abrir · 2 hojas", "hinged", 2),
  makeTypology("a40", "Ventanas", "a40-ventana-oscilobatiente", "Ventana oscilobatiente", "hinged"),
  makeTypology("a40", "Ventanas", "a40-ventana-proyectante", "Ventana proyectante", "projecting"),
  makeTypology("a40", "Ventanas", "a40-pano-fijo", "Paño fijo", "fixed"),
  makeTypology("a40", "Ventanas", "a40-fijo-movil", "Fijo móvil · paño fijo + hoja corrediza", "fixed-sliding", 2),
  makeTypology("a40", "Puertas", "a40-puerta-corrediza-2", "Puerta corrediza · 2 guías", "sliding", 2),
  makeTypology("a40", "Puertas", "a40-puerta-corrediza-3", "Puerta corrediza · 3 guías", "sliding", 3),
  makeTypology("a40", "Puertas", "a40-puerta-corrediza-4", "Puerta corrediza · 4 guías", "sliding", 4),
  makeTypology("a40", "Puertas", "a40-puerta-corrediza-fijo", "Puerta corrediza + paño fijo", "fixed-sliding", 3),
  makeTypology("a40", "Puertas", "a40-puerta-rebatir-1", "Puerta de rebatir · 1 hoja", "hinged"),
  makeTypology("a40", "Puertas", "a40-puerta-rebatir-2", "Puerta de rebatir · 2 hojas", "hinged", 2),
  makeTypology("a40", "Puertas", "a40-puerta-plegadiza", "Puerta plegadiza", "folding", 2),
  makeTypology("a40", "Puertas", "a40-puerta-vaiven-1", "Puerta vaivén · 1 hoja", "hinged"),
  makeTypology("a40", "Puertas", "a40-puerta-vaiven-2", "Puerta vaivén · 2 hojas", "hinged", 2),
  makeTypology("a30-new", "Ventanas", "a30-ventana-corrediza", "Ventana corrediza", "sliding", 2),
  makeTypology("a30-new", "Ventanas", "a30-ventana-corrediza-patagonica", "Ventana corrediza patagónica", "sliding", 2),
  makeTypology("a30-new", "Ventanas", "a30-ventana-desplazable", "Ventana desplazable", "sliding", 2),
  makeTypology("a30-new", "Ventanas", "a30-ventana-abrir-1", "Ventana de abrir · 1 hoja", "hinged"),
  makeTypology("a30-new", "Ventanas", "a30-ventana-abrir-2", "Ventana de abrir · 2 hojas", "hinged", 2),
  makeTypology("a30-new", "Ventanas", "a30-ventana-oscilobatiente", "Ventana oscilobatiente", "hinged"),
  makeTypology("a30-new", "Ventanas", "a30-ventana-banderola", "Ventana banderola", "awning"),
  makeTypology("a30-new", "Ventanas", "a30-ventana-brazo-empuje", "Ventana con brazo de empuje", "projecting"),
  makeTypology("a30-new", "Ventanas", "a30-pano-fijo", "Paño fijo", "fixed"),
  makeTypology("a30-new", "Puertas", "a30-puerta-corrediza", "Puerta corrediza", "sliding", 2),
  makeTypology("a30-new", "Puertas", "a30-puerta-corrediza-paralela", "Puerta corrediza paralela", "sliding", 2),
  makeTypology("a30-new", "Puertas", "a30-puerta-abrir-1", "Puerta de abrir · 1 hoja", "hinged"),
  makeTypology("a30-new", "Puertas", "a30-puerta-abrir-2", "Puerta de abrir · 2 hojas", "hinged", 2),
  makeTypology("a30-new", "Puertas", "a30-puerta-vaiven", "Puerta vaivén", "hinged", 2),
  makeTypology("a30-new", "Puertas", "a30-puerta-plegadiza", "Puerta plegadiza", "folding", 2),
  makeTypology("a30-new", "Complementos", "a30-mosquiteros", "Mosquiteros", "screen", 2),
  makeTypology("a30-new", "Complementos", "a30-premarcos", "Premarcos", "subframe"),
  makeTypology("a30-new", "Complementos", "a30-contramarcos", "Contramarcos", "counterframe"),
  makeTypology("a30-new", "Complementos", "a30-tapajuntas", "Tapajuntas", "accessory"),
  makeTypology("a30-new", "Complementos", "a30-cierres-multipunto", "Cierres multipunto", "accessory"),
  makeTypology("a30-new", "Complementos", "a30-burletes", "Burletes de doble contacto", "accessory"),
];
const legacyTypologyIds = new Set(["sliding-2", "sliding-3", "fixed", "hinged-1", "hinged-2", "projecting", "awning", "screen", "screen-fixed", "screen-hinged", "screen-roller", "subframe"]);
const typologyGroups: TypologyGroup[] = ["Ventanas", "Puertas", "Complementos"];
const defaultSeries: AluminumSeries[] = [
  { id: "modena", name: "Módena", reference: "" },
  { id: "a30-new", name: "A30 New", reference: "", features: ["Mosquiteros", "Premarcos", "Contramarcos", "Tapajuntas", "Cierres multipunto", "Burletes de doble contacto"] },
  { id: "a40", name: "A40", reference: "", features: ["RPT opcional", "Admite DVH de gran espesor", "Burletes de triple contacto", "Accesorios premium y cierres multipunto", "Guía de mosquitero incorporada", "Diseño minimalista de bordes rectos"] },
  { id: "herrero", name: "Herrero", reference: "" },
];
const openingKindLabels: Record<OpeningKind, string> = {
  sliding: "Corrediza",
  fixed: "Paño fijo",
  hinged: "Batiente",
  projecting: "Proyectante",
  awning: "Banderola",
  screen: "Mosquitero",
  "screen-fixed": "Mosquitero fijo",
  "screen-hinged": "Mosquitero de abrir",
  "screen-roller": "Mosquitero enrollable",
  subframe: "Premarco",
  counterframe: "Contramarco",
  accessory: "Complemento",
  "fixed-sliding": "Corrediza + paño fijo",
  folding: "Plegadiza",
};
const localDataEvent = "cx-taller-data-updated";
const syncStatusEvent = "cx-taller-neon-status";

function normalizeSearchText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-AR");
}

function standardSizesForTypology(typology?: Typology): StandardOpeningSize[] {
  if (!typology) return [];
  const name = normalizeSearchText(typology.name);
  const makeSizes = (pairs: Array<[number, number]>) => pairs.map(([widthCm, heightCm]) => ({
    id: `${typology.id}-${widthCm}x${heightCm}`,
    label: `${widthCm} × ${heightCm} cm`,
    width: widthCm * 10,
    height: heightCm * 10,
  }));
  if (typology.group === "Puertas") {
    if (name.includes("rebatir") || name.includes("2 hojas")) return makeSizes([[200, 205], [250, 205], [300, 205]]);
    return makeSizes([[80, 205], [90, 205]]);
  }
  if (typology.group !== "Ventanas") return [];
  if (name.includes("patagonica")) return makeSizes([[220, 110]]);
  if (name.includes("corrediza")) return makeSizes([[80, 40], [80, 100], [80, 120], [100, 120], [120, 100], [200, 100]]);
  if (name.includes("abrir") || name.includes("rebatible") || name.includes("oscilobatiente") || name.includes("brazo de empuje")) return makeSizes([[120, 60], [150, 60]]);
  if (name.includes("banderola") || name.includes("ventiluz")) return makeSizes([[60, 40]]);
  if (name.includes("raja")) return makeSizes([[60, 100], [60, 150]]);
  if (name.includes("fijo")) return makeSizes([[120, 120], [150, 150], [150, 110]]);
  if (name.includes("proyectante")) return makeSizes([[120, 60], [150, 60]]);
  return [];
}

function sortTypologies(items: Typology[]) {
  return [...items].sort((a, b) => a.name.localeCompare(b.name, "es-AR", { sensitivity: "base" }));
}

function reportSyncStatus(status: string) {
  window.dispatchEvent(new CustomEvent(syncStatusEvent, { detail: status }));
}

function createArrayStore<T extends { id: string }>(key: string, fallback: T[], remoteBucket: string, migrationKey?: string) {
  let cachedRaw: string | null | undefined;
  let cachedValue = fallback;

  function getSnapshot() {
    if (typeof window === "undefined") return fallback;

    const raw = window.localStorage.getItem(key);
    if (raw === cachedRaw) return cachedValue;

    cachedRaw = raw;
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : fallback;
      cachedValue = Array.isArray(parsed) ? parsed as T[] : fallback;
    } catch {
      cachedValue = fallback;
    }

    if (migrationKey && window.localStorage.getItem(migrationKey) !== "complete") {
      const existingIds = new Set(cachedValue.map((item) => item.id));
      const additions = fallback.filter((item) => !existingIds.has(item.id));
      if (additions.length > 0) {
        cachedValue = [...cachedValue, ...additions];
        cachedRaw = JSON.stringify(cachedValue);
        window.localStorage.setItem(key, cachedRaw);
      }
      window.localStorage.setItem(migrationKey, "complete");
    }

    return cachedValue;
  }

  function save(items: T[]) {
    window.localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event(localDataEvent));
    reportSyncStatus("Guardando en Neon…");
    void fetch("/api/data", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bucket: remoteBucket, items }),
    }).then((response) => {
      if (!response.ok) throw new Error("No se pudo guardar en Neon");
      reportSyncStatus("Guardado en Neon");
    }).catch(() => reportSyncStatus("Error al sincronizar"));
  }

  return { getSnapshot, save };
}

const quoteStore = createArrayStore("cx-taller-quotes-v1", emptyQuotes, "quotes");
const typologyStore = createArrayStore("cx-taller-typologies-v1", defaultTypologies, "typologies", "cx-taller-typologies-migration-v4");
const seriesStore = createArrayStore("cx-taller-series-v1", defaultSeries, "series");
const supplierStore = createArrayStore("cx-taller-supplier-prices-v1", emptySupplierPrices, "supplierPrices");
const supplierAttachmentStore = createArrayStore("cx-taller-supplier-attachments-v1", emptySupplierAttachments, "supplierAttachments");

function subscribeToLocalData(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(localDataEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(localDataEvent, callback);
  };
}

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function Home() {
  const [activeView, setActiveView] = useState<WorkspaceView>("quotes");
  const [client, setClient] = useState("");
  const [opening, setOpening] = useState("modena-ventana-corrediza-90");
  const [series, setSeries] = useState(defaultSeries[0].id);
  const [typologySearch, setTypologySearch] = useState("");
  const [standardSizeId, setStandardSizeId] = useState("custom");
  const [width, setWidth] = useState(1800);
  const [height, setHeight] = useState(1200);
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [glass, setGlass] = useState<GlassOption>("none");
  const [glassWidthDeduction, setGlassWidthDeduction] = useState(80);
  const [glassHeightDeduction, setGlassHeightDeduction] = useState(120);
  const [calculationOpen, setCalculationOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [syncStatus, setSyncStatus] = useState("Conectando con Neon…");
  const quoteFormRef = useRef<HTMLFormElement>(null);
  const savedQuotes = useSyncExternalStore(subscribeToLocalData, quoteStore.getSnapshot, () => emptyQuotes);
  const typologies = useSyncExternalStore(subscribeToLocalData, typologyStore.getSnapshot, () => defaultTypologies);
  const seriesCatalog = useSyncExternalStore(subscribeToLocalData, seriesStore.getSnapshot, () => defaultSeries);
  const supplierPrices = useSyncExternalStore(subscribeToLocalData, supplierStore.getSnapshot, () => emptySupplierPrices);
  const supplierAttachments = useSyncExternalStore(subscribeToLocalData, supplierAttachmentStore.getSnapshot, () => emptySupplierAttachments);

  useEffect(() => {
    let cancelled = false;
    const collections = [
      { bucket: "quotes", storageKey: "cx-taller-quotes-v1", defaults: emptyQuotes },
      { bucket: "typologies", storageKey: "cx-taller-typologies-v1", defaults: defaultTypologies },
      { bucket: "series", storageKey: "cx-taller-series-v1", defaults: defaultSeries },
      { bucket: "supplierPrices", storageKey: "cx-taller-supplier-prices-v1", defaults: emptySupplierPrices },
      { bucket: "supplierAttachments", storageKey: "cx-taller-supplier-attachments-v1", defaults: emptySupplierAttachments },
    ];

    async function hydrateFromNeon() {
      const response = await fetch("/api/data", { cache: "no-store" });
      if (!response.ok) throw new Error("Neon no disponible");
      const payload = await response.json() as { state?: Record<string, unknown> };
      const state = payload.state ?? {};
      const migrate: Promise<Response>[] = [];

      for (const collection of collections) {
        const remoteItems = state[collection.bucket];
        let items: unknown = Array.isArray(remoteItems) ? remoteItems : undefined;
        if (!Array.isArray(items)) {
          const localRaw = window.localStorage.getItem(collection.storageKey);
          if (localRaw) {
            try { items = JSON.parse(localRaw); } catch { items = undefined; }
          }
          if (!Array.isArray(items)) items = collection.defaults;
        }

        if (collection.bucket === "typologies" && Array.isArray(items)) {
          items = (items as Typology[]).map((item) => {
            if (item.seriesId || legacyTypologyIds.has(item.id)) return item;
            const group: TypologyGroup = ["screen", "screen-fixed", "screen-hinged", "screen-roller", "subframe", "counterframe", "accessory"].includes(item.kind) ? "Complementos" : "Ventanas";
            return { ...item, seriesId: "modena", group };
          });
          const existingIds = new Set((items as Typology[]).map((item) => item.id));
          const additions = defaultTypologies.filter((item) => !existingIds.has(item.id));
          if (additions.length > 0) items = [...(items as Typology[]), ...additions];
        }

        if (collection.bucket === "series" && Array.isArray(items)) {
          const storedSeries = items as AluminumSeries[];
          items = storedSeries.map((item) => {
            const defaultItem = defaultSeries.find((entry) => entry.id === item.id);
            return defaultItem ? { ...defaultItem, ...item, features: item.features ?? defaultItem.features } : item;
          });
          const existingIds = new Set((items as AluminumSeries[]).map((item) => item.id));
          const additions = defaultSeries.filter((item) => !existingIds.has(item.id));
          if (additions.length > 0) items = [...(items as AluminumSeries[]), ...additions];
        }

        window.localStorage.setItem(collection.storageKey, JSON.stringify(items));
        if (!Array.isArray(remoteItems) || JSON.stringify(remoteItems) !== JSON.stringify(items)) {
          migrate.push(fetch("/api/data", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ bucket: collection.bucket, items }),
          }));
        }
      }

      const migrationResponses = await Promise.all(migrate);
      if (migrationResponses.some((item) => !item.ok)) throw new Error("No se pudieron migrar los datos locales");
      if (cancelled) return;
      window.dispatchEvent(new Event(localDataEvent));
      reportSyncStatus("Sincronizado con Neon");
    }

    void hydrateFromNeon().catch(() => {
      if (!cancelled) reportSyncStatus("Neon desconectado");
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const updateStatus = (event: Event) => setSyncStatus((event as CustomEvent<string>).detail);
    window.addEventListener(syncStatusEvent, updateStatus);
    return () => window.removeEventListener(syncStatusEvent, updateStatus);
  }, []);
  const activeSeries = seriesCatalog.find((item) => item.id === series) ?? seriesCatalog[0];
  const activeSeriesId = activeSeries?.id ?? series;
  const visibleTypologies = sortTypologies(typologies.filter((item) => item.seriesId === activeSeriesId || (!item.seriesId && !legacyTypologyIds.has(item.id))));
  const normalizedTypologySearch = normalizeSearchText(typologySearch.trim());
  const filteredTypologies = visibleTypologies.filter((item) => normalizeSearchText(item.name).includes(normalizedTypologySearch));
  const activeTypology = filteredTypologies.find((item) => item.id === opening) ?? filteredTypologies[0];
  const standardOpeningSizes = standardSizesForTypology(activeTypology);
  const normalizedSeriesName = activeSeries?.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase() ?? "";

  const total = unitPrice * quantity;
  const safeWidth = Math.max(width, 1);
  const safeHeight = Math.max(height, 1);
  const scale = Math.min(440 / safeWidth, 240 / safeHeight);
  const drawingWidth = safeWidth * scale;
  const drawingHeight = safeHeight * scale;
  const drawingX = (620 - drawingWidth) / 2;
  const drawingY = 200 - drawingHeight / 2;
  const panelCount = Math.max(activeTypology?.panels ?? 1, 1);
  const drawingPanelCount = activeTypology?.kind === "screen" ? 2 : panelCount;
  const movingPanelCount = activeTypology?.kind === "fixed-sliding" ? Math.max(1, panelCount - 1) : drawingPanelCount;
  const glassAllowance = normalizedSeriesName.includes("modena")
    ? 20
    : normalizedSeriesName.includes("herrero") ? 15 : null;
  const glassMeasures = glass === "none" ? null : {
    interiorWidth: Math.max(0, Math.round(safeWidth / panelCount - glassWidthDeduction)),
    interiorHeight: Math.max(0, Math.round(safeHeight - glassHeightDeduction)),
    width: Math.max(0, Math.round(safeWidth / panelCount - glassWidthDeduction + (glassAllowance ?? 0))),
    height: Math.max(0, Math.round(safeHeight - glassHeightDeduction + (glassAllowance ?? 0))),
  };
  const modenaCuts = normalizedSeriesName.includes("modena") && activeTypology?.id === "modena-ventana-corrediza-90"
    ? calculateModenaSlidingTwoLeafCuts({ widthMm: safeWidth, heightMm: safeHeight, glass, includeMosquito: false })
    : [];
  const supplierNames = Array.from(new Set(supplierPrices.map((item) => item.supplier)));
  const activeSupplier = supplierNames.includes(selectedSupplier) ? selectedSupplier : supplierNames[0] ?? "";
  function getSupplierPrice(profileCode: string) {
    return supplierPrices.find((item) => item.profileCode === profileCode && item.supplier === activeSupplier);
  }
  function getCutCost(cut: (typeof modenaCuts)[number]) {
    const price = getSupplierPrice(cut.code);
    if (!price) return null;
    const amount = price.unit === "kg" ? (cut.totalWeightKg ?? 0) : cut.totalLengthMeters;
    return amount * price.price;
  }
  const calculatedProfileCost = modenaCuts.reduce((sum, cut) => {
    return sum + (getCutCost(cut) ?? 0);
  }, 0);
  const hasMatchingProfilePrices = modenaCuts.some((cut) => supplierPrices.some((item) => item.profileCode === cut.code && item.supplier === activeSupplier));
  const allProfilesPriced = modenaCuts.length > 0 && modenaCuts.every((cut) => supplierPrices.some((item) => item.profileCode === cut.code && item.supplier === activeSupplier));

  function calculateQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCalculationOpen(true);
    setNotice("");
  }

  function saveQuote() {
    if (!quoteFormRef.current?.reportValidity()) return;
    if (!activeTypology || !activeSeries) return;
    const newQuote: SavedQuote = {
      id: createId(),
      client: client.trim(),
      opening: `${activeTypology.name} · ${activeSeries.name}`,
      dimensions: `${width} × ${height} mm · ${quantity} ud.${glassMeasures ? ` · vidrio ${glassMeasures.width} × ${glassMeasures.height} mm/paño` : " · sin vidrio"}`,
      total: total || (allProfilesPriced ? calculatedProfileCost * quantity : 0),
      createdAt: new Date().toISOString(),
    };
    const nextQuotes = [newQuote, ...savedQuotes].slice(0, 6);
    quoteStore.save(nextQuotes);
    setNotice("Presupuesto guardado en este dispositivo");
  }

  function startNewQuote() {
    setClient("");
    setOpening("modena-ventana-corrediza-90");
    setSeries(defaultSeries[0].id);
    setTypologySearch("");
    setStandardSizeId("custom");
    setWidth(1800);
    setHeight(1200);
    setQuantity(1);
    setUnitPrice(0);
    setGlass("none");
    setCalculationOpen(false);
    setNotice("");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio" aria-label="CX Taller, inicio">
          <span className="brand-mark">CX</span>
          <span className="brand-copy">
            <strong>taller</strong>
            <small>ABERTURAS</small>
          </span>
        </a>

        <div className="workspace-switcher">
          <span className="workspace-avatar">T</span>
          <span className="workspace-copy">
            <strong>Mi taller</strong>
            <small>Espacio local</small>
          </span>
          <ChevronDown size={15} aria-hidden="true" />
        </div>

        <div className="sidebar-label">GESTIÓN</div>
        <nav className="sidebar-nav" aria-label="Navegación principal">
          <button className={`nav-item ${activeView === "quotes" ? "active" : ""}`} type="button" onClick={() => setActiveView("quotes")} aria-label="Presupuestos" title="Presupuestos" aria-current={activeView === "quotes" ? "page" : undefined}>
            <ClipboardList size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>Presupuestos</span>
            <span className="nav-count">{savedQuotes.length}</span>
          </button>
        </nav>

        <div className="sidebar-label catalog-label">CATÁLOGOS</div>
        <nav className="sidebar-nav catalog-nav" aria-label="Catálogos">
          <button className={`nav-item ${activeView === "catalog" ? "active" : ""}`} type="button" onClick={() => setActiveView("catalog")} aria-label="Series y perfiles" title="Series y perfiles" aria-current={activeView === "catalog" ? "page" : undefined}>
            <Layers3 size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>Series y perfiles</span>
            <span className="nav-count">{seriesCatalog.length}</span>
          </button>
        </nav>

        <div className="sidebar-label catalog-label">BIBLIOTECA</div>
        <nav className="sidebar-nav" aria-label="Biblioteca y proveedores">
          <button className={`nav-item ${activeView === "library" ? "active" : ""}`} type="button" onClick={() => setActiveView("library")}><BookOpen size={18} strokeWidth={1.8} /><span>Manuales técnicos</span></button>
          <button className={`nav-item ${activeView === "suppliers" ? "active" : ""}`} type="button" onClick={() => setActiveView("suppliers")}><Building2 size={18} strokeWidth={1.8} /><span>Proveedores</span><span className="nav-count">{new Set(supplierPrices.map((item) => item.supplier)).size}</span></button>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <span className="profile-avatar">CX</span>
            <span className="profile-copy">
              <strong>Espacio de taller</strong>
              <small>Sincronización con Neon</small>
            </span>
          </div>
        </div>
      </aside>

      <div className="main-shell" id="inicio">
        <header className="topbar">
          <div className="breadcrumb"><span>{activeView === "quotes" ? "Gestión" : activeView === "catalog" ? "Catálogos" : activeView === "library" ? "Biblioteca" : "Gestión"}</span><span className="crumb-slash">/</span><strong>{activeView === "quotes" ? "Presupuestos" : activeView === "catalog" ? "Series y perfiles" : activeView === "library" ? "Manuales técnicos" : "Proveedores"}</strong></div>
          <div className="topbar-actions">
            <span className="sync-status"><span className={`sync-dot ${syncStatus.includes("Error") || syncStatus.includes("desconectado") ? "sync-error" : ""}`} /> {syncStatus}</span>
            <span className="topbar-avatar" aria-label="Cuenta local">CX</span>
          </div>
        </header>

        <main className="main-content" id={activeView}>
          {activeView === "quotes" ? (
            <>
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> OPERACIONES <span>/</span> PRESUPUESTOS</div>
              <h1>Nuevo presupuesto</h1>
              <p>Configurá la abertura y prepará una cotización para tu cliente.</p>
            </div>
            <button className="button button-secondary new-button" type="button" onClick={startNewQuote}>
              <Plus size={17} /> Nuevo
            </button>
          </div>

          <div className="workflow-strip" aria-label="Etapas del presupuesto">
            <div className="workflow-step current"><span>01</span><strong>Abertura</strong></div>
            <span className="workflow-rule" />
            <div className="workflow-step"><span>02</span><strong>Precio</strong></div>
            <span className="workflow-rule" />
            <div className="workflow-step"><span>03</span><strong>Revisión</strong></div>
            <span className="workflow-note"><Sparkles size={14} /> Borrador</span>
          </div>

          <div className="work-grid">
            <form ref={quoteFormRef} className="panel editor-panel" onSubmit={calculateQuote}>
              <div className="panel-heading">
                <div className="panel-title-wrap">
                  <span className="panel-icon"><Ruler size={17} /></span>
                  <div>
                    <h2>Datos de la abertura</h2>
                    <p>Las medidas se expresan en milímetros.</p>
                  </div>
                </div>
                <span className="step-badge">PASO 1</span>
              </div>

              <label className="field-label" htmlFor="client">Cliente</label>
              <input
                className="text-input"
                id="client"
                name="client"
                placeholder="Nombre o razón social"
                value={client}
                onChange={(event) => setClient(event.target.value)}
                required
              />

              <div className="field-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="opening">Tipología</label>
                  <input className="text-input typology-filter" id="typology-search" type="search" placeholder="Filtro rápido: escribí para buscar" value={typologySearch} onChange={(event) => {
                    const value = event.target.value;
                    const query = normalizeSearchText(value.trim());
                    const matches = visibleTypologies.filter((item) => normalizeSearchText(item.name).includes(query));
                    setTypologySearch(value);
                    setOpening(matches[0]?.id ?? "");
                    setStandardSizeId("custom");
                    setCalculationOpen(false);
                  }} aria-label="Filtrar tipologías de la serie" />
                  <div className="select-wrap">
                    <select className="text-input select-input" id="opening" value={activeTypology?.id ?? ""} onChange={(event) => { setOpening(event.target.value); setStandardSizeId("custom"); }} disabled={filteredTypologies.length === 0} required>
                      {filteredTypologies.length === 0 ? <option value="">{visibleTypologies.length === 0 ? "No hay tipologías para esta serie" : "No se encontraron coincidencias"}</option> : typologyGroups.map((group) => {
                        const items = filteredTypologies.filter((typology) => typology.group === group);
                        return items.length > 0 ? <optgroup key={group} label={group}>{items.map((typology) => <option key={typology.id} value={typology.id}>{typology.name}</option>)}</optgroup> : null;
                      })}
                    </select>
                    <ChevronDown size={15} aria-hidden="true" />
                  </div>
                  {visibleTypologies.length === 0 && <span className="field-hint">No hay tipologías cargadas para esta serie. Agregalas en Catálogos.</span>}
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="series">Serie</label>
                  <div className="select-wrap">
                    <select className="text-input select-input" id="series" value={activeSeries?.id ?? ""} onChange={(event) => {
                      const nextSeriesId = event.target.value;
                      setSeries(nextSeriesId);
                      setTypologySearch("");
                      setStandardSizeId("custom");
                      setOpening(nextSeriesId === "modena" ? "modena-ventana-corrediza-90" : sortTypologies(typologies.filter((item) => item.seriesId === nextSeriesId))[0]?.id ?? "");
                      setCalculationOpen(false);
                    }} required>
                      {seriesCatalog.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    <ChevronDown size={15} aria-hidden="true" />
                  </div>
                </div>
              </div>

              <section className="standard-size-group" aria-label="Aberturas con medidas estándar">
                <div><strong>Aberturas con medidas estándar</strong><span>Medidas rápidas para {activeTypology?.name ?? "la tipología seleccionada"}</span></div>
                <label className="field-label" htmlFor="standard-opening-size">Medida</label>
                <select className="text-input" id="standard-opening-size" value={standardSizeId} disabled={standardOpeningSizes.length === 0} onChange={(event) => {
                  const sizeId = event.target.value;
                  setStandardSizeId(sizeId);
                  const size = standardOpeningSizes.find((item) => item.id === sizeId);
                  if (size) { setWidth(size.width); setHeight(size.height); }
                }}>
                  <option value="custom">{standardOpeningSizes.length ? "Medida personalizada" : "Sin medidas estándar cargadas"}</option>
                  {standardOpeningSizes.map((size) => <option key={size.id} value={size.id}>{size.label}</option>)}
                </select>
              </section>

              <div className="section-divider" />
              <label className="field-label" htmlFor="glass">Vidrio</label>
              <div className="select-wrap">
                <select className="text-input select-input" id="glass" value={glass} onChange={(event) => setGlass(event.target.value as GlassOption)}>
                  <option value="none">Sin vidrio</option><option value="single">Con vidrio</option>
                </select><ChevronDown size={15} aria-hidden="true" />
              </div>
              {glassMeasures && <div className="glass-calc">
                <strong>Interior de hoja: {glassMeasures.interiorWidth} × {glassMeasures.interiorHeight} mm</strong>
                <strong className="glass-final-size">Medida para vidrio: {glassMeasures.width} × {glassMeasures.height} mm por paño</strong>
                <span>{glassAllowance === null ? "No hay suma configurada para esta serie; ingresá el interior real y definí la medida según su manual." : `Regla ${activeSeries?.name}: al interior de hoja se le suman ${glassAllowance} mm en ancho y ${glassAllowance} mm en alto. Corregí los campos si la medida interior real difiere de la estimación.`}</span>
                <div className="field-grid">
                  <label className="field-group"><span className="field-label">Interior de hoja · ancho (mm)</span><input className="text-input" type="number" min="0" value={glassMeasures.interiorWidth} onChange={(event) => setGlassWidthDeduction(Math.max(0, Math.round(safeWidth / panelCount - (Number(event.target.value) || 0))))} /></label>
                  <label className="field-group"><span className="field-label">Interior de hoja · alto (mm)</span><input className="text-input" type="number" min="0" value={glassMeasures.interiorHeight} onChange={(event) => setGlassHeightDeduction(Math.max(0, Math.round(safeHeight - (Number(event.target.value) || 0))))} /></label>
                </div>
              </div>}

              <div className="section-divider" />
              <div className="dimensions-heading">
                <div>
                  <span className="field-label">Dimensiones exteriores</span>
                  <span className="field-hint">Ancho × alto</span>
                </div>
                <ArrowLeftRight size={16} aria-hidden="true" />
              </div>
              <div className="field-grid dimension-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="width">Ancho</label>
                  <div className="number-input-wrap">
                    <input className="text-input number-input" id="width" type="number" min="1" value={width} onChange={(event) => { setWidth(Number(event.target.value) || 0); setStandardSizeId("custom"); }} required />
                    <span>mm</span>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="height">Alto</label>
                  <div className="number-input-wrap">
                    <input className="text-input number-input" id="height" type="number" min="1" value={height} onChange={(event) => { setHeight(Number(event.target.value) || 0); setStandardSizeId("custom"); }} required />
                    <span>mm</span>
                  </div>
                </div>
              </div>

              <div className="field-grid price-grid">
                <div className="field-group">
                  <label className="field-label" htmlFor="quantity">Cantidad</label>
                  <div className="number-input-wrap">
                    <input className="text-input number-input" id="quantity" type="number" min="1" value={quantity} onChange={(event) => setQuantity(Number(event.target.value) || 0)} required />
                    <span>ud.</span>
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="unit-price">Precio por unidad</label>
                  <div className="number-input-wrap currency-input-wrap">
                    <span>$</span>
                    <input className="text-input number-input" id="unit-price" type="number" min="0" step="1000" value={unitPrice} onChange={(event) => setUnitPrice(Number(event.target.value) || 0)} />
                    <span>ARS</span>
                  </div>
                </div>
              </div>

              {supplierNames.length > 0 && <div className="supplier-choice"><label className="field-label" htmlFor="quote-supplier">Lista de precios para el cálculo</label><select className="text-input" id="quote-supplier" value={activeSupplier} onChange={(event) => setSelectedSupplier(event.target.value)}>{supplierNames.map((name) => <option key={name} value={name}>{name}</option>)}</select></div>}

              <div className="editor-footer">
                <span className="manual-price-note">{allProfilesPriced ? `Perfiles según lista: ${formatCurrency(calculatedProfileCost)} / ud.` : hasMatchingProfilePrices ? `Costo parcial de perfiles: ${formatCurrency(calculatedProfileCost)} / ud.` : "Precio manual · cargá precios de perfiles para calcular el costo"}</span>
                <div className="quote-actions"><button className="button button-primary" type="button" onClick={saveQuote} disabled={!activeTypology}><Save size={16} /> Guardar presupuesto</button><button className="button button-secondary" type="submit" disabled={!activeTypology}><Ruler size={16} /> Calcular</button></div>
              </div>
              {notice && <p className="save-notice" role="status"><Check size={15} /> {notice}</p>}
            </form>

            <div className="preview-column">
              <section className="panel preview-panel">
                <div className="preview-heading">
                  <div>
                    <span className="preview-kicker">VISTA PREVIA</span>
                    <h2>{activeTypology?.name ?? "Abertura"}</h2>
                  </div>
                  <span className="icon-button" title="Vista esquemática" aria-label="Vista esquemática">
                    <Ruler size={17} />
                  </span>
                </div>

                <div className="drawing-stage">
                  <div className="drawing-grid" />
                  <svg className="window-drawing" viewBox="0 0 620 400" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Esquema de ${activeTypology?.name ?? "abertura"}, ${width} por ${height} milímetros${activeTypology?.kind === "screen" ? ", ventana de dos hojas con mosquitero en una hoja" : ""}`}>
                    <defs>
                      <marker id="dimension-arrow" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse">
                        <path d="M 0 0 L 7 3.5 L 0 7 z" fill="#668078" />
                      </marker>
                      <pattern id="mosquito-mesh" width="8" height="8" patternUnits="userSpaceOnUse">
                        <rect width="8" height="8" fill="#e8f1eb" />
                        <path d="M0 0L8 8M8 0L0 8" stroke="#8eafa0" strokeWidth=".6" />
                      </pattern>
                    </defs>
                    <line x1={drawingX} y1={drawingY - 26} x2={drawingX + drawingWidth} y2={drawingY - 26} stroke="#668078" strokeWidth="1" markerStart="url(#dimension-arrow)" markerEnd="url(#dimension-arrow)" />
                    <text x="310" y={drawingY - 34} textAnchor="middle" className="dimension-text">{width} mm</text>
                    <line x1={drawingX + drawingWidth + 26} y1={drawingY} x2={drawingX + drawingWidth + 26} y2={drawingY + drawingHeight} stroke="#668078" strokeWidth="1" markerStart="url(#dimension-arrow)" markerEnd="url(#dimension-arrow)" />
                    <text x={drawingX + drawingWidth + 39} y="200" textAnchor="middle" className="dimension-text" transform={`rotate(90 ${drawingX + drawingWidth + 39} 200)`}>{height} mm</text>
                    <rect x={drawingX} y={drawingY} width={drawingWidth} height={drawingHeight} rx="2" fill="#eef2ec" stroke="#284f42" strokeWidth="8" />
                    {Array.from({ length: drawingPanelCount }, (_, index) => {
                      const paneWidth = (drawingWidth - 16) / drawingPanelCount;
                      return <rect key={index} x={drawingX + 8 + paneWidth * index} y={drawingY + 8} width={Math.max(paneWidth - 2, 1)} height={Math.max(drawingHeight - 16, 1)} fill="#d9eae5" stroke="#76988c" strokeWidth="3" />;
                    })}
                    {activeTypology?.kind === "sliding" || activeTypology?.kind === "fixed-sliding" ? (
                      <g fill="none" stroke="#377260" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        {Array.from({ length: movingPanelCount }, (_, index) => {
                          const centerX = drawingX + drawingWidth * (index + 0.5) / drawingPanelCount;
                          const arrowLength = Math.min(drawingWidth / drawingPanelCount * 0.24, 25);
                          const direction = index % 2 === 0 ? 1 : -1;
                          const startX = centerX - arrowLength * direction;
                          const endX = centerX + arrowLength * direction;
                          const centerY = drawingY + drawingHeight * (index % 2 === 0 ? 0.52 : 0.48);
                          return <path key={index} d={`M ${startX} ${centerY} H ${endX} m ${-direction * 6} -6 ${direction * 6} 6 ${-direction * 6} 6`} />;
                        })}
                      </g>
                    ) : activeTypology?.kind === "screen-roller" ? (
                      <path d={`M ${drawingX + drawingWidth * 0.5} ${drawingY + drawingHeight * 0.18} V ${drawingY + drawingHeight * 0.82}`} fill="none" stroke="#719288" strokeWidth="2" strokeDasharray="5 5" />
                    ) : activeTypology?.kind === "hinged" || activeTypology?.kind === "projecting" || activeTypology?.kind === "awning" || activeTypology?.kind === "screen-hinged" ? (
                      <path d={`M ${drawingX + drawingWidth * 0.16} ${drawingY + drawingHeight * 0.83} L ${drawingX + drawingWidth * 0.82} ${drawingY + drawingHeight * 0.2}`} fill="none" stroke="#719288" strokeWidth="2" strokeDasharray="5 5" />
                    ) : null}
                    {activeTypology?.kind === "screen" && (() => {
                      const screenPaneWidth = (drawingWidth - 16) / 2;
                      const screenX = drawingX + 8 + screenPaneWidth;
                      const screenY = drawingY + 8;
                      const screenHeight = Math.max(drawingHeight - 16, 1);
                      return <g>
                        <rect x={screenX} y={screenY} width={Math.max(screenPaneWidth - 2, 1)} height={screenHeight} fill="url(#mosquito-mesh)" stroke="#285f49" strokeWidth="4" />
                        <path d={`M ${screenX + screenPaneWidth * 0.28} ${screenY + screenHeight * 0.52} H ${screenX + screenPaneWidth * 0.72} m -6 -5 6 5 -6 5`} fill="none" stroke="#377260" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </g>;
                    })()}
                    <circle cx={drawingX + drawingWidth / 2} cy={drawingY + drawingHeight - 18} r="3" fill="#55796d" />
                  </svg>
                  <span className="drawing-axis axis-x">ANCHO</span>
                  <span className="drawing-axis axis-y">ALTO</span>
                </div>

                <div className="drawing-legend">
                  <span><i className="legend-frame" /> Marco</span>
                  {activeTypology?.kind === "screen" ? <><span><i className="legend-glass" /> Ventana de 2 hojas</span><span><i className="legend-mesh" /> Mosquitero en 1 hoja</span></> : activeTypology?.kind === "fixed-sliding" ? <span><i className="legend-glass" /> Hojas móviles + paño fijo</span> : <span><i className="legend-glass" /> Paño vidriado</span>}
                  <span className="scale-note">Esquema proporcional</span>
                </div>
              </section>

              <section className="formula-notice">
                <span className="formula-icon"><Layers3 size={17} /></span>
                <div>
                    <strong>{modenaCuts.length ? "Cortes Módena calculados" : "Fórmula de corte pendiente"}</strong>
                    <p>{modenaCuts.length ? `${modenaCuts.length} referencias calculadas con el catálogo técnico.` : `La serie ${activeSeries?.name ?? "seleccionada"} aún no tiene datos técnicos cargados.`}</p>
                </div>
                <span className="formula-status">{modenaCuts.length ? "MÓDENA" : "PENDIENTE"}</span>
              </section>

              {modenaCuts.length > 0 && <section className="panel cut-summary"><strong>Materiales según perfiles cargados</strong>{modenaCuts.map((cut) => <div key={`${cut.code}-${cut.description}`}><span>{cut.code} · {cut.quantity} × {cut.lengthMm} mm</span><small>{supplierPrices.find((item) => item.profileCode === cut.code && item.supplier === activeSupplier)?.supplier ?? "Sin precio"}</small></div>)}</section>}
              <section className="total-panel">
                <div className="total-caption"><span>RESUMEN DE COTIZACIÓN</span><span>{quantity} {quantity === 1 ? "unidad" : "unidades"}</span></div>
                <div className="total-line"><span>Total estimado</span><strong>{formatCurrency(total || (allProfilesPriced ? calculatedProfileCost * quantity : 0))}</strong></div>
                <div className="total-footnote">{total > 0 ? "Importe según precio unitario ingresado." : allProfilesPriced ? "Costo de perfiles según proveedor, sin vidrio ni accesorios." : hasMatchingProfilePrices ? "Faltan precios de perfiles; el costo está incompleto." : "Cargá un precio unitario o una lista de perfiles."}</div>
              </section>
            </div>
          </div>

          {calculationOpen && <section className="panel calculation-detail" aria-live="polite">
            <div className="calculation-heading"><div><span className="preview-kicker">DETALLE DE MATERIALES</span><h2>{activeTypology?.name ?? "Abertura"} · {activeSeries?.name}</h2><p>{width} × {height} mm · {quantity} {quantity === 1 ? "unidad" : "unidades"} · {glass === "none" ? "sin vidrio" : "con vidrio"}</p></div><button className="button button-primary" type="button" onClick={saveQuote} disabled={!activeTypology}><Save size={16} /> Guardar presupuesto</button></div>
            {glassMeasures && <div className="detail-glass"><strong>Vidrio por paño</strong><span>Interior de hoja {glassMeasures.interiorWidth} × {glassMeasures.interiorHeight} mm + {glassAllowance ?? 0} mm = <b>{glassMeasures.width} × {glassMeasures.height} mm</b></span><small>{panelCount * quantity} paños en total</small></div>}
            {modenaCuts.length > 0 ? <>
              <h3>Perfiles de aluminio · lista de corte</h3>
              <div className="detail-table-wrap"><table className="detail-table"><thead><tr><th>Código</th><th>Perfil / pieza</th><th>Cantidad</th><th>Corte</th><th>Metros</th><th>Peso</th><th>Costo</th></tr></thead><tbody>{modenaCuts.map((cut) => <tr key={`${cut.code}-${cut.description}`}><td>{cut.code}</td><td>{cut.description}</td><td>{cut.quantity * quantity}</td><td>{cut.lengthMm} mm</td><td>{(cut.totalLengthMeters * quantity).toFixed(2)} m</td><td>{cut.totalWeightKg === null ? "—" : `${(cut.totalWeightKg * quantity).toFixed(2)} kg`}</td><td>{getCutCost(cut) === null ? "Sin precio" : formatCurrency((getCutCost(cut) ?? 0) * quantity)}</td></tr>)}</tbody></table></div>
              <h3>Accesorios de referencia</h3><p className="accessory-note">Referencias del sistema Módena. La cantidad depende del armado, los herrajes y la instalación; confirmala en el manual antes de comprar.</p>
              <div className="accessory-list">{modenaAccessoryReferences.filter((item) => !item.mosquitoOnly).map((item) => <div key={item.code}><strong>{item.code}</strong><span>{item.description}</span><small>Cantidad: a confirmar</small></div>)}</div>
              <p className="detail-cost">Costo calculado de perfiles: <strong>{allProfilesPriced ? formatCurrency(calculatedProfileCost * quantity) : "lista incompleta"}</strong>{activeSupplier && <span> · {activeSupplier}</span>}</p>
            </> : <div className="calculation-pending"><strong>Falta cargar la fórmula de corte de esta configuración.</strong><p>La medida del vidrio sí se calculó. Para detallar perfiles y accesorios, cargá la receta técnica de esta serie y tipología.</p></div>}
          </section>}

          <section className="recent-section">
            <div className="recent-heading">
              <div>
                <span className="preview-kicker">ACTIVIDAD</span>
                <h2>Presupuestos recientes</h2>
              </div>
              <span className="recent-count">{savedQuotes.length} guardados</span>
            </div>
            {savedQuotes.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon"><ClipboardList size={20} /></span>
                <div><strong>Todo listo para empezar</strong><span>Los presupuestos que guardes aparecerán acá.</span></div>
              </div>
            ) : (
              <div className="quote-list">
                {savedQuotes.map((quote) => (
                  <div className="quote-row" key={quote.id}>
                    <span className="quote-avatar">{quote.client.slice(0, 1).toUpperCase()}</span>
                    <span className="quote-client"><strong>{quote.client}</strong><small>{quote.opening} · {quote.dimensions}</small></span>
                    <span className="quote-date">{new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short" }).format(new Date(quote.createdAt))}</span>
                    <strong className="quote-total">{formatCurrency(quote.total)}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className="page-footer"><span>CX TALLER <i /> ESPACIO DE TRABAJO</span><span>Los cálculos de materiales requieren fórmulas validadas por serie.</span></footer>
            </>
          ) : activeView === "catalog" ? (
            <CatalogWorkspace
              typologies={typologies}
              series={seriesCatalog}
              onSaveTypologies={typologyStore.save}
              onSaveSeries={seriesStore.save}
            />
          ) : activeView === "library" ? <LibraryWorkspace /> : <SupplierWorkspace prices={supplierPrices} attachments={supplierAttachments} onSave={supplierStore.save} onSaveAttachments={supplierAttachmentStore.save} />}
        </main>
      </div>
    </div>
  );
}

type CatalogWorkspaceProps = {
  typologies: Typology[];
  series: AluminumSeries[];
  onSaveTypologies: (items: Typology[]) => void;
  onSaveSeries: (items: AluminumSeries[]) => void;
};

function CatalogWorkspace({ typologies, series, onSaveTypologies, onSaveSeries }: CatalogWorkspaceProps) {
  const [partSearch, setPartSearch] = useState("");
  const [profileSearch, setProfileSearch] = useState("");
  const [typologyName, setTypologyName] = useState("");
  const [typologyKind, setTypologyKind] = useState<OpeningKind>("sliding");
  const [typologyPanels, setTypologyPanels] = useState(2);
  const [typologySeriesId, setTypologySeriesId] = useState(series[0]?.id ?? "");
  const [typologyGroup, setTypologyGroup] = useState<TypologyGroup>("Ventanas");
  const [editingTypologyId, setEditingTypologyId] = useState<string | null>(null);
  const [seriesName, setSeriesName] = useState("");
  const [seriesReference, setSeriesReference] = useState("");
  const [editingSeriesId, setEditingSeriesId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const catalogTypologies = typologies.filter((item) => !legacyTypologyIds.has(item.id));
  const normalizedPartSearch = normalizeSearchText(partSearch.trim());
  const filteredParts = accessoryParts.filter((item) => normalizeSearchText(`${item.series} ${item.category} ${item.code} ${item.name} ${item.aliases}`).includes(normalizedPartSearch));
  const partsBySeries = filteredParts.reduce<Record<string, CatalogPart[]>>((groups, item) => { (groups[item.series] ??= []).push(item); return groups; }, {});
  const normalizedProfileSearch = normalizeSearchText(profileSearch.trim());
  const filteredProfiles = profileReferences.filter((item) => normalizeSearchText(`${item.series} ${item.code} ${item.description} ${item.kilogramsPerMeter ?? ""}`).includes(normalizedProfileSearch));
  const profilesBySeries = filteredProfiles.reduce<Record<string, ProfileReference[]>>((groups, item) => { (groups[item.series] ??= []).push(item); return groups; }, {});

  function resetTypologyForm() {
    setTypologyName("");
    setTypologyKind("sliding");
    setTypologyPanels(2);
    setEditingTypologyId(null);
  }

  function resetSeriesForm() {
    setSeriesName("");
    setSeriesReference("");
    setEditingSeriesId(null);
  }

  function saveTypology(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = typologyName.trim();
    const duplicate = typologies.some((item) => item.seriesId === typologySeriesId && item.name.toLocaleLowerCase() === name.toLocaleLowerCase() && item.id !== editingTypologyId);
    if (duplicate) {
      setNotice("Ya existe una tipología con ese nombre.");
      return;
    }

    const panels = Math.min(4, Math.max(1, typologyPanels));
    const nextTypologies = editingTypologyId
      ? typologies.map((item) => item.id === editingTypologyId ? { ...item, name, kind: typologyKind, panels, seriesId: typologySeriesId, group: typologyGroup } : item)
      : [...typologies, { id: createId(), name, kind: typologyKind, panels, seriesId: typologySeriesId, group: typologyGroup }];
    onSaveTypologies(nextTypologies);
    setNotice(editingTypologyId ? "Tipología actualizada." : "Tipología agregada.");
    resetTypologyForm();
  }

  function editTypology(typology: Typology) {
    setTypologyName(typology.name);
    setTypologyKind(typology.kind);
    setTypologyPanels(typology.panels);
    setTypologySeriesId(typology.seriesId ?? series[0]?.id ?? "");
    setTypologyGroup(typology.group ?? "Ventanas");
    setEditingTypologyId(typology.id);
    setNotice("");
  }

  function deleteTypology(typology: Typology) {
    if (typologies.length <= 1) {
      setNotice("Debe quedar al menos una tipología en el catálogo.");
      return;
    }
    if (!window.confirm(`¿Eliminar la tipología «${typology.name}»?`)) return;
    onSaveTypologies(typologies.filter((item) => item.id !== typology.id));
    if (editingTypologyId === typology.id) resetTypologyForm();
    setNotice("Tipología eliminada.");
  }

  function saveSeries(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = seriesName.trim();
    const duplicate = series.some((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase() && item.id !== editingSeriesId);
    if (duplicate) {
      setNotice("Ya existe una serie con ese nombre.");
      return;
    }

    const nextSeries = editingSeriesId
      ? series.map((item) => item.id === editingSeriesId ? { ...item, name, reference: seriesReference.trim() } : item)
      : [...series, { id: createId(), name, reference: seriesReference.trim() }];
    onSaveSeries(nextSeries);
    setNotice(editingSeriesId ? "Serie actualizada." : "Serie agregada.");
    resetSeriesForm();
  }

  function editSeries(item: AluminumSeries) {
    setSeriesName(item.name);
    setSeriesReference(item.reference);
    setEditingSeriesId(item.id);
    setNotice("");
  }

  function deleteSeries(item: AluminumSeries) {
    if (series.length <= 1) {
      setNotice("Debe quedar al menos una serie en el catálogo.");
      return;
    }
    if (!window.confirm(`¿Eliminar la serie «${item.name}»?`)) return;
    onSaveSeries(series.filter((entry) => entry.id !== item.id));
    if (editingSeriesId === item.id) resetSeriesForm();
    setNotice("Serie eliminada.");
  }

  return (
    <section className="catalog-view">
      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> CONFIGURACIÓN <span>/</span> CATÁLOGOS</div>
          <h1>Series y tipologías</h1>
          <p>Administrá las opciones que aparecen al preparar un presupuesto.</p>
        </div>
        <span className="catalog-total"><Layers3 size={15} /> {catalogTypologies.length} tipologías · {series.length} series</span>
      </div>

      <section className="catalog-warning">
        <span className="formula-icon"><Ruler size={17} /></span>
        <div>
          <strong>Catálogo descriptivo, sin fórmulas de fabricación</strong>
          <p>Las tipologías se organizan por serie y se guardan en Neon. Cargá recetas técnicas validadas antes de usar cortes o materiales.</p>
        </div>
      </section>

      <div className="catalog-grid">
        <section className="panel catalog-panel">
          <div className="catalog-panel-heading">
            <div className="panel-title-wrap">
              <span className="panel-icon"><Ruler size={17} /></span>
              <div><h2>Tipologías por serie</h2><p>{catalogTypologies.length} configuradas</p></div>
            </div>
          </div>

          <form className="catalog-form" onSubmit={saveTypology}>
            <label className="field-label" htmlFor="typology-name">Nombre</label>
            <input className="text-input" id="typology-name" value={typologyName} onChange={(event) => setTypologyName(event.target.value)} placeholder="Ej.: Corrediza 4 hojas" required />
            <div className="field-grid catalog-fields">
              <label className="field-group"><span className="field-label">Serie</span><select className="text-input" value={typologySeriesId} onChange={(event) => setTypologySeriesId(event.target.value)} required>{series.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="field-group"><span className="field-label">Grupo</span><select className="text-input" value={typologyGroup} onChange={(event) => setTypologyGroup(event.target.value as TypologyGroup)}>{typologyGroups.map((group) => <option key={group} value={group}>{group}</option>)}</select></label>
            </div>
            <div className="field-grid catalog-fields">
              <div className="field-group">
                <label className="field-label" htmlFor="typology-kind">Movimiento</label>
                <select className="text-input" id="typology-kind" value={typologyKind} onChange={(event) => setTypologyKind(event.target.value as OpeningKind)}>
                  {Object.entries(openingKindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="typology-panels">Paños / hojas</label>
                <input className="text-input" id="typology-panels" type="number" min="1" max="4" value={typologyPanels} onChange={(event) => setTypologyPanels(Number(event.target.value) || 1)} />
              </div>
            </div>
            <div className="catalog-form-actions">
              <button className="button button-primary" type="submit">{editingTypologyId ? <Save size={15} /> : <Plus size={15} />}{editingTypologyId ? "Guardar cambios" : "Agregar tipología"}</button>
              {editingTypologyId && <button className="button button-secondary" type="button" onClick={resetTypologyForm}>Cancelar</button>}
            </div>
          </form>

          <div className="catalog-list" aria-label="Tipologías guardadas">
            {series.map((item) => <section className="typology-series-group" key={item.id}><h3>{item.name}</h3>{typologyGroups.map((group) => {
              const entries = sortTypologies(catalogTypologies.filter((typology) => typology.seriesId === item.id && typology.group === group));
              return entries.length > 0 ? <div key={group}><h4>{group}</h4>{entries.map((typology) => (
                <div className="catalog-row" key={typology.id}>
                  <span className="catalog-row-mark"><Ruler size={15} /></span>
                  <span className="catalog-row-copy"><strong>{typology.name}</strong><small>{openingKindLabels[typology.kind]} · {typology.panels} {typology.panels === 1 ? "paño" : "paños"}</small></span>
                  <span className="catalog-row-actions">
                    <button className="icon-action" type="button" title={`Editar ${typology.name}`} aria-label={`Editar ${typology.name}`} onClick={() => editTypology(typology)}><Pencil size={14} /></button>
                    <button className="icon-action danger-action" type="button" title={`Eliminar ${typology.name}`} aria-label={`Eliminar ${typology.name}`} onClick={() => deleteTypology(typology)}><Trash2 size={14} /></button>
                  </span>
                </div>
              ))}</div> : null;
            })}</section>)}
          </div>
        </section>

        <section className="panel catalog-panel">
          <div className="catalog-panel-heading">
            <div className="panel-title-wrap">
              <span className="panel-icon"><Layers3 size={17} /></span>
              <div><h2>Series de aluminio</h2><p>{series.length} configuradas</p></div>
            </div>
          </div>

          <form className="catalog-form" onSubmit={saveSeries}>
            <label className="field-label" htmlFor="series-name">Nombre de la serie</label>
            <input className="text-input" id="series-name" value={seriesName} onChange={(event) => setSeriesName(event.target.value)} placeholder="Ej.: A40" required />
            <label className="field-label reference-label" htmlFor="series-reference">Referencia técnica (opcional)</label>
            <input className="text-input" id="series-reference" value={seriesReference} onChange={(event) => setSeriesReference(event.target.value)} placeholder="Códigos de perfiles o notas internas" />
            <div className="catalog-form-actions">
              <button className="button button-primary" type="submit">{editingSeriesId ? <Save size={15} /> : <Plus size={15} />}{editingSeriesId ? "Guardar cambios" : "Agregar serie"}</button>
              {editingSeriesId && <button className="button button-secondary" type="button" onClick={resetSeriesForm}>Cancelar</button>}
            </div>
          </form>

          <div className="catalog-list" aria-label="Series guardadas">
            {series.map((item) => (
              <div className="catalog-row" key={item.id}>
                <span className="catalog-row-mark"><Layers3 size={15} /></span>
                <span className="catalog-row-copy"><strong>{item.name}</strong><small>{item.reference || "Sin referencia de perfiles"}</small>{item.features && <small className="series-feature-summary">{item.features.join(" · ")}</small>}</span>
                <span className="formula-status">FÓRMULA PENDIENTE</span>
                <span className="catalog-row-actions">
                  <button className="icon-action" type="button" title={`Editar ${item.name}`} aria-label={`Editar ${item.name}`} onClick={() => editSeries(item)}><Pencil size={14} /></button>
                  <button className="icon-action danger-action" type="button" title={`Eliminar ${item.name}`} aria-label={`Eliminar ${item.name}`} onClick={() => deleteSeries(item)}><Trash2 size={14} /></button>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel catalog-panel accessory-catalog-panel" aria-label="Accesorios y partes">
        <div className="catalog-panel-heading accessory-catalog-heading">
          <div className="panel-title-wrap"><span className="panel-icon"><Layers3 size={17} /></span><div><h2>Accesorios/partes</h2><p>{filteredParts.length} elementos · filtrá por línea, código, nombre o alias</p></div></div>
          <label className="accessory-filter-wrap"><span className="sr-only">Filtro rápido de accesorios y partes</span><input className="text-input" type="search" value={partSearch} onChange={(event) => setPartSearch(event.target.value)} placeholder="Filtro rápido: código, nombre o alias" /></label>
        </div>
        {filteredParts.length === 0 ? <div className="empty-state"><span className="empty-icon"><Layers3 size={20} /></span><div><strong>No se encontraron accesorios</strong><span>Probá con un código, nombre o alias distinto.</span></div></div> : <div className="accessory-lines-grid">
          {Object.entries(partsBySeries).map(([line, items]) => <section className="accessory-line-group" key={line}><h3>{line}</h3>
            {["Cierres", "Rodamientos", "Burletes y felpas", "Tapones", "Vidrio"].map((category) => {
              const entries = items.filter((item) => item.category === category);
              return entries.length ? <div className="accessory-category" key={category}><h4>{category}</h4>{entries.map((item) => <div className="catalog-row accessory-part-row" key={`${line}-${item.code}-${item.name}`}><span className="catalog-row-mark"><Layers3 size={15} /></span><span className="catalog-row-copy"><strong>{item.code} · {item.name}</strong><small>También: {item.aliases}</small></span></div>)}</div> : null;
            })}
          </section>)}
        </div>}
      </section>
      <section className="panel catalog-panel profile-catalog-panel" aria-label="Perfiles por línea">
        <div className="catalog-panel-heading accessory-catalog-heading">
          <div className="panel-title-wrap"><span className="panel-icon"><Layers3 size={17} /></span><div><h2>Perfiles por línea</h2><p>{filteredProfiles.length} perfiles de referencia · con peso por metro cuando está publicado</p></div></div>
          <label className="accessory-filter-wrap"><span className="sr-only">Filtro rápido de perfiles</span><input className="text-input" type="search" value={profileSearch} onChange={(event) => setProfileSearch(event.target.value)} placeholder="Filtro rápido: código, perfil o línea" /></label>
        </div>
        {filteredProfiles.length === 0 ? <div className="empty-state"><span className="empty-icon"><Layers3 size={20} /></span><div><strong>No se encontraron perfiles</strong><span>Probá con un código, descripción o nombre de línea.</span></div></div> : <div className="profile-lines-grid">
          {Object.entries(profilesBySeries).map(([line, items]) => <section className="profile-line-group" key={line}><div className="profile-line-heading"><h3>{line}</h3><a href={profileCatalogUrls[line]} target="_blank" rel="noreferrer">Ver catálogo <ExternalLink size={12} /></a></div>
            <div className="profile-reference-list">{items.map((item) => <div className="catalog-row profile-reference-row" key={`${line}-${item.code}-${item.description}`}><span className="profile-figure"><ProfileFigure profile={item} /></span><span className="catalog-row-copy"><strong>{item.code} · {item.description}</strong><small>{item.kilogramsPerMeter === undefined ? "Peso no indicado en este catálogo" : `${item.kilogramsPerMeter} kg/m`}</small></span></div>)}</div>
          </section>)}
        </div>}
        <p className="profile-catalog-note">Listado de perfiles principales, no exhaustivo. Consultá el catálogo de cada línea para variantes, DVH y perfiles especiales.</p>
      </section>
      {notice && <p className="catalog-notice" role="status">{notice}</p>}
      <footer className="page-footer"><span>CX TALLER <i /> CATÁLOGOS</span><span>Las tipologías y series se sincronizan con Neon.</span></footer>
    </section>
  );
}

function ProfileFigure({ profile }: { profile: ProfileReference }) {
  const [unavailable, setUnavailable] = useState(false);
  if (unavailable) return <span className="profile-figure-fallback">Sin<br />figura</span>;
  return <span className="profile-figure-zoom" tabIndex={0} aria-label={`Ver ampliada la sección del perfil ${profile.code}: ${profile.description}`}><img src={profileFigureUrl(profile)} alt={`Sección del perfil ${profile.code}: ${profile.description}`} loading="lazy" onError={() => setUnavailable(true)} /></span>;
}

function LibraryWorkspace() {
  return <section className="catalog-view">
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> REFERENCIAS <span>/</span> BIBLIOTECA</div><h1>Manuales técnicos</h1><p>Consultá perfiles, secciones y tablas de corte de cada sistema.</p></div></div>
    <div className="manual-grid">{defaultManuals.map((manual) => <article className="panel manual-card" key={manual.url}>
      <span className="panel-icon"><BookOpen size={18} /></span><div><h2>{manual.title}</h2><p>{manual.detail}</p></div>
      <a className="button button-secondary" href={manual.url} target="_blank" rel="noreferrer">Abrir manual <ExternalLink size={14} /></a>
    </article>)}</div>
    <footer className="page-footer"><span>CX TALLER <i /> BIBLIOTECA</span><span>Los manuales se abren en una pestaña nueva.</span></footer>
  </section>;
}

function SupplierWorkspace({ prices, attachments, onSave, onSaveAttachments }: { prices: SupplierPrice[]; attachments: SupplierAttachment[]; onSave: (items: SupplierPrice[]) => void; onSaveAttachments: (items: SupplierAttachment[]) => void }) {
  const [supplier, setSupplier] = useState("");
  const [attachmentSupplier, setAttachmentSupplier] = useState("");
  const [profileCode, setProfileCode] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState<SupplierPrice["unit"]>("kg");
  const [price, setPrice] = useState(0);
  const [notice, setNotice] = useState("");

  function savePrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = { id: createId(), supplier: supplier.trim(), profileCode: profileCode.trim(), description: description.trim(), unit, price };
    const existing = prices.find((item) => item.supplier.toLocaleLowerCase() === next.supplier.toLocaleLowerCase() && item.profileCode === next.profileCode);
    onSave(existing ? prices.map((item) => item.id === existing.id ? { ...next, id: item.id } : item) : [next, ...prices]);
    setNotice(existing ? "Precio actualizado en la lista." : "Precio agregado a la lista del proveedor.");
    setProfileCode(""); setDescription(""); setPrice(0);
  }

  function deletePrice(item: SupplierPrice) {
    onSave(prices.filter((entry) => entry.id !== item.id)); setNotice("Precio eliminado.");
  }

  async function saveAttachment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fileInput = form.elements.namedItem("supplier-file") as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file || !attachmentSupplier.trim()) return;
    if (file.size > 5 * 1024 * 1024) {
      setNotice("El archivo supera el límite de 5 MB.");
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Archivo no válido"));
        reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
        reader.readAsDataURL(file);
      });
      const attachment: SupplierAttachment = { id: createId(), supplier: attachmentSupplier.trim(), fileName: file.name, mimeType: file.type || "application/octet-stream", dataUrl, addedAt: new Date().toISOString() };
      onSaveAttachments([attachment, ...attachments]);
      setNotice("Archivo adjuntado a la lista del proveedor.");
      form.reset();
      setAttachmentSupplier("");
    } catch {
      setNotice("No se pudo leer el archivo. Probá con otro formato.");
    }
  }

  function deleteAttachment(item: SupplierAttachment) {
    onSaveAttachments(attachments.filter((entry) => entry.id !== item.id));
    setNotice("Archivo adjunto eliminado.");
  }

  const grouped = prices.reduce<Record<string, SupplierPrice[]>>((all, item) => { (all[item.supplier] ??= []).push(item); return all; }, {});
  const groupedAttachments = attachments.reduce<Record<string, SupplierAttachment[]>>((all, item) => { (all[item.supplier] ??= []).push(item); return all; }, {});
  return <section className="catalog-view">
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> GESTIÓN <span>/</span> PROVEEDORES</div><h1>Proveedores y listas de precios</h1><p>Cargá el precio de cada perfil por kilogramo o metro lineal.</p></div><span className="catalog-total"><Building2 size={15} /> {Object.keys(grouped).length} proveedores</span></div>
    <div className="catalog-grid supplier-grid">
      <section className="panel catalog-panel"><div className="panel-title-wrap"><span className="panel-icon"><Plus size={17} /></span><div><h2>Agregar precio a una lista</h2><p>Un registro por perfil y proveedor.</p></div></div>
        <form className="catalog-form supplier-form" onSubmit={savePrice}>
          <label className="field-label" htmlFor="supplier-name">Proveedor</label><input className="text-input" id="supplier-name" value={supplier} onChange={(event) => setSupplier(event.target.value)} placeholder="Ej.: Aluminio Norte" required />
          <div className="field-grid catalog-fields"><label className="field-group"><span className="field-label">Código del perfil</span><input className="text-input" value={profileCode} onChange={(event) => setProfileCode(event.target.value)} placeholder="Ej.: 6200" required /></label><label className="field-group"><span className="field-label">Descripción</span><input className="text-input" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Umbral y dintel" /></label></div>
          <div className="field-grid catalog-fields"><label className="field-group"><span className="field-label">Unidad de precio</span><select className="text-input" value={unit} onChange={(event) => setUnit(event.target.value as SupplierPrice["unit"])}><option value="kg">Por kilogramo</option><option value="m">Por metro lineal</option></select></label><label className="field-group"><span className="field-label">Precio (ARS)</span><input className="text-input" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(Number(event.target.value) || 0)} required /></label></div>
          <div className="catalog-form-actions"><button className="button button-primary" type="submit"><Save size={15} /> Guardar precio</button></div>
        </form>
        <p className="supplier-hint">En Módena, el cálculo toma el peso kg/m publicado para cada perfil. Para otras series, el costo se activa al cargar sus fórmulas de corte.</p>
        <div className="supplier-attachment-divider" />
        <div className="panel-title-wrap"><span className="panel-icon"><Upload size={16} /></span><div><h2>Adjuntar lista o foto</h2><p>Guardá el archivo de precios junto al proveedor.</p></div></div>
        <form className="supplier-attachment-form" onSubmit={saveAttachment}>
          <label className="field-label" htmlFor="attachment-supplier">Proveedor</label><input className="text-input" id="attachment-supplier" value={attachmentSupplier} onChange={(event) => setAttachmentSupplier(event.target.value)} placeholder="Nombre del proveedor" required />
          <label className="field-label attachment-file-label" htmlFor="supplier-file">Archivo de precios</label><input className="text-input supplier-file-input" id="supplier-file" name="supplier-file" type="file" accept=".pdf,.csv,.xls,.xlsx,image/*" required />
          <div className="catalog-form-actions"><button className="button button-secondary" type="submit"><Upload size={15} /> Adjuntar archivo</button><span className="field-hint">PDF, Excel, CSV o imagen · máximo 5 MB</span></div>
        </form>
      </section>
      <section className="panel catalog-panel"><div className="panel-title-wrap"><span className="panel-icon"><Building2 size={17} /></span><div><h2>Listas cargadas</h2><p>{prices.length} precios de perfiles</p></div></div>
        {prices.length === 0 ? <div className="empty-state supplier-empty"><span className="empty-icon"><FileText size={20} /></span><div><strong>Todavía no hay precios</strong><span>Agregá proveedor, perfil y unidad para calcular costos.</span></div></div> : <div className="supplier-groups">{Object.entries(grouped).map(([name, entries]) => <section key={name}><h3>{name}</h3>{entries.map((item) => <div className="catalog-row" key={item.id}><span className="catalog-row-mark"><Layers3 size={15} /></span><span className="catalog-row-copy"><strong>{item.profileCode} · {item.description || "Perfil"}</strong><small>{formatCurrency(item.price)} / {item.unit === "kg" ? "kg" : "m lineal"}</small></span><button className="icon-action danger-action" type="button" title={`Eliminar ${item.profileCode}`} aria-label={`Eliminar precio ${item.profileCode}`} onClick={() => deletePrice(item)}><Trash2 size={14} /></button></div>)}</section>)}</div>}
        <div className="supplier-files-heading"><h3>Archivos adjuntos</h3><span>{attachments.length} archivos</span></div>
        {attachments.length === 0 ? <p className="supplier-files-empty">Las listas o fotos que adjuntes aparecerán acá.</p> : <div className="supplier-groups supplier-files-groups">{Object.entries(groupedAttachments).map(([name, entries]) => <section key={name}><h3>{name}</h3>{entries.map((item) => <div className="catalog-row" key={item.id}><span className="catalog-row-mark"><FileText size={15} /></span><span className="catalog-row-copy"><strong>{item.fileName}</strong><small>{new Date(item.addedAt).toLocaleDateString("es-AR")}</small></span><a className="icon-action" href={item.dataUrl} target="_blank" rel="noreferrer" title={`Abrir ${item.fileName}`} aria-label={`Abrir ${item.fileName}`}><ExternalLink size={14} /></a><button className="icon-action danger-action" type="button" title={`Eliminar ${item.fileName}`} aria-label={`Eliminar ${item.fileName}`} onClick={() => deleteAttachment(item)}><Trash2 size={14} /></button></div>)}</section>)}</div>}
      </section>
    </div>
    {notice && <p className="catalog-notice" role="status">{notice}</p>}
    <footer className="page-footer"><span>CX TALLER <i /> PROVEEDORES</span><span>Los precios se sincronizan con Neon.</span></footer>
  </section>;
}
