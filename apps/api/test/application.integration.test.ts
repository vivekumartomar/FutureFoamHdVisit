import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { createTestApplication, testPassword } from '../../../test-support/database.js';
import { STOCK_PRODUCTS } from '@hd-visit/shared';
import { sessionCookie } from '../src/auth/sessions.js';
const suite = process.env.HD_VISIT_INTEGRATION === '1' ? describe : describe.skip;
suite('MySQL application integration', () => {
  let fixture: Awaited<ReturnType<typeof createTestApplication>>;
  const contexts: Record<string, { cookie: string; csrf: string }> = {};
  async function login(userId: string) {
    const response = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        userId: fixture.loginIds[userId as keyof typeof fixture.loginIds] ?? userId,
        password: testPassword,
      },
    });
    expect(response.statusCode).toBe(200);
    return {
      cookie: `${sessionCookie}=${response.cookies.find((c) => c.name === sessionCookie)!.value}`,
      csrf: response.json().data.csrfToken as string,
    };
  }
  function headers(role: string) {
    const context = contexts[role]!;
    return { cookie: context.cookie, 'x-csrf-token': context.csrf };
  }
  beforeAll(async () => {
    fixture = await createTestApplication();
    for (const role of ['admin', 'manager', 'rep', 'other']) contexts[role] = await login(role);
  }, 30000);
  afterAll(async () => {
    await fixture?.close();
  }, 15000);
  it('rejects wrong credentials and unauthenticated requests', async () => {
    const bad = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { userId: 'unknown', password: 'bad' },
    });
    expect(bad.statusCode).toBe(401);
    expect(bad.json().error.message).toBe('Authentication: Login failed');
    expect((await fixture.app.inject('/api/v1/stores')).statusCode).toBe(401);
  });
  it('requires CSRF and rejects forged origins before mutation', async () => {
    const request = {
      method: 'POST' as const,
      url: '/api/v1/stores',
      payload: { storeNumber: '1', address: 'A', city: 'B', stateCode: 'IL' },
    };
    expect(
      (await fixture.app.inject({ ...request, headers: { cookie: contexts.admin!.cookie } }))
        .statusCode,
    ).toBe(403);
    expect(
      (
        await fixture.app.inject({
          ...request,
          headers: { ...headers('admin'), origin: 'https://untrusted.example' },
        })
      ).statusCode,
    ).toBe(403);
  });
  it('enforces admin-only users and SR-only picker choices', async () => {
    for (const role of ['rep', 'manager'])
      expect(
        (await fixture.app.inject({ url: '/api/v1/users', headers: headers(role) })).statusCode,
      ).toBe(403);
    const list = await fixture.app.inject({
      url: '/api/v1/lookups/store-representatives',
      headers: headers('rep'),
    });
    expect(list.statusCode).toBe(200);
    expect(list.json().data).toHaveLength(2);
    const created = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/users',
      headers: headers('admin'),
      payload: {
        userId: fixture.prefix + 'NewManager',
        userLevel: 'SM',
        country: 'IN',
        representativeIds: [fixture.users.other],
      },
    });
    expect(created.statusCode).toBe(201);
    expect(created.json().data.representativeIds).toEqual([fixture.users.other]);
    const duplicate = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/users',
      headers: headers('admin'),
      payload: { userId: fixture.prefix + 'newmanager', userLevel: 'SM', country: 'IN' },
    });
    expect(duplicate.statusCode).toBe(409);
  });
  it('filters store reads and writes by direct/reporting/creator/unassigned visibility', async () => {
    const stores = [];
    for (const [number, role, reps] of [
      ['0101', 'admin', [fixture.users.rep]],
      ['0102', 'admin', [fixture.users.other]],
      ['0103', 'admin', []],
      ['0104', 'manager', [fixture.users.other]],
    ] as const) {
      const result = await fixture.app.inject({
        method: 'POST',
        url: '/api/v1/stores',
        headers: headers(role),
        payload: {
          storeNumber: number,
          address: 'Address',
          city: 'City',
          stateCode: 'IL',
          representativeIds: reps,
        },
      });
      expect(result.statusCode).toBe(201);
      stores.push(result.json().data);
    }
    const repList = await fixture.app.inject({ url: '/api/v1/stores', headers: headers('rep') });
    expect(
      repList
        .json()
        .data.map((s: { storeNumber: string }) => s.storeNumber)
        .sort(),
    ).toEqual(['0101', '0103']);
    const managerList = await fixture.app.inject({
      url: '/api/v1/stores',
      headers: headers('manager'),
    });
    expect(
      managerList
        .json()
        .data.map((s: { storeNumber: string }) => s.storeNumber)
        .sort(),
    ).toEqual(['0101', '0103', '0104']);
    expect(managerList.json().data.every((s: object) => !('representativeIds' in s))).toBe(true);
    expect(
      (
        await fixture.app.inject({
          url: `/api/v1/stores/${stores[1]!.id}`,
          headers: headers('rep'),
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await fixture.app.inject({
          method: 'PATCH',
          url: `/api/v1/stores/${stores[0]!.id}`,
          headers: headers('manager'),
          payload: { representativeIds: [] },
        })
      ).statusCode,
    ).toBe(403);
  });
  it('handles store duplicates, search/reset and selected-record editing without numeric identifier coercion', async () => {
    const store = await fixture.db.store.findUniqueOrThrow({ where: { storeNumber: '0101' } });
    const duplicate = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/stores',
      headers: headers('admin'),
      payload: { storeNumber: '0101', address: 'Duplicate', city: 'Pune', stateCode: 'MH' },
    });
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json().error.message).toBe('Store already exists with number 0101.');
    const updated = await fixture.app.inject({
      method: 'PATCH',
      url: `/api/v1/stores/${store.id}`,
      headers: headers('admin'),
      payload: { city: 'Pune' },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().data.storeNumber).toBe('0101');
    const filtered = await fixture.app.inject({
      url: '/api/v1/stores?search=pune',
      headers: headers('rep'),
    });
    expect(filtered.json().data.map((s: { id: string }) => s.id)).toEqual([store.id]);
    const reset = await fixture.app.inject({ url: '/api/v1/stores', headers: headers('rep') });
    expect(reset.json().data).toHaveLength(2);
    const user = await fixture.db.user.findUniqueOrThrow({
      where: { userIdNormalized: fixture.prefix + 'newmanager' },
    });
    const edited = await fixture.app.inject({
      method: 'PATCH',
      url: `/api/v1/users/${user.id}`,
      headers: headers('admin'),
      payload: { userName: 'Edited Manager' },
    });
    expect(edited.statusCode).toBe(200);
    expect(edited.json().data.userName).toBe('Edited Manager');
  });
  it('creates six exact stock items with defaults, validates dates and preserves visit store binding', async () => {
    const store = await fixture.db.store.findUniqueOrThrow({ where: { storeNumber: '0101' } });
    const result = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/visits',
      headers: headers('rep'),
      payload: { storeId: store.id, visitDate: '2020-01-01' },
    });
    expect(result.statusCode).toBe(201);
    const visit = result.json().data;
    expect(visit.visitDate).toBe('2020-01-01');
    expect(visit.stockItems).toHaveLength(6);
    expect(
      visit.stockItems.every(
        (s: { price: string; inStock: boolean }) => s.price === '0.00' && !s.inStock,
      ),
    ).toBe(true);
    expect(visit.salesRep).toBe('Test Rep');
    await fixture.app.inject({
      method: 'PATCH',
      url: `/api/v1/visits/${visit.id}`,
      headers: headers('rep'),
      payload: {
        installedProducts: { tempur: '2.50' },
        sampleConditions: { deckBoards: 'Broken' },
      },
    });
    const edit = await fixture.app.inject({
      method: 'PATCH',
      url: `/api/v1/visits/${visit.id}`,
      headers: headers('rep'),
      payload: {
        comments: 'Updated',
        installedProducts: { lifeProof: '12.30' },
        sampleConditions: { swingArm: 'Yes' },
      },
    });
    expect(edit.statusCode).toBe(200);
    expect(edit.json().data.installedProducts.lifeProof).toBe('12.30');
    expect(edit.json().data.installedProducts.tempur).toBe('2.50');
    expect(edit.json().data.sampleConditions).toEqual({ deckBoards: 'Broken', swingArm: 'Yes' });
    expect(
      (
        await fixture.app.inject({
          method: 'PATCH',
          url: `/api/v1/visits/${visit.id}`,
          headers: headers('rep'),
          payload: { stockItems: [{ productCode: 'CONTRACTOR', price: '4.00', inStock: true }] },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await fixture.app.inject({
          method: 'PATCH',
          url: `/api/v1/visits/${visit.id}`,
          headers: headers('rep'),
          payload: { storeId: store.id },
        })
      ).statusCode,
    ).toBe(400);
    const future = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/visits',
      headers: headers('rep'),
      payload: { storeId: store.id, visitDate: '2999-01-01' },
    });
    expect(future.statusCode).toBe(400);
    expect(await fixture.db.stockProduct.count()).toBe(STOCK_PRODUCTS.length);
  });
  it('uploads signature-verified images, protects bytes and deletes only the selected image', async () => {
    const visit = await fixture.db.visit.findFirstOrThrow();
    const boundary = 'hd-test-boundary';
    const upload = (name: string, data: Buffer) =>
      fixture.app.inject({
        method: 'POST',
        url: `/api/v1/visits/${visit.id}/images`,
        headers: { ...headers('rep'), 'content-type': `multipart/form-data; boundary=${boundary}` },
        payload: Buffer.concat([
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: image/png\r\n\r\n`,
          ),
          data,
          Buffer.from(`\r\n--${boundary}--\r\n`),
        ]),
      });
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
      'base64',
    );
    const image = await upload('test.png', png);
    expect(image.statusCode).toBe(201);
    const id = image.json().data.id;
    const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64');
    const bmp = Buffer.alloc(58);
    bmp.write('BM');
    bmp.writeUInt32LE(58, 2);
    bmp.writeUInt32LE(54, 10);
    bmp.writeUInt32LE(40, 14);
    bmp.writeInt32LE(1, 18);
    bmp.writeInt32LE(1, 22);
    bmp.writeUInt16LE(1, 26);
    bmp.writeUInt16LE(24, 28);
    bmp.writeUInt32LE(4, 34);
    for (const [name, buffer, mime] of [
      ['one.gif', gif, 'image/gif'],
      ['one.bmp', bmp, 'image/bmp'],
    ] as const) {
      const extra = await upload(name, buffer);
      expect(extra.statusCode).toBe(201);
      expect(extra.json().data.mimeType).toBe(mime);
      await fixture.app.inject({
        method: 'DELETE',
        url: `/api/v1/visits/${visit.id}/images/${extra.json().data.id}`,
        headers: headers('rep'),
      });
    }
    expect((await upload('forged.png', gif)).statusCode).toBe(415);

    expect((await upload('fake.png', Buffer.from('not an image'))).statusCode).toBe(415);
    expect((await upload('large.png', Buffer.alloc(10_000_001))).statusCode).toBe(413);
    expect(
      (
        await fixture.app.inject({
          url: `/api/v1/visits/${visit.id}/images/${id}`,
          headers: headers('other'),
        })
      ).statusCode,
    ).toBe(404);
    const bytes = await fixture.app.inject({
      url: `/api/v1/visits/${visit.id}/images/${id}`,
      headers: headers('rep'),
    });
    expect(bytes.statusCode).toBe(200);
    expect(bytes.rawPayload).toEqual(png);
    expect(
      (
        await fixture.app.inject({
          method: 'DELETE',
          url: `/api/v1/visits/${visit.id}/images/${id}`,
          headers: headers('rep'),
        })
      ).statusCode,
    ).toBe(200);
    expect(await fixture.db.visitImage.count()).toBe(0);
  });
  it('logs out by revoking the server session rather than only clearing UI state', async () => {
    const fresh = await login('admin');
    const response = await fixture.app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { cookie: fresh.cookie, 'x-csrf-token': fresh.csrf },
    });
    expect(response.statusCode).toBe(200);
    expect(
      (await fixture.app.inject({ url: '/api/v1/auth/me', headers: { cookie: fresh.cookie } }))
        .statusCode,
    ).toBe(401);
  });
  it('expires sessions server-side and limits repeated login attempts', async () => {
    const context = await login('other');
    await fixture.db.session.updateMany({
      where: { userId: fixture.users.other },
      data: { expiresAt: new Date(0) },
    });
    expect(
      (await fixture.app.inject({ url: '/api/v1/auth/me', headers: { cookie: context.cookie } }))
        .statusCode,
    ).toBe(401);
    let limited = false;
    for (let attempt = 0; attempt < 12; attempt++) {
      const response = await fixture.app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {},
      });
      if (response.statusCode === 429) {
        limited = true;
        expect(response.json().error.code).toBe('RATE_LIMITED');
        break;
      }
    }
    expect(limited).toBe(true);
  });
});
