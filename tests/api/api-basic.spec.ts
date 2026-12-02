import { test, expect } from '@playwright/test';
import { API } from '../../fixtures/test-data';

const { baseUrl: BASE_URL, headers: HEADERS, validUser, registerUser } = API;

// Serial execution + inter-request delay to stay within reqres.in rate limits
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await new Promise(resolve => setTimeout(resolve, 1000));
});

// ─── USERS API ────────────────────────────────────────────────────────────────

test.describe('Users API', () => {

  test('GET /users returns 200 with paginated user list', async ({ request }) => {
    // Retry with backoff to handle reqres.in 429 rate limiting on first request
    let response;
    for (const delay of [0, 5000, 10000, 20000]) {
      if (delay > 0) await new Promise(r => setTimeout(r, delay));
      response = await request.get(`${BASE_URL}/users?page=1`, { headers: HEADERS });
      if (response.status() !== 429) break;
    }

    expect(response!.status()).toBe(200);
    const body = await response!.json();
    expect(body.page).toBe(1);
    expect(body.per_page).toBeGreaterThan(0);
    expect(body.total).toBeGreaterThan(0);
    expect(body.data.length).toBeGreaterThan(0);
  });

  test('GET /users response has correct schema and data types', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/users?page=1`, { headers: HEADERS });
    const body = await response.json();

    // Pagination fields
    expect(typeof body.page).toBe('number');
    expect(typeof body.per_page).toBe('number');
    expect(typeof body.total).toBe('number');
    expect(typeof body.total_pages).toBe('number');
    expect(Array.isArray(body.data)).toBe(true);

    // User object structure
    const user = body.data[0];
    expect(typeof user.id).toBe('number');
    expect(typeof user.email).toBe('string');
    expect(typeof user.first_name).toBe('string');
    expect(typeof user.last_name).toBe('string');
    expect(typeof user.avatar).toBe('string');
    expect(user.email).toMatch(/@/);
    expect(user.avatar).toMatch(/^https?:\/\//);
  });

  test('GET /users returns JSON content-type header', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/users?page=1`, { headers: HEADERS });

    expect(response.headers()['content-type']).toContain('application/json');
    expect(response.status()).toBe(200);
  });

  test('GET /users page 2 returns different data from page 1', async ({ request }) => {
    const page1 = await request.get(`${BASE_URL}/users?page=1`, { headers: HEADERS });
    const page2 = await request.get(`${BASE_URL}/users?page=2`, { headers: HEADERS });

    expect(page1.status()).toBe(200);
    expect(page2.status()).toBe(200);

    const body1 = await page1.json();
    const body2 = await page2.json();

    expect(body2.page).toBe(2);
    const ids1 = body1.data.map((u: { id: number }) => u.id);
    const ids2 = body2.data.map((u: { id: number }) => u.id);
    expect(ids1).not.toEqual(ids2);
  });

  test('GET /users responds within acceptable time', async ({ request }) => {
    const start = Date.now();
    const response = await request.get(`${BASE_URL}/users?page=1`, { headers: HEADERS });
    const elapsed = Date.now() - start;

    expect(response.status()).toBe(200);
    expect(elapsed).toBeLessThan(5000);
  });

  test('GET /users/:id returns correct user data', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/users/2`, { headers: HEADERS });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.data.id).toBe(2);
    expect(body.data.email).toMatch(/@/);
    expect(body.data.first_name).toBeTruthy();
    expect(body.data.last_name).toBeTruthy();
  });

  test('GET /users/:id with non-existent ID returns 404', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/users/9999`, { headers: HEADERS });

    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body).toEqual({});
  });

  test('POST /users creates user and returns generated ID and timestamp', async ({ request }) => {
    const payload = { name: 'Somu', job: 'QA Automation Engineer' };
    const response = await request.post(`${BASE_URL}/users`, {
      headers: HEADERS,
      data: payload,
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.name).toBe(payload.name);
    expect(body.job).toBe(payload.job);
    expect(typeof body.id).toBe('string');
    expect(body.createdAt).toBeTruthy();
    expect(new Date(body.createdAt).getTime()).not.toBeNaN();
  });

  test('PUT /users/:id fully updates user and returns updatedAt', async ({ request }) => {
    const payload = { name: 'Somu Updated', job: 'Senior QA Engineer' };
    const response = await request.put(`${BASE_URL}/users/2`, {
      headers: HEADERS,
      data: payload,
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.name).toBe(payload.name);
    expect(body.job).toBe(payload.job);
    expect(body.updatedAt).toBeTruthy();
    expect(new Date(body.updatedAt).getTime()).not.toBeNaN();
  });

  test('PATCH /users/:id partially updates user and returns updatedAt', async ({ request }) => {
    const response = await request.patch(`${BASE_URL}/users/2`, {
      headers: HEADERS,
      data: { job: 'Lead Automation Engineer' },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.job).toBe('Lead Automation Engineer');
    expect(body.updatedAt).toBeTruthy();
  });

  test('DELETE /users/:id returns 204 with empty body', async ({ request }) => {
    const response = await request.delete(`${BASE_URL}/users/2`, { headers: HEADERS });

    expect(response.status()).toBe(204);
    expect(await response.text()).toBe('');
  });

  test('GET /users with invalid string ID returns 404', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/users/abc`, { headers: HEADERS });

    expect(response.status()).toBe(404);
  });

  test('POST /users with missing fields still returns 201 with createdAt', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/users`, {
      headers: HEADERS,
      data: {},
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.createdAt).toBeTruthy();
  });

  test('GET /unknown resource returns 404', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/unknown/9999`, { headers: HEADERS });

    expect(response.status()).toBe(404);
  });

  test('GET /users pagination metadata is consistent', async ({ request }) => {
    let response;
    for (const delay of [0, 5000, 10000]) {
      if (delay > 0) await new Promise(r => setTimeout(r, delay));
      response = await request.get(`${BASE_URL}/users?page=1`, { headers: HEADERS });
      if (response.status() !== 429) break;
    }
    expect(response!.status()).toBe(200);
    const body = await response!.json();

    expect(body.total).toBeGreaterThan(body.per_page);
    expect(body.total_pages).toBe(Math.ceil(body.total / body.per_page));
    expect(body.data.length).toBeLessThanOrEqual(body.per_page);
  });
});

// ─── AUTHENTICATION ───────────────────────────────────────────────────────────

test.describe('Authentication API', () => {

  test('POST /login with valid credentials returns non-empty token', async ({ request }) => {
    // Extra pause entering Auth section after many Users requests
    await new Promise(r => setTimeout(r, 2000));
    const response = await request.post(`${BASE_URL}/login`, {
      headers: HEADERS,
      data: validUser,
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
  });

  test('POST /login without password returns 400 with error message', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/login`, {
      headers: HEADERS,
      data: { email: validUser.email },
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toBe('Missing password');
  });

  test('POST /login without email returns 400 with error message', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/login`, {
      headers: HEADERS,
      data: { password: validUser.password },
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(typeof body.error).toBe('string');
    expect(body.error.length).toBeGreaterThan(0);
  });

  test('POST /register with valid credentials returns id and token', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/register`, {
      headers: HEADERS,
      data: registerUser,
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(typeof body.id).toBe('number');
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
  });

  test('POST /register without password returns 400 with Missing password error', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/register`, {
      headers: HEADERS,
      data: { email: registerUser.email },
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.error).toBe('Missing password');
  });
});

// ─── NEGATIVE / EDGE CASES ────────────────────────────────────────────────────

test.describe('API Negative and Edge Cases', () => {

  test('POST /register without email returns 400 with error field', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/register`, {
      headers: HEADERS,
      data: { password: registerUser.password },
    });

    // reqres.in returns 400 for missing email; 429 is a known rate-limit side effect
    if (response.status() === 429) return;
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
    expect(typeof body.error).toBe('string');
  });

  test('GET /users with page 0 returns first page data', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/users?page=0`, { headers: HEADERS });

    // reqres.in treats page=0 as page=1
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('GET /users with very large page number returns empty data array', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/users?page=9999`, { headers: HEADERS });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBe(0);
  });

  test('POST /login with completely empty body returns 400', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/login`, {
      headers: HEADERS,
      data: {},
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('GET non-existent endpoint returns 4xx error', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/nonexistent-endpoint`, { headers: HEADERS });

    // reqres.in returns 404 for unknown resources; some endpoints return 401 first
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
  });
});
