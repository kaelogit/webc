/** 5sim country slug → ISO 3166-1 alpha-2 */
export const FIVESIM_COUNTRY_ISO: Record<string, string> = {
  usa: 'US',
  england: 'GB',
  russia: 'RU',
  ukraine: 'UA',
  india: 'IN',
  indonesia: 'ID',
  nigeria: 'NG',
  philippines: 'PH',
  germany: 'DE',
  france: 'FR',
  canada: 'CA',
  brazil: 'BR',
  mexico: 'MX',
  spain: 'ES',
  italy: 'IT',
  netherlands: 'NL',
  poland: 'PL',
  turkey: 'TR',
  vietnam: 'VN',
  thailand: 'TH',
  malaysia: 'MY',
  kenya: 'KE',
  ghana: 'GH',
  southafrica: 'ZA',
  australia: 'AU',
  japan: 'JP',
  china: 'CN',
  hongkong: 'HK',
  singapore: 'SG',
  portugal: 'PT',
  sweden: 'SE',
  norway: 'NO',
  denmark: 'DK',
  finland: 'FI',
  ireland: 'IE',
  israel: 'IL',
  egypt: 'EG',
  morocco: 'MA',
  pakistan: 'PK',
  bangladesh: 'BD',
  kazakhstan: 'KZ',
  romania: 'RO',
  czech: 'CZ',
  austria: 'AT',
  belgium: 'BE',
  switzerland: 'CH',
  argentina: 'AR',
  colombia: 'CO',
  chile: 'CL',
  peru: 'PE',
  ecuador: 'EC',
  venezuela: 'VE',
  latvia: 'LV',
  lithuania: 'LT',
  estonia: 'EE',
  greece: 'GR',
  hungary: 'HU',
  slovakia: 'SK',
  slovenia: 'SI',
  croatia: 'HR',
  serbia: 'RS',
  bulgaria: 'BG',
  georgia: 'GE',
  azerbaijan: 'AZ',
  armenia: 'AM',
  uzbekistan: 'UZ',
  kyrgyzstan: 'KG',
  moldova: 'MD',
  belarus: 'BY',
  cyprus: 'CY',
  luxembourg: 'LU',
  iceland: 'IS',
  newzealand: 'NZ',
  taiwan: 'TW',
  southkorea: 'KR',
  korea: 'KR',
  saudiarabia: 'SA',
  uae: 'AE',
  qatar: 'QA',
  kuwait: 'KW',
  bahrain: 'BH',
  oman: 'OM',
  jordan: 'JO',
  lebanon: 'LB',
  iraq: 'IQ',
  iran: 'IR',
  afghanistan: 'AF',
  srilanka: 'LK',
  nepal: 'NP',
  cambodia: 'KH',
  laos: 'LA',
  myanmar: 'MM',
  mongolia: 'MN',
  tunisia: 'TN',
  algeria: 'DZ',
  senegal: 'SN',
  cameroon: 'CM',
  ivorycoast: 'CI',
  tanzania: 'TZ',
  uganda: 'UG',
  zambia: 'ZM',
  zimbabwe: 'ZW',
  ethiopia: 'ET',
  dominican: 'DO',
  puertorico: 'PR',
  panama: 'PA',
  costarica: 'CR',
  guatemala: 'GT',
  honduras: 'HN',
  paraguay: 'PY',
  uruguay: 'UY',
  bolivia: 'BO'
}

export const ISO_COUNTRY_NAMES: Record<string, string> = {
  US: 'United States',
  GB: 'United Kingdom',
  UK: 'United Kingdom',
  DE: 'Germany',
  FR: 'France',
  CA: 'Canada',
  NL: 'Netherlands',
  AU: 'Australia',
  JP: 'Japan',
  IN: 'India',
  BR: 'Brazil',
  SG: 'Singapore',
  RU: 'Russia',
  UA: 'Ukraine',
  ID: 'Indonesia',
  NG: 'Nigeria',
  PH: 'Philippines',
  MX: 'Mexico',
  ES: 'Spain',
  IT: 'Italy',
  PL: 'Poland',
  TR: 'Turkey',
  VN: 'Vietnam',
  TH: 'Thailand',
  MY: 'Malaysia',
  KE: 'Kenya',
  GH: 'Ghana',
  ZA: 'South Africa',
  CN: 'China',
  HK: 'Hong Kong',
  PT: 'Portugal',
  SE: 'Sweden',
  NO: 'Norway',
  DK: 'Denmark',
  FI: 'Finland',
  IE: 'Ireland',
  IL: 'Israel',
  EG: 'Egypt',
  MA: 'Morocco',
  PK: 'Pakistan',
  BD: 'Bangladesh',
  KZ: 'Kazakhstan',
  RO: 'Romania',
  CZ: 'Czech Republic',
  AT: 'Austria',
  BE: 'Belgium',
  CH: 'Switzerland',
  AR: 'Argentina',
  CO: 'Colombia',
  NZ: 'New Zealand',
  KR: 'South Korea',
  TW: 'Taiwan'
}

export function fivesimSlugToIso(slug: string): string | null {
  const key = slug.trim().toLowerCase()
  return FIVESIM_COUNTRY_ISO[key] ?? null
}

export function normalizeCountryIso(codeOrSlug: string): string {
  const raw = codeOrSlug.trim()
  const fromSlug = fivesimSlugToIso(raw)
  if (fromSlug) return fromSlug
  const upper = raw.toUpperCase()
  if (upper === 'UK') return 'GB'
  if (/^[A-Z]{2}$/.test(upper)) return upper
  return upper
}

export function countryFlagEmoji(codeOrSlug: string): string {
  const iso = normalizeCountryIso(codeOrSlug)
  if (iso.length !== 2) return '🌐'
  const base = 0x1f1e6
  return String.fromCodePoint(base + iso.charCodeAt(0) - 65, base + iso.charCodeAt(1) - 65)
}

export function countryFlagUrl(codeOrSlug: string): string {
  const iso = normalizeCountryIso(codeOrSlug).toLowerCase()
  if (iso.length !== 2) return ''
  return `https://hatscripts.github.io/circle-flags/flags/${iso}.svg`
}

export function countryDisplayNameFromCode(codeOrSlug: string): string {
  const iso = normalizeCountryIso(codeOrSlug)
  return ISO_COUNTRY_NAMES[iso] ?? ISO_COUNTRY_NAMES[codeOrSlug.toUpperCase()] ?? codeOrSlug
}

/** @deprecated Prefer CountryFlag component — emoji flags break on Windows in some controls */
export function smsCountryFlag(slug: string): string {
  return countryFlagEmoji(slug)
}
