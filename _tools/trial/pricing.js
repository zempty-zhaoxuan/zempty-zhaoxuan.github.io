// Trial file for testing the pull request panel. It is not part of the site,
// and the branch that carries it is never merged.

// The average of a list of numbers, or 0 for an empty list.
function average(numbers) {
  if (numbers.length === 0) return 0;

  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total += numbers[i];
  }
  return total / numbers.length;
}

// The price after a discount clamped to 0–100% (20 means 20% off).
function applyDiscount(price, percent) {
  percent = Math.min(100, Math.max(0, percent));
  return price - price * (percent / 100);
}

// The total of a cart: [{ price, quantity }], with an optional discount in percent.
function cartTotal(items, percent) {
  var sum = 0;
  for (const item of items) {
    sum += item.price * item.quantity;
  }
  return percent ? applyDiscount(sum, percent) : sum;
}

module.exports = { average, applyDiscount, cartTotal };
