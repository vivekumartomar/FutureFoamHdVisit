export const ROLES = ['A', 'SR', 'SM'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  A: 'Administrator',
  SM: 'Sales Manager',
  SR: 'Sales Representative',
};
export const STOCK_PRODUCTS = [
  { code: 'CONTRACTOR', label: 'Contractor' },
  { code: 'CONTRACTOR6', label: 'Contractor6' },
  { code: 'CONTRACTOR8', label: 'Contractor8' },
  { code: 'STEP_AHEAD', label: 'Step Ahead' },
  { code: 'AREA_RUG_PAD', label: 'Area Rug Pad' },
  { code: 'BULK_FOAM', label: 'Bulk Foam' },
] as const;
export type ProductCode = (typeof STOCK_PRODUCTS)[number]['code'];
export const SAMPLE_CONDITIONS = ['No', 'Yes', 'Broken'] as const;
export type SampleCondition = (typeof SAMPLE_CONDITIONS)[number];
export interface CurrentUser {
  id: string;
  userId: string;
  userName: string | null;
  userLevel: Role;
}
export interface UserDto extends CurrentUser {
  country: string;
  representativeIds: string[];
}
export interface StoreDto {
  id: string;
  storeNumber: string;
  address: string;
  city: string;
  stateCode: string;
  representativeIds?: string[];
}
export interface StockItem {
  productCode: ProductCode;
  inStock: boolean;
  price: string;
}
export interface VisitDto {
  id: string;
  storeId: string;
  visitDate: string;
  store: { storeNumber: string; city: string; stateCode: string; address: string };
  salesRep: string;
  stockItems: StockItem[];
  installedProducts: { lifeProof: string; tempur: string; stepAhead: string };
  sampleConditions: { deckBoards: SampleCondition; swingArm: SampleCondition };
  comments: string;
  imageCount: number;
}
export interface ImageDto {
  id: string;
  visitId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}
export interface RepresentativeChoice {
  id: string;
  label: string;
}
export const MESSAGES = {
  required: 'This field is required.',
  loginFailed: 'Authentication: Login failed',
  logout: 'Are you sure want to logout?',
  noMatches: 'No matching records found.',
  number: 'Please enter a valid number',
  state: 'The maximum length for this field is 2. Numbers and special characters are not allowed.',
  storeAdded: 'Store has been added successfully.',
  saved: 'Changes have been saved successfully.',
  noVisits: 'No data available.',
  deleteStore: 'Are you sure you want to delete the store?',
  deleted: 'The record has been deleted successfully.',
  invalid: 'Please enter a valid value.',
  visitAdded: 'Store visit Added successfully.',
  deleteImage: 'Are you sure you want to delete this image?',
  imageDeleted: 'Image has been deleted successfully.',
  imageRequired: 'Please select an image file.',
  imageAdded: 'Image added successfully.',
  deleteVisit: 'Are you sure you want to delete the store visit?',
  country: 'Please enter valid Country Code in caps.',
  userExists: 'User ID already exists.',
  userAdded: 'User has been added successfully.',
  deleteUser: 'Are you sure you want to delete the user?',
  userDeleted: 'User has been deleted successfully.',
  futureDate: 'Please select today or an earlier date.',
} as const;
export function emptyStockItems(): StockItem[] {
  return STOCK_PRODUCTS.map(({ code }) => ({ productCode: code, inStock: false, price: '0.00' }));
}

const COUNTRY_CODES = new Set(
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(
    ' ',
  ),
);
export function isCountryCode(value: string): boolean {
  return COUNTRY_CODES.has(value);
}
