// Skip the cart page and go straight to checkout
// Runs on Shopify cart pages (/cart)

chrome.storage.sync.get(["cartSkipEnabled"], (result) => {
  if (result.cartSkipEnabled !== true) return;

  // Only redirect if we're on a cart page
  if (window.location.pathname === "/cart" || window.location.pathname === "/cart/") {
    window.location.href = window.location.origin + "/checkout";
  }
});
