/**
 * JSON-LD (schema.org) analysis for the page audit — schema types, LocalBusiness/Organization
 * completeness, FAQPage coverage. No external dependency; tolerates @graph, arrays and nested nodes.
 */

export interface JsonLdField {
  id: string;
  label: string;
  present: boolean;
}

export interface JsonLdAnalysis {
  blocks: number;
  validBlocks: number;
  invalidBlocks: number;
  /** Top-level (main entity) @type values, deduped, in encounter order. */
  mainTypes: string[];
  /** Every @type seen anywhere, deduped. */
  allTypes: string[];
  hasLocalBusiness: boolean;
  localBusinessType: string | null;
  hasOrganization: boolean;
  hasWebSite: boolean;
  hasFaqPage: boolean;
  hasBreadcrumb: boolean;
  faqCount: number;
  faqQuestions: string[];
  knowsAbout: string[];
  fields: JsonLdField[];
  missingFields: string[];
  completeness: number;
  parseErrors: string[];
}

export const LOCAL_BUSINESS_SUBTYPES = new Set<string>([
  'LocalBusiness',
  'MedicalBusiness',
  'MedicalClinic',
  'Dentist',
  'Physician',
  'HealthAndBeautyBusiness',
  'BeautySalon',
  'HairSalon',
  'DaySpa',
  'NailSalon',
  'TattooParlor',
  'FoodEstablishment',
  'Restaurant',
  'FastFoodRestaurant',
  'CafeOrCoffeeShop',
  'Bakery',
  'BarOrPub',
  'Store',
  'ClothingStore',
  'ShoppingCenter',
  'HomeAndConstructionBusiness',
  'Electrician',
  'HVACBusiness',
  'Plumber',
  'RoofingContractor',
  'AutomotiveBusiness',
  'AutoRepair',
  'RealEstateAgent',
  'ProfessionalService',
  'LegalService',
  'AccountingService',
  'InsuranceAgency',
  'SportsActivityLocation',
  'ExerciseGym',
  'EntertainmentBusiness',
  'LodgingBusiness',
  'Hotel',
  'BedAndBreakfast',
  'TravelAgency',
  'EducationalOrganization',
  'School',
  'ChildCare',
  'VeterinaryCare',
  'PetStore',
  'Pharmacy',
  'Optician',
  'Hospital',
]);

const ORG_TYPES = new Set<string>(['Organization', 'Corporation', 'OnlineBusiness', 'NGO']);

const FIELD_DEFS: { id: string; label: string; keys: string[]; optional?: boolean }[] = [
  { id: 'name', label: 'name (상호)', keys: ['name'] },
  { id: 'url', label: 'url (홈페이지)', keys: ['url'] },
  { id: 'address', label: 'address (주소)', keys: ['address'] },
  { id: 'telephone', label: 'telephone (전화)', keys: ['telephone'] },
  { id: 'openingHours', label: 'openingHours (영업시간)', keys: ['openingHours', 'openingHoursSpecification', 'hoursAvailable'] },
  { id: 'description', label: 'description (소개)', keys: ['description'] },
  { id: 'image', label: 'image (대표 이미지)', keys: ['image', 'logo'] },
  { id: 'priceRange', label: 'priceRange (가격대)', keys: ['priceRange', 'makesOffer', 'hasOfferCatalog', 'offers'] },
  { id: 'geo', label: 'geo (좌표)', keys: ['geo', 'hasMap'] },
  { id: 'sameAs', label: 'sameAs (외부 프로필)', keys: ['sameAs'] },
  { id: 'areaServed', label: 'areaServed (서비스 지역)', keys: ['areaServed'] },
];

const CORE_FIELDS = ['name', 'url', 'address', 'telephone', 'openingHours', 'description', 'image'];

type JsonNode = Record<string, unknown>;

