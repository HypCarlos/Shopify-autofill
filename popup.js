const FIELDS = [
  "email",
  "firstName",
  "lastName",
  "address",
  "apartment",
  "city",
  "state",
  "zip",
  "country",
  "phone",
  "cardNum",
  "cardExp",
  "cardCvv",
  "cardName",
];

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("enabled-toggle");
  const cartSkipToggle = document.getElementById("cart-skip-toggle");
  const statusBar = document.getElementById("status-bar");
  const form = document.getElementById("info-form");
  const saveMsg = document.getElementById("save-msg");

  // Load saved data
  chrome.storage.sync.get(["autofillData", "autofillEnabled", "cartSkipEnabled"], (result) => {
    const enabled = result.autofillEnabled !== false; // default true
    toggle.checked = enabled;
    updateStatus(enabled);

    cartSkipToggle.checked = result.cartSkipEnabled === true; // default off

    if (result.autofillData) {
      for (const field of FIELDS) {
        const el = document.getElementById(field);
        if (el && result.autofillData[field]) {
          el.value = result.autofillData[field];
        }
      }
    }
  });

  // Toggle handler
  toggle.addEventListener("change", () => {
    const enabled = toggle.checked;
    chrome.storage.sync.set({ autofillEnabled: enabled });
    updateStatus(enabled);
  });

  // Cart skip toggle handler
  cartSkipToggle.addEventListener("change", () => {
    chrome.storage.sync.set({ cartSkipEnabled: cartSkipToggle.checked });
  });

  function updateStatus(enabled) {
    statusBar.textContent = enabled ? "Enabled" : "Disabled";
    statusBar.className = "status " + (enabled ? "on" : "off");
  }

  // Save form
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {};
    for (const field of FIELDS) {
      data[field] = document.getElementById(field).value.trim();
    }
    chrome.storage.sync.set({ autofillData: data }, () => {
      saveMsg.classList.remove("hidden");
      setTimeout(() => saveMsg.classList.add("hidden"), 1500);
    });
  });
});
