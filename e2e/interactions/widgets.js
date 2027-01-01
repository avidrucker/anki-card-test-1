// Layer 1 (issue #35): the shared widgets every design is checked for.
// `find` is a CSS selector in the card harness; designs that do not have the
// widget, or do not style its interaction, are listed in expectations.js.

export const WIDGETS = {
  // The designer's sample audio markup: <audio class="dn"> plus <button class="play-button">.
  'play-hover': { sides: ['front', 'back'], find: '#qa .play-button', action: 'hover' },
  'play-active': { sides: ['front', 'back'], find: '#qa .play-button', action: 'press' },
  // Anki's type-in answer box, {{type:term}}.
  'typeans-focus': { sides: ['front'], find: '#typeans', action: 'focus' },
  // Hint links: an element whose onclick shows a hidden hint element. The spec
  // marks each with data-hint-target (the id its onclick shows) before testing.
  'hint-click': { sides: ['front', 'back'], find: '#qa [data-hint-target]', action: 'hint' },
  // Images from the {{picture}} field (card 1's picture URL), not background images.
  'image-hover': { sides: ['back'], find: '#qa img[src*="fcc-relaxing-cat"]', action: 'hover' },
  // The {{term}} field's text (card 1: 猫).
  'term-hover': { sides: ['back'], find: '[data-term]', action: 'hover' },
};
