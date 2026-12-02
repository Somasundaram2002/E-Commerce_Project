# E-Commerce QA Framework

A Playwright + TypeScript test automation framework covering UI and API testing, built using the Page Object Model pattern. Designed as a portfolio-quality project demonstrating real QA automation skills.

**UI:** [SauceDemo](https://www.saucedemo.com) | **API:** [ReqRes](https://reqres.in)

---

## Tech Stack

- [Playwright](https://playwright.dev/) — test runner and browser automation
- TypeScript — type-safe test code
- Page Object Model — clean separation of UI interaction and test logic
- Custom Playwright fixtures — reusable page object wiring
- GitHub Actions — CI/CD with separate UI and API jobs
- HTML reporting — built-in Playwright HTML reports

---

## Project Structure

```
ecommerce-qa-framework/
├── fixtures/
│   ├── test.ts                  # Custom fixtures (page objects wired to Playwright)
│   ├── test-data.ts             # Centralised test data (users, products, API config)
│   └── checkout-users.json      # Data-driven checkout test users
├── pages/
│   ├── loginPage.ts
│   ├── InventoryPage.ts
│   ├── CartPage.ts
│   ├── CheckoutPage.ts
│   └── ProductDetailPage.ts
├── tests/
│   ├── example.spec.ts          # Login, Inventory, Product Detail, Cart tests
│   ├── checkout.spec.ts         # Checkout tests (validation, pricing, E2E, data-driven)
│   └── api/
│       └── api-basic.spec.ts    # API tests against reqres.in
├── playwright.config.ts
└── package.json
```

---

## Setup

```bash
npm install
npx playwright install
```

---

## Running Tests

```bash
# Run all tests
npm test

# Run only UI tests (Chromium + Firefox + WebKit)
npm run test:e2e

# Run only API tests
npm run test:api

# Open Playwright UI mode
npm run test:ui

# Run in headed mode
npm run test:headed

# Open last HTML report
npm run report
```

> **Note:** Run API and UI tests separately to avoid reqres.in rate limiting.
> `npm run test:api` first, then `npm run test:e2e`.

---

## Test Coverage

### UI Tests — 36 unique scenarios × 3 browsers = 108 test executions

| Module | Tests | Key Techniques |
|--------|-------|----------------|
| Login | 7 | Positive, negative, boundary, error message validation |
| Inventory | 8 | Product display, image validation, sorting correctness |
| Product Detail | 3 | Navigation, data validation, cart interaction |
| Cart | 6 | State validation, multi-item, removal, navigation |
| Checkout — Validation | 5 | Required field validation, cancel navigation |
| Checkout — Overview | 2 | Price calculation, subtotal + tax = total |
| Checkout — Multi-Product | 1 | Multi-item E2E, subtotal business rule |
| Checkout — Completion | 2 | Order confirmation, post-order state |
| Checkout — Data-Driven | 2 | Parameterised E2E with JSON test data |

### API Tests — 25 unique scenarios

| Module | Tests | Key Techniques |
|--------|-------|----------------|
| Users CRUD | 15 | GET/POST/PUT/PATCH/DELETE, schema, data types, pagination, headers, response time |
| Authentication | 5 | Login/register success, missing fields, error structure |
| Negative / Edge Cases | 5 | Empty body, boundary page numbers, invalid endpoints, error field validation |

**Total: 36 UI + 25 API = 61 unique test scenarios**
**Total executions: 108 UI (cross-browser) + 25 API = 133**

---

## Testing Techniques Demonstrated

- ✅ Positive testing
- ✅ Negative testing
- ✅ Boundary testing
- ✅ Functional testing
- ✅ End-to-end testing
- ✅ Data-driven testing (JSON-parameterised)
- ✅ Input validation testing
- ✅ State validation
- ✅ Navigation testing
- ✅ API CRUD testing
- ✅ Response schema validation
- ✅ Response data type validation
- ✅ HTTP status code validation
- ✅ Response header validation
- ✅ API response time validation
- ✅ Cross-browser testing (Chromium, Firefox, WebKit)
- ✅ Error handling validation
- ✅ Business rule validation (price = subtotal + tax)

---

## CI/CD

GitHub Actions runs on every push and pull request to `main`/`master`.

API and UI tests run as **separate jobs** to prevent reqres.in rate limiting:

- `api-tests` — runs API suite on Chromium only
- `ui-tests` — runs UI suite across Chromium, Firefox, WebKit

HTML reports are uploaded as artifacts after each run (14-day retention).

---

## Known Limitations

**reqres.in rate limiting:** The free tier enforces a per-IP request rate limit. Running the API suite multiple times in quick succession will trigger HTTP 429 responses. The framework handles this with:
- Serial test execution (`test.describe.configure({ mode: 'serial' })`)
- 1-second inter-request delay (`beforeEach`)
- Exponential backoff retry on the first request

In CI, the separate `api-tests` job runs in isolation, avoiding interference from parallel browser execution. Locally, run `npm run test:api` independently and allow ~2 minutes between repeated runs.