function isObject(v: unknown): v is JsonNode {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function typeList(node: JsonNode): string[] {
  const t = node['@type'];
  if (typeof t === 'string') return [t];
  if (Array.isArray(t)) return t.filter((x): x is string => typeof x === 'string');
  return [];
}

function hasValue(node: JsonNode, keys: string[]): boolean {
  for (const key of keys) {
    const v = node[key];
    if (v === undefined || v === null) continue;
    if (typeof v === 'string' && v.trim() === '') continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (isObject(v) && Object.keys(v).length === 0) continue;
    return true;
  }
  return false;
}

function collectNodes(value: unknown, out: JsonNode[], depth = 0): void {
  if (depth > 8) return;
  if (Array.isArray(value)) {
    for (const item of value) collectNodes(item, out, depth + 1);
    return;
  }
  if (!isObject(value)) return;
  out.push(value);
  for (const key of Object.keys(value)) {
    const child = value[key];
    if (key === '@graph' || key === 'mainEntity' || key === 'itemListElement' || key === 'subOrganization' || key === 'department') {
      collectNodes(child, out, depth + 1);
    }
  }
}

export function analyzeJsonLd(blocks: string[]): JsonLdAnalysis {
  const parseErrors: string[] = [];
  let validBlocks = 0;
  const roots: JsonNode[] = [];

  for (const raw of blocks) {
    // Tolerate a leading BOM, surrounding HTML comments, and CDATA wrappers.
    const cleaned = raw
      .replace(/^\uFEFF/, '')
      .replace(/^\s*<!\[CDATA\[/, '')
      .replace(/\]\]>\s*$/, '')
      .replace(/^\s*<!--/, '')
      .replace(/-->\s*$/, '')
      .trim();
    if (!cleaned) continue;
    try {
      const parsed: unknown = JSON.parse(cleaned);
      validBlocks += 1;
      if (Array.isArray(parsed)) {
        for (const item of parsed) if (isObject(item)) roots.push(item);
      } else if (isObject(parsed)) {
        roots.push(parsed);
      }
    } catch (error) {
      parseErrors.push(error instanceof Error ? error.message : 'JSON-LD 구문 오류');
    }
  }

  const mainTypes: string[] = [];
  const allTypes: string[] = [];
  const seenMain = new Set<string>();
  const seenAll = new Set<string>();

  for (const root of roots) {
    if (Array.isArray(root['@graph'])) {
      for (const node of root['@graph'] as unknown[]) {
        if (!isObject(node)) continue;
        for (const t of typeList(node)) {
          if (!seenMain.has(t)) {
            seenMain.add(t);
            mainTypes.push(t);
          }
        }
      }
    } else {
      for (const t of typeList(root)) {
        if (!seenMain.has(t)) {
          seenMain.add(t);
          mainTypes.push(t);
        }
      }
    }
  }

  const nodes: JsonNode[] = [];
  for (const root of roots) collectNodes(root, nodes);
  for (const node of nodes) {
    for (const t of typeList(node)) {
      if (!seenAll.has(t)) {
        seenAll.add(t);
        allTypes.push(t);
      }
    }
  }

  const lbNode = nodes.find((n) => typeList(n).some((t) => LOCAL_BUSINESS_SUBTYPES.has(t))) ?? null;
  const orgNode = nodes.find((n) => typeList(n).some((t) => ORG_TYPES.has(t) || LOCAL_BUSINESS_SUBTYPES.has(t))) ?? null;
  const faqNodes = nodes.filter((n) => typeList(n).some((t) => t === 'FAQPage' || t === 'QAPage'));

  const faqQuestions: string[] = [];
  for (const faq of faqNodes) {
    const main = faq['mainEntity'];
    const items = Array.isArray(main) ? main : main ? [main] : [];
    for (const item of items) {
      if (!isObject(item)) continue;
      const q = item.name ?? item.text;
      if (typeof q === 'string' && q.trim()) faqQuestions.push(q.trim());
    }
  }

  const knowsAbout: string[] = [];
  for (const node of nodes) {
    const ka = node.knowsAbout;
    if (typeof ka === 'string' && ka.trim()) knowsAbout.push(ka.trim());
    else if (Array.isArray(ka)) {
      for (const item of ka) if (typeof item === 'string' && item.trim()) knowsAbout.push(item.trim());
    }
  }

  const profileNode = lbNode ?? orgNode;
  const fields: JsonLdField[] = FIELD_DEFS.map((def) => ({
    id: def.id,
    label: def.label,
    present: profileNode ? hasValue(profileNode, def.keys) : false,
  }));
  const coreDefs = FIELD_DEFS.filter((d) => CORE_FIELDS.includes(d.id));
  const completeness = profileNode
    ? coreDefs.filter((d) => hasValue(profileNode, d.keys)).length / coreDefs.length
    : 0;
  const missingFields = profileNode ? fields.filter((f) => CORE_FIELDS.includes(f.id) && !f.present).map((f) => f.label) : [];

  const hasLocalBusiness = Boolean(lbNode);
  const lbTypes = lbNode ? typeList(lbNode) : [];
  // Prefer the most specific subtype (Dentist, HairSalon …) over the generic LocalBusiness.
  const localBusinessType = lbTypes.find((t) => LOCAL_BUSINESS_SUBTYPES.has(t) && t !== 'LocalBusiness') ?? lbTypes.find((t) => LOCAL_BUSINESS_SUBTYPES.has(t)) ?? null;

  return {
    blocks: blocks.length,
    validBlocks,
    invalidBlocks: blocks.length - validBlocks,
    mainTypes,
    allTypes,
    hasLocalBusiness,
    localBusinessType,
    hasOrganization: Boolean(orgNode),
    hasWebSite: allTypes.includes('WebSite'),
    hasFaqPage: faqNodes.length > 0 && faqQuestions.length > 0,
    hasBreadcrumb: allTypes.includes('BreadcrumbList'),
    faqCount: faqQuestions.length,
    faqQuestions: [...new Set(faqQuestions)].slice(0, 30),
    knowsAbout: [...new Set(knowsAbout)].slice(0, 30),
    fields,
    missingFields,
    completeness: Number(completeness.toFixed(3)),
    parseErrors,
  };
}
