import { describe, expect, it } from 'vitest';
import { readConfig } from '../src/config.js';
import { parseDatabaseUrl } from '../src/database.js';

describe('server configuration', () => {
  it('defaults to loopback with no database fallback credentials', () => {
    expect(readConfig({})).toMatchObject({
      host: '127.0.0.1',
      port: 3001,
      logLevel: 'info',
      application: { timeZone: 'Asia/Kolkata', secureCookies: false, visitBindingApproved: true },
    });
    expect(readConfig({}).databaseUrl).toBeUndefined();
  });
  it('rejects image storage inside the publicly served web tree', () => {
    expect(() => readConfig({ IMAGE_DIRECTORY: 'apps/web/public/uploads' })).toThrow(
      'outside the web',
    );
  });
  it('requires explicit production storage and enables secure cookies only with HTTPS configuration', () => {
    expect(() =>
      readConfig({ NODE_ENV: 'production', APP_ORIGIN: 'https://app.example.com' }),
    ).toThrow('Production image storage');
    expect(
      readConfig({
        NODE_ENV: 'production',
        APP_ORIGIN: 'https://app.example.com',
        IMAGE_STORAGE_DRIVER: 'local',
        IMAGE_DIRECTORY: '.local/uploads',
      }).application.secureCookies,
    ).toBe(true);
  });
  it.each(['0', '-1', '65536', '3.5', 'invalid', ''])('rejects invalid PORT %s', (port) => {
    expect(() => readConfig({ PORT: port })).toThrow('PORT');
  });
  it('decodes encoded connection credentials and keeps identifiers as strings', () => {
    expect(parseDatabaseUrl('mysql://dev%40local:p%23ss@127.0.0.1:3307/hd_visit_dev')).toEqual({
      host: '127.0.0.1',
      port: 3307,
      user: 'dev@local',
      password: 'p#ss',
      database: 'hd_visit_dev',
    });
  });
  it.each([
    'not-a-url',
    'postgres://dev:secret@localhost/db',
    'mysql://dev:secret@localhost/',
    'mysql://dev:secret@localhost/db?ssl=true',
  ])('rejects unsupported configuration without echoing secrets', (url) => {
    expect(() => parseDatabaseUrl(url)).toThrow('DATABASE_URL must be');
    try {
      parseDatabaseUrl(url);
    } catch (error) {
      expect(String(error)).not.toContain('secret');
    }
  });
});
