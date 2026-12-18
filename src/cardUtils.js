/** "Index Card.json" → "Index Card" */
export function formatDesignName(name) {
  return name.replace(/\.json$/, "");
}

export function nextCardIndex(current, total) {
  return (current + 1) % total;
}

export function prevCardIndex(current, total) {
  return (current - 1 + total) % total;
}
