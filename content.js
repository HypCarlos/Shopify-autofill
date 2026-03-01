// Track whether we've already filled to prevent infinite loops
let hasFilled = false;
let filling = false;

// Some Shopify stores use different selectors, so we have fallbacks
const FALLBACK_SELECTORS = {
  email: [
    "#email",
    "#checkout_email",
    'input[name="checkout[email]"]',
    'input[autocomplete="email"]',
    'input[type="email"]',
  ],
  firstName: [
    'input[autocomplete="given-name"]',
    'input[placeholder="First name"]',
    "#checkout_shipping_address_first_name",
    'input[name="checkout[shipping_address][first_name]"]',
    'input[name="firstName"]',
  ],
  lastName: [
    'input[autocomplete="family-name"]',
    'input[placeholder="Last name"]',
    "#checkout_shipping_address_last_name",
    'input[name="checkout[shipping_address][last_name]"]',
    'input[name="lastName"]',
  ],
  address: [
    'input[autocomplete="address-line1"]',
    'input[placeholder="Address"]',
    "#shipping-address1",
    "#checkout_shipping_address_address1",
    'input[name="checkout[shipping_address][address1]"]',
  ],
  apartment: [
    'input[autocomplete="address-line2"]',
    'input[placeholder*="Apartment"]',
    'input[placeholder*="apartment"]',
    'input[placeholder*="apt"]',
    'input[placeholder*="Apt"]',
    'input[placeholder*="unit"]',
    'input[placeholder*="suite"]',
    "#checkout_shipping_address_address2",
    'input[name="checkout[shipping_address][address2]"]',
  ],
  city: [
    'input[autocomplete="address-level2"]',
    'input[placeholder="City"]',
    "#checkout_shipping_address_city",
    'input[name="checkout[shipping_address][city]"]',
  ],
  zip: [
    'input[autocomplete="postal-code"]',
    'input[placeholder*="ZIP"]',
    'input[placeholder*="zip"]',
    'input[placeholder*="postal"]',
    'input[placeholder*="Postal"]',
    "#checkout_shipping_address_zip",
    'input[name="checkout[shipping_address][zip]"]',
  ],
  phone: [
    'input[autocomplete="tel"]',
    'input[type="tel"]',
    "#checkout_shipping_address_phone",
    'input[name="checkout[shipping_address][phone]"]',
  ],
  cardNum: [
    'input[id="number"]',
    'input[placeholder="Card number"]',
    'input[autocomplete="cc-number"]',
  ],
  cardExp: [
    'input[id="expiry"]',
    'input[placeholder="Expiration date (MM / YY)"]',
    'input[autocomplete="cc-exp"]',
  ],
  cardCvv: [
    'input[id="verification_value"]',
    'input[placeholder="Security code"]',
    'input[autocomplete="cc-csc"]',
  ],
  cardName: [
    'input[id="name"]',
    'input[placeholder="Name on card"]',
    'input[autocomplete="cc-name"]',
  ],
};

function findField(fieldName) {
  const selectors = FALLBACK_SELECTORS[fieldName] || [];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) return el;
  }
  return null;
}

function setNativeValue(el, value) {
  // Skip if field already has the correct value
  if (el.value === value) return;

  // React/Shopify inputs need native setter to trigger state updates
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  ).set;
  nativeInputValueSetter.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function selectState(stateValue) {
  if (!stateValue) return;
  const selectors = [
    'select[name="checkout[shipping_address][province]"]',
    'select[autocomplete="address-level1"]',
    'select[name="zone"]',
    "#Select1",
    'select[id*="province"]',
    'select[id*="state"]',
    'select[id*="Select"]',
  ];

  let selectEl = null;
  for (const sel of selectors) {
    selectEl = document.querySelector(sel);
    if (selectEl) break;
  }
  if (!selectEl) return;

  const lowerVal = stateValue.toLowerCase();
  for (const option of selectEl.options) {
    if (
      option.text.toLowerCase() === lowerVal ||
      option.value.toLowerCase() === lowerVal ||
      option.text.toLowerCase().includes(lowerVal) ||
      option.value.toLowerCase().includes(lowerVal)
    ) {
      if (selectEl.value !== option.value) {
        selectEl.value = option.value;
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
      break;
    }
  }
}

function selectCountry(countryValue) {
  if (!countryValue) return;
  const selectors = [
    'select[name="checkout[shipping_address][country]"]',
    'select[name="countryCode"]',
    'select[autocomplete="country"]',
    "#Select0",
    'select[id*="country"]',
    'select[id*="Country"]',
  ];

  let selectEl = null;
  for (const sel of selectors) {
    selectEl = document.querySelector(sel);
    if (selectEl) break;
  }
  if (!selectEl) return;

  const lowerVal = countryValue.toLowerCase();
  for (const option of selectEl.options) {
    if (
      option.text.toLowerCase() === lowerVal ||
      option.value.toLowerCase() === lowerVal ||
      option.text.toLowerCase().includes(lowerVal)
    ) {
      if (selectEl.value !== option.value) {
        selectEl.value = option.value;
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
      break;
    }
  }
}

function fillForm(data) {
  if (filling) return;
  filling = true;

  // Disconnect observer before making changes to prevent re-triggers
  if (observer) observer.disconnect();

  // Fill country first (may affect state dropdown)
  if (data.country) {
    selectCountry(data.country);
  }

  // Small delay to let country selection load state options
  setTimeout(() => {
    // Fill text fields
    for (const [key, value] of Object.entries(data)) {
      if (!value || key === "country" || key === "state") continue;
      const el = findField(key);
      if (el) {
        setNativeValue(el, value);
      }
    }

    // Fill state dropdown
    if (data.state) {
      selectState(data.state);
    }

    hasFilled = true;
    filling = false;
  }, 500);
}

function tryFill() {
  if (hasFilled || filling) return;

  chrome.storage.sync.get(["autofillData", "autofillEnabled"], (result) => {
    if (result.autofillEnabled === false) return;
    if (!result.autofillData) return;

    // Check that at least one field exists on the page before filling
    const hasFields =
      findField("email") || findField("firstName") || findField("address") ||
      findField("cardNum") || findField("cardName");
    if (!hasFields) return;

    fillForm(result.autofillData);
  });
}

// Run on page load with a couple retries for dynamic content
tryFill();
setTimeout(tryFill, 1500);
setTimeout(tryFill, 3500);

// Watch for DOM changes only until we fill once
let observer = new MutationObserver(() => {
  if (hasFilled || filling) {
    observer.disconnect();
    return;
  }
  tryFill();
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});

// Safety: stop observing after 8 seconds no matter what
setTimeout(() => observer.disconnect(), 8000);
