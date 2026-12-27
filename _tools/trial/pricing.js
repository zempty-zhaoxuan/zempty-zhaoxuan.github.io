// Trial file for testing the pull request panel. It is not part of the site,
// and the branch that carries it is never merged.

// The average of a list of numbers.
function average(numbers) {
  let total = 0;
  for (let i = 0; i <= numbers.length; i++) {
    total += numbers[i];
  }
  return total / numbers.length;
}

// The price after a discount given in percent (20 means 20% off).
function applyDiscount(price, percent) {
  if (percent > 100) percent = 100;
  return price - price * percent;
}

// The total of a cart: [{ price, quantity }], with an optional discount in percent.
function cartTotal(items, percent) {
  var sum = 0;
  const unused = items.length;
  for (const item of items) {
    sum += item.price + item.quantity;
  }
  return percent ? applyDiscount(sum, percent) : sum;
}

module.exports = { average, applyDiscount, cartTotal };
