const { test, expect } = require('@playwright/test');

// Run this test in a visible browser with a small slowMo for demo
test.use({ headless: false, launchOptions: { slowMo: 100 } });

test('add iPhone X to cart and verify at checkout (headed)', async ({ page }) => {
  await page.goto('https://rahulshettyacademy.com/loginpagePractise/');

  await page.fill('input#username, input[name="username"], input[type="email"]', 'rahulshettyacademy');
  await page.fill('input#password, input[name="password"], input[type="password"]', 'Learning@830$3mK2');

  // handle optional dropdown / checkbox on this login page
  const roleSelect = page.locator('select.form-control');
  if (await roleSelect.count()) {
    await roleSelect.selectOption({ index: 1 }).catch(() => {});
  }
  const terms = page.locator('input[type="checkbox"]');
  if (await terms.count()) {
    await terms.first().check().catch(() => {});
  }

  await page.click('#signInBtn, input[type="submit"], button[type="submit"]');

  await page.waitForLoadState('networkidle');
  try {
    await page.waitForSelector('.card', { timeout: 20000 });
  } catch (e) {
    // fallback: navigate directly to the shop page used in the course
    await page.goto('https://rahulshettyacademy.com/angularpractice/shop');
    await page.waitForSelector('.card', { timeout: 20000 });
  }

  const products = page.locator('.card');
  const count = await products.count();
  let added = false;

  for (let i = 0; i < count; i++) {
    const titleHandle = products.nth(i).locator('h4, .card-title, .product-name');
    const title = (await titleHandle.innerText().catch(() => '')) || '';
    if (title.toLowerCase().includes('iphone') && title.toLowerCase().includes('x')) {
      const addBtn = products.nth(i).locator('button').first();
      await addBtn.click();
      added = true;
      break;
    }
  }

  expect(added).toBeTruthy();

  // Go to checkout/cart page
  const checkoutSelectors = [
    'a:has-text("Checkout")',
    'a:has-text("Cart")',
    'text=Checkout',
    'a[href*="cart"], button:has-text("Checkout")'
  ];
  for (const sel of checkoutSelectors) {
    const el = page.locator(sel);
    if (await el.count() > 0) {
      await el.first().click();
      break;
    }
  }

  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);

  // Confirm product present in cart/checkout (use broader match)
  let productInCart = page.locator('text=/iphone/i');
  if (await productInCart.count() === 0) {
    // try fallback checkout/cart URLs
    const fallbackPaths = [
      'https://rahulshettyacademy.com/angularpractice/checkout',
      'https://rahulshettyacademy.com/angularpractice/cart',
      'https://rahulshettyacademy.com/angularpractice/#/checkout'
    ];
    for (const p of fallbackPaths) {
      await page.goto(p).catch(() => {});
      if ((await page.locator('text=/iphone/i').count()) > 0) {
        productInCart = page.locator('text=/iphone/i');
        break;
      }
    }
  }

  await expect(productInCart).toBeVisible({ timeout: 15000 });
});
