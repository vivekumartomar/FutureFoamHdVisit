import {
  MESSAGES,
  isCountryCode,
  ROLES,
  SAMPLE_CONDITIONS,
  STOCK_PRODUCTS,
  type Role,
  type SampleCondition,
} from '@hd-visit/shared';
import { invalid } from './errors.js';
export type Input = Record<string, unknown>;
export function object(value: unknown): Input {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('form');
  return value as Input;
}
export function keys(input: Input, allowed: readonly string[]): void {
  for (const key of Object.keys(input)) if (!allowed.includes(key)) invalid(key);
}
export function text(value: unknown, path: string, max: number, required = true): string {
  if (value === undefined || value === null || value === '') {
    if (required) invalid(path, MESSAGES.required);
    return '';
  }
  if (typeof value !== 'string' || value.length > max) invalid(path);
  if (required && !value.trim()) invalid(path, MESSAGES.required);
  return value;
}
export function ids(value: unknown): string[] {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    value.some((id) => typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id))
  )
    invalid('representativeIds');
  const result = value as string[];
  if (new Set(result).size !== result.length) invalid('representativeIds');
  return result;
}

export function userInput(input: Input) {
  keys(input, ['userId', 'userName', 'userLevel', 'country', 'representativeIds']);
  const userId = text(input.userId, 'userId', 50);
  const userName = text(input.userName, 'userName', 100, false);
  const userLevel = text(input.userLevel, 'userLevel', 2) as Role;
  if (!ROLES.includes(userLevel)) invalid('userLevel');
  if (typeof input.country === 'string' && input.country.length > 2)
    invalid('country', MESSAGES.country);
  const country = text(input.country, 'country', 2);
  if (!isCountryCode(country)) invalid('country', MESSAGES.country);
  const representativeIds = ids(input.representativeIds);
  if (userLevel !== 'SM' && representativeIds.length) invalid('representativeIds');
  return {
    userId,
    userIdNormalized: userId.toLowerCase(),
    userName: userName || null,
    userLevel,
    country,
    representativeIds,
  };
}
export function storeInput(input: Input) {
  keys(input, ['storeNumber', 'address', 'city', 'stateCode', 'representativeIds']);
  const storeNumber = text(input.storeNumber, 'storeNumber', 20);
  if (!/^\d{1,20}$/.test(storeNumber)) invalid('storeNumber', MESSAGES.number);
  const address = text(input.address, 'address', 255);
  const city = text(input.city, 'city', 100);
  if (typeof input.stateCode === 'string' && input.stateCode.length > 2)
    invalid('stateCode', MESSAGES.state);
  const stateCode = text(input.stateCode, 'stateCode', 2);
  if (!/^[a-z]{2}$/i.test(stateCode)) invalid('stateCode', MESSAGES.state);
  return { storeNumber, address, city, stateCode, representativeIds: ids(input.representativeIds) };
}
export function decimal(value: unknown, path: string): string {
  if (value === '' || value === null || value === undefined) return '0.00';
  const raw = typeof value === 'number' ? String(value) : value;
  if (typeof raw !== 'string' || !/^-?\d{1,8}(\.\d{1,2})?$/.test(raw)) invalid(path);
  const negative = raw.startsWith('-');
  const [whole = '0', fraction = ''] = raw.replace(/^-/, '').split('.');
  const number = `${whole.replace(/^0+(?=\d)/, '')}.${fraction.padEnd(2, '0')}`;
  return negative && number !== '0.00' ? `-${number}` : number;
}
export function today(timeZone: string, date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function visitInput(input: Input, timeZone: string, role: Role) {
  keys(input, [
    'storeId',
    'visitDate',
    'stockItems',
    'installedProducts',
    'sampleConditions',
    'comments',
  ]);
  const visitDate = text(input.visitDate, 'visitDate', 10);
  const date = new Date(`${visitDate}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(visitDate) ||
    Number.isNaN(date.valueOf()) ||
    date.toISOString().slice(0, 10) !== visitDate
  )
    invalid('visitDate');
  if (visitDate > today(timeZone))
    invalid('visitDate', role === 'A' ? MESSAGES.invalid : MESSAGES.futureDate);
  const installed = object(input.installedProducts ?? {});
  keys(installed, ['lifeProof', 'tempur', 'stepAhead']);
  const conditions = object(input.sampleConditions ?? {});
  keys(conditions, ['deckBoards', 'swingArm']);
  function condition(key: string): SampleCondition {
    const value = conditions[key] ?? 'No';
    if (!SAMPLE_CONDITIONS.includes(value as SampleCondition)) invalid(`sampleConditions.${key}`);
    return value as SampleCondition;
  }
  const rawStock = input.stockItems ?? [];
  if (!Array.isArray(rawStock)) invalid('stockItems');
  const seen = new Set<string>();
  for (const value of rawStock) {
    const item = object(value);
    keys(item, ['productCode', 'inStock', 'price']);
    const code = String(item.productCode);
    if (!STOCK_PRODUCTS.some((p) => p.code === code) || seen.has(code)) invalid('stockItems');
    if (item.inStock !== undefined && typeof item.inStock !== 'boolean') invalid('stockItems');
    seen.add(code);
  }
  const stockItems = STOCK_PRODUCTS.map(({ code }) => {
    const item = rawStock.find((item) => object(item).productCode === code) as Input | undefined;
    return {
      productCode: code,
      inStock: (item?.inStock as boolean | undefined) ?? false,
      price: decimal(item?.price, `stockItems.${code}.price`),
    };
  });
  return {
    visitDate: date,
    stockItems,
    lifeProof: decimal(installed.lifeProof, 'installedProducts.lifeProof'),
    tempur: decimal(installed.tempur, 'installedProducts.tempur'),
    stepAhead: decimal(installed.stepAhead, 'installedProducts.stepAhead'),
    deckBoards: condition('deckBoards'),
    swingArm: condition('swingArm'),
    comments: text(input.comments, 'comments', 500, false),
  };
}
