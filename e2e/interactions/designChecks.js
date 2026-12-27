// Layer 2 (issue #35): checks specific to each design. Each names the rule it
// relies on (`rule`, the rule's selectorText in the design's CSS); the red arm
// removes that one rule and the check must then fail.
//
// Generated on 2026-12-27 from each design's own CSS: for every rule, the
// property it sets was measured with and without the rule, and a check was
// kept only if the value was stable across loads and changed when the rule was
// removed. Preference: interaction rules first, then the term's and the card's
// own styles. Values are Chrome's computed values. The 8 Bit Console picture
// check and the Brutalist HTML play-button check were written by hand.
//
// Fields: side; action ('none' | 'hover' | 'focus' | 'press') performed on the
// first visible match of `on`; then `prop` is read from the first match of
// `target` (and `pseudo`, if given). kind 'palette' counts distinct colours in
// a screenshot of `target` instead.

export const DESIGN_CHECKS = {
  "8 Bit Console": [
    {
      "name": "hovering the picture: the green 4-colour filter is gone and the photo's own colours show",
      "side": "back",
      "kind": "palette",
      "on": ".image-wrapper",
      "target": ".image-wrapper img",
      "rule": ".image-wrapper:hover",
      "expect": {
        "restIsPalette": true,
        "hoverIsPhoto": true
      }
    },
    {
      "name": "focusing #input-container input: #input-container input background-color is rgb(208, 207, 157)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "background-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(208, 207, 157)",
      "on": "#input-container input"
    },
    {
      "name": "hovering .image-wrapper: .image-wrapper filter is url(\"\")",
      "side": "back",
      "action": "hover",
      "target": ".image-wrapper",
      "prop": "filter",
      "rule": ".image-wrapper:hover",
      "expect": "url(\"\")",
      "on": ".image-wrapper"
    },
    {
      "name": "hovering .image-wrapper: .image-wrapper * filter is url(\"\")",
      "side": "back",
      "action": "hover",
      "target": ".image-wrapper *",
      "prop": "filter",
      "rule": ".image-wrapper:hover *",
      "expect": "url(\"\")",
      "on": ".image-wrapper"
    }
  ],
  "Beach Night Poster": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(211, 211, 211)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(211, 211, 211)",
      "on": "#input-container input"
    },
    {
      "name": "at rest: .poster-effect filter is url(\"#poster-effect\")",
      "side": "back",
      "action": "none",
      "target": ".poster-effect",
      "prop": "filter",
      "rule": ".poster-effect",
      "expect": "url(\"#poster-effect\")"
    },
    {
      "name": "at rest: .card color is rgba(255, 255, 255, 0.87)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "color",
      "rule": ".card",
      "expect": "rgba(255, 255, 255, 0.87)"
    }
  ],
  "Blackboard and Chalk": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(237, 237, 237)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(237, 237, 237)",
      "on": "#input-container input"
    },
    {
      "name": "hovering .chalk-filter-hide: .chalk-filter-hide filter is url(\"\")",
      "side": "back",
      "action": "hover",
      "target": ".chalk-filter-hide",
      "prop": "filter",
      "rule": ".chalk-filter-hide:hover",
      "expect": "url(\"\")",
      "on": ".chalk-filter-hide"
    },
    {
      "name": "hovering .top-wrapper: .top-wrapper opacity is 1",
      "side": "back",
      "action": "hover",
      "target": ".top-wrapper",
      "prop": "opacity",
      "rule": ".top-wrapper:hover",
      "expect": "1",
      "on": ".top-wrapper"
    }
  ],
  "Blueprint Theme": [
    {
      "name": "focusing .bp-input-wrap input: .bp-input-wrap input border-bottom-color is rgb(255, 255, 255)",
      "side": "front",
      "action": "focus",
      "target": ".bp-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".bp-input-wrap input:focus",
      "expect": "rgb(255, 255, 255)",
      "on": ".bp-input-wrap input"
    },
    {
      "name": "hovering .white-pencil-effect: .white-pencil-effect filter is brightness(1) grayscale(0)",
      "side": "back",
      "action": "hover",
      "target": ".white-pencil-effect",
      "prop": "filter",
      "rule": ".white-pencil-effect:hover",
      "expect": "brightness(1) grayscale(0)",
      "on": ".white-pencil-effect"
    },
    {
      "name": "hovering .white-pencil-effect: .white-pencil-effect::before opacity is 0",
      "side": "back",
      "action": "hover",
      "target": ".white-pencil-effect",
      "prop": "opacity",
      "rule": ".white-pencil-effect:hover::before",
      "expect": "0",
      "on": ".white-pencil-effect",
      "pseudo": "::before"
    }
  ],
  "Brutalist HTML": [
    {
      "name": "at rest: .card font-family is \"Liberation Serif\", \"DejaVu Serif\", \"Times New Roman\", \"SF Pro Display\", \"Segoe UI\", system-ui, serif",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "font-family",
      "rule": ".card",
      "expect": "\"Liberation Serif\", \"DejaVu Serif\", \"Times New Roman\", \"SF Pro Display\", \"Segoe UI\", system-ui, serif"
    },
    {
      "name": "hovering the play button: it scales to 1.05",
      "side": "front",
      "action": "hover",
      "on": ".grow-custom > .play-button",
      "target": ".grow-custom > .play-button",
      "prop": "transform",
      "rule": ".grow-custom > :hover, .grow-custom > :focus",
      "expect": "matrix(1.05, 0, 0, 1.05, 0, 0)"
    }
  ],
  "Classic Apple": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(0, 0, 0)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(0, 0, 0)",
      "on": "#input-container input"
    },
    {
      "name": "hovering .show-on-hover: .show-on-hover opacity is 1",
      "side": "back",
      "action": "hover",
      "target": ".show-on-hover",
      "prop": "opacity",
      "rule": ".show-on-hover:hover",
      "expect": "1",
      "on": ".show-on-hover"
    },
    {
      "name": "at rest: #input-container input border-bottom-color is rgb(128, 128, 128)",
      "side": "front",
      "action": "none",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input",
      "expect": "rgb(128, 128, 128)"
    }
  ],
  "Code Rain": [
    {
      "name": "hovering .matrix: .matrix::after background-color is rgba(0, 0, 0, 0)",
      "side": "back",
      "action": "hover",
      "target": ".matrix",
      "prop": "background-color",
      "rule": ".matrix:hover::after",
      "expect": "rgba(0, 0, 0, 0)",
      "on": ".matrix",
      "pseudo": "::after"
    },
    {
      "name": "hovering .img-filter: .img-filter filter is brightness(1)",
      "side": "back",
      "action": "hover",
      "target": ".img-filter",
      "prop": "filter",
      "rule": ".img-filter:hover",
      "expect": "brightness(1)",
      "on": ".img-filter"
    },
    {
      "name": "focusing #input-container input: #input-container input outline-color is rgb(0, 255, 0)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "outline-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(0, 255, 0)",
      "on": "#input-container input"
    }
  ],
  "Da Vinci Sketch": [
    {
      "name": "focusing .dv-input-wrap input: .dv-input-wrap input border-bottom-color is rgb(125, 59, 29)",
      "side": "front",
      "action": "focus",
      "target": ".dv-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".dv-input-wrap input:focus",
      "expect": "rgb(125, 59, 29)",
      "on": ".dv-input-wrap input"
    },
    {
      "name": "hovering .pencil-effect: .pencil-effect filter is none",
      "side": "back",
      "action": "hover",
      "target": ".pencil-effect",
      "prop": "filter",
      "rule": ".pencil-effect:hover",
      "expect": "none",
      "on": ".pencil-effect"
    },
    {
      "name": "hovering .pencil-effect: .pencil-effect::before opacity is 0",
      "side": "back",
      "action": "hover",
      "target": ".pencil-effect",
      "prop": "opacity",
      "rule": ".pencil-effect:hover::before",
      "expect": "0",
      "on": ".pencil-effect",
      "pseudo": "::before"
    }
  ],
  "Death Note": [
    {
      "name": "focusing .dn-input-wrap input: .dn-input-wrap input border-bottom-color is rgba(255, 255, 255, 0.55)",
      "side": "front",
      "action": "focus",
      "target": ".dn-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".dn-input-wrap input:focus",
      "expect": "rgba(255, 255, 255, 0.55)",
      "on": ".dn-input-wrap input"
    },
    {
      "name": "at rest: .dn-term font-family is \"Zen Kurenaido\", cursive",
      "side": "back",
      "action": "none",
      "target": ".dn-term",
      "prop": "font-family",
      "rule": ".dn-term",
      "expect": "\"Zen Kurenaido\", cursive"
    },
    {
      "name": "at rest: .card background-color is rgb(10, 10, 10)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(10, 10, 10)"
    }
  ],
  "Full Photo": [
    {
      "name": "focusing .fp-input-wrap input: .fp-input-wrap input background-color is rgba(0, 0, 0, 0.55)",
      "side": "front",
      "action": "focus",
      "target": ".fp-input-wrap input",
      "prop": "background-color",
      "rule": ".fp-input-wrap input:focus",
      "expect": "rgba(0, 0, 0, 0.55)",
      "on": ".fp-input-wrap input"
    },
    {
      "name": "at rest: .noto-serif-jp font-family is \"Noto Serif JP\", serif",
      "side": "back",
      "action": "none",
      "target": ".noto-serif-jp",
      "prop": "font-family",
      "rule": ".noto-serif-jp",
      "expect": "\"Noto Serif JP\", serif"
    },
    {
      "name": "at rest: .card background-color is rgb(0, 0, 0)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(0, 0, 0)"
    }
  ],
  "Full Photo 2": [
    {
      "name": "focusing .fp2-input-wrap input: .fp2-input-wrap input border-bottom-color is rgb(255, 255, 255)",
      "side": "front",
      "action": "focus",
      "target": ".fp2-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".fp2-input-wrap input:focus",
      "expect": "rgb(255, 255, 255)",
      "on": ".fp2-input-wrap input"
    },
    {
      "name": "at rest: .fot-rodin-ub font-family is \"Noto Sans JP\", sans-serif",
      "side": "back",
      "action": "none",
      "target": ".fot-rodin-ub",
      "prop": "font-family",
      "rule": ".fot-rodin-ub",
      "expect": "\"Noto Sans JP\", sans-serif"
    },
    {
      "name": "at rest: .card background-color is rgb(0, 0, 0)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(0, 0, 0)"
    }
  ],
  "Game Menu UI": [
    {
      "name": "hovering .matrix: .matrix::after background-color is rgba(0, 0, 0, 0)",
      "side": "back",
      "action": "hover",
      "target": ".matrix",
      "prop": "background-color",
      "rule": ".matrix:hover::after",
      "expect": "rgba(0, 0, 0, 0)",
      "on": ".matrix",
      "pseudo": "::after"
    },
    {
      "name": "hovering .image-overlay: .image-overlay img filter is saturate(1) contrast(1)",
      "side": "back",
      "action": "hover",
      "target": ".image-overlay img",
      "prop": "filter",
      "rule": ".image-overlay:hover img",
      "expect": "saturate(1) contrast(1)",
      "on": ".image-overlay"
    },
    {
      "name": "focusing .play-button: .play-button::before transform is matrix(1, 0, 0, 1, -40, -10)",
      "side": "front",
      "action": "focus",
      "target": ".play-button",
      "prop": "transform",
      "rule": ".focused-text:focus::before, .play-button:focus::before",
      "expect": "matrix(1, 0, 0, 1, -40, -10)",
      "on": ".play-button",
      "pseudo": "::before"
    }
  ],
  "Glowing Blue Circuits": [
    {
      "name": "hovering .matrix: .matrix::after background-color is rgba(0, 0, 0, 0)",
      "side": "back",
      "action": "hover",
      "target": ".matrix",
      "prop": "background-color",
      "rule": ".matrix:hover::after",
      "expect": "rgba(0, 0, 0, 0)",
      "on": ".matrix",
      "pseudo": "::after"
    },
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(211, 211, 211)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(211, 211, 211)",
      "on": "#input-container input"
    },
    {
      "name": "hovering .image-overlay: .image-overlay img filter is saturate(1) contrast(1)",
      "side": "back",
      "action": "hover",
      "target": ".image-overlay img",
      "prop": "filter",
      "rule": ".image-overlay:hover img",
      "expect": "saturate(1) contrast(1)",
      "on": ".image-overlay"
    }
  ],
  "Halftone Comics": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(230, 57, 70)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(230, 57, 70)",
      "on": "#input-container input"
    },
    {
      "name": "at rest: .halftone-term font-family is Bangers, cursive",
      "side": "back",
      "action": "none",
      "target": ".halftone-term",
      "prop": "font-family",
      "rule": ".halftone-term",
      "expect": "Bangers, cursive"
    },
    {
      "name": "at rest: .card background-color is rgb(255, 236, 61)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(255, 236, 61)"
    }
  ],
  "Hollow Knight Lore Tablet": [
    {
      "name": "focusing .hk-input-wrap input: .hk-input-wrap input background-color is rgba(255, 252, 245, 0.95)",
      "side": "front",
      "action": "focus",
      "target": ".hk-input-wrap input",
      "prop": "background-color",
      "rule": ".hk-input-wrap input:focus",
      "expect": "rgba(255, 252, 245, 0.95)",
      "on": ".hk-input-wrap input"
    },
    {
      "name": "at rest: .hk-term color is rgb(26, 18, 8)",
      "side": "back",
      "action": "none",
      "target": ".hk-term",
      "prop": "color",
      "rule": ".hk-term",
      "expect": "rgb(26, 18, 8)"
    },
    {
      "name": "at rest: .card background-color is rgb(207, 200, 184)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(207, 200, 184)"
    }
  ],
  "Holographic Foil": [
    {
      "name": "focusing .holo-input-wrap input: .holo-input-wrap input border-bottom-color is rgb(240, 208, 96)",
      "side": "front",
      "action": "focus",
      "target": ".holo-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".holo-input-wrap input:focus",
      "expect": "rgb(240, 208, 96)",
      "on": ".holo-input-wrap input"
    },
    {
      "name": "at rest: .holo-term color is rgb(240, 208, 96)",
      "side": "back",
      "action": "none",
      "target": ".holo-term",
      "prop": "color",
      "rule": ".holo-term",
      "expect": "rgb(240, 208, 96)"
    },
    {
      "name": "at rest: .card background-color is rgb(13, 13, 26)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(13, 13, 26)"
    }
  ],
  "Index Card": [
    {
      "name": "hovering .pencil-effect: .pencil-effect filter is brightness(1) grayscale(0)",
      "side": "back",
      "action": "hover",
      "target": ".pencil-effect",
      "prop": "filter",
      "rule": ".pencil-effect:hover",
      "expect": "brightness(1) grayscale(0)",
      "on": ".pencil-effect"
    },
    {
      "name": "hovering .pencil-effect: .pencil-effect::before opacity is 0",
      "side": "back",
      "action": "hover",
      "target": ".pencil-effect",
      "prop": "opacity",
      "rule": ".pencil-effect:hover::before",
      "expect": "0",
      "on": ".pencil-effect",
      "pseudo": "::before"
    },
    {
      "name": "focusing #input-container input: #input-container input outline-color is rgb(51, 51, 51)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "outline-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(51, 51, 51)",
      "on": "#input-container input"
    }
  ],
  "Ink on Ricepaper": [
    {
      "name": "hovering .show-on-hover: .show-on-hover opacity is 1",
      "side": "back",
      "action": "hover",
      "target": ".show-on-hover",
      "prop": "opacity",
      "rule": ".show-on-hover:hover",
      "expect": "1",
      "on": ".show-on-hover"
    },
    {
      "name": "focusing #input-container input: #input-container input outline-color is rgb(0, 0, 0)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "outline-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(0, 0, 0)",
      "on": "#input-container input"
    },
    {
      "name": "at rest: .card background-color is rgb(255, 242, 232)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(255, 242, 232)"
    }
  ],
  "Obon Festival": [
    {
      "name": "focusing .ob-input-wrap input: .ob-input-wrap input border-bottom-color is rgb(232, 146, 10)",
      "side": "front",
      "action": "focus",
      "target": ".ob-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".ob-input-wrap input:focus",
      "expect": "rgb(232, 146, 10)",
      "on": ".ob-input-wrap input"
    },
    {
      "name": "at rest: .ob-term color is rgb(248, 208, 128)",
      "side": "back",
      "action": "none",
      "target": ".ob-term",
      "prop": "color",
      "rule": ".ob-term",
      "expect": "rgb(248, 208, 128)"
    },
    {
      "name": "at rest: .card background-color is rgb(4, 8, 16)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(4, 8, 16)"
    }
  ],
  "Pokemon RBY": [
    {
      "name": "focusing .gb-input-wrap input: .gb-input-wrap input border-bottom-color is rgb(84, 84, 84)",
      "side": "front",
      "action": "focus",
      "target": ".gb-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".gb-input-wrap input:focus",
      "expect": "rgb(84, 84, 84)",
      "on": ".gb-input-wrap input"
    },
    {
      "name": "at rest: .gb-term color is rgb(0, 0, 0)",
      "side": "back",
      "action": "none",
      "target": ".gb-term",
      "prop": "color",
      "rule": ".gb-term",
      "expect": "rgb(0, 0, 0)"
    },
    {
      "name": "at rest: .card background-color is rgb(0, 0, 0)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(0, 0, 0)"
    }
  ],
  "Starry Night Poster": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(211, 211, 211)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(211, 211, 211)",
      "on": "#input-container input"
    },
    {
      "name": "at rest: .text-stroke-yellow filter is url(\"#text-stroke-yellow\")",
      "side": "back",
      "action": "none",
      "target": ".text-stroke-yellow",
      "prop": "filter",
      "rule": ".text-stroke-yellow",
      "expect": "url(\"#text-stroke-yellow\")"
    },
    {
      "name": "at rest: .noto-sans-jp font-family is \"Noto Sans JP\", sans-serif",
      "side": "back",
      "action": "none",
      "target": ".noto-sans-jp",
      "prop": "font-family",
      "rule": ".noto-sans-jp",
      "expect": "\"Noto Sans JP\", sans-serif"
    }
  ],
  "Steampunk": [
    {
      "name": "focusing .sp-input-wrap input: .sp-input-wrap input background-color is rgba(232, 213, 168, 0.9)",
      "side": "front",
      "action": "focus",
      "target": ".sp-input-wrap input",
      "prop": "background-color",
      "rule": ".sp-input-wrap input:focus",
      "expect": "rgba(232, 213, 168, 0.9)",
      "on": ".sp-input-wrap input"
    },
    {
      "name": "at rest: .sp-term color is rgb(30, 26, 22)",
      "side": "back",
      "action": "none",
      "target": ".sp-term",
      "prop": "color",
      "rule": ".sp-term",
      "expect": "rgb(30, 26, 22)"
    },
    {
      "name": "at rest: .sp-card background-color is rgb(232, 213, 168)",
      "side": "front",
      "action": "none",
      "target": ".sp-card",
      "prop": "background-color",
      "rule": ".sp-card",
      "expect": "rgb(232, 213, 168)"
    }
  ],
  "Stormy Night Poster": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(211, 211, 211)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(211, 211, 211)",
      "on": "#input-container input"
    },
    {
      "name": "hovering .show-hide-children: .show-hide-children .show opacity is 1",
      "side": "back",
      "action": "hover",
      "target": ".show-hide-children .show",
      "prop": "opacity",
      "rule": ".show-hide-children:hover .show",
      "expect": "1",
      "on": ".show-hide-children"
    },
    {
      "name": "hovering .show-hide-children: .show-hide-children .hide opacity is 0",
      "side": "back",
      "action": "hover",
      "target": ".show-hide-children .hide",
      "prop": "opacity",
      "rule": ".show-hide-children:hover .hide",
      "expect": "0",
      "on": ".show-hide-children"
    }
  ],
  "Tarot Card": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(201, 168, 76)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(201, 168, 76)",
      "on": "#input-container input"
    },
    {
      "name": "at rest: .tarot-term font-family is \"Cinzel Decorative\", serif",
      "side": "back",
      "action": "none",
      "target": ".tarot-term",
      "prop": "font-family",
      "rule": ".tarot-term",
      "expect": "\"Cinzel Decorative\", serif"
    },
    {
      "name": "at rest: .card background-color is rgb(13, 13, 31)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(13, 13, 31)"
    }
  ],
  "Ukiyo-e Woodblock": [
    {
      "name": "focusing .uw-input-wrap input: .uw-input-wrap input border-bottom-color is rgb(138, 96, 48)",
      "side": "front",
      "action": "focus",
      "target": ".uw-input-wrap input",
      "prop": "border-bottom-color",
      "rule": ".uw-input-wrap input:focus",
      "expect": "rgb(138, 96, 48)",
      "on": ".uw-input-wrap input"
    },
    {
      "name": "at rest: .uw-term color is rgb(26, 16, 8)",
      "side": "back",
      "action": "none",
      "target": ".uw-term",
      "prop": "color",
      "rule": ".uw-term",
      "expect": "rgb(26, 16, 8)"
    },
    {
      "name": "at rest: .card background-color is rgb(240, 232, 208)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(240, 232, 208)"
    }
  ],
  "Vaporwave": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(255, 113, 206)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(255, 113, 206)",
      "on": "#input-container input"
    },
    {
      "name": "at rest: .vapor-term text-shadow is rgb(255, 113, 206) 0px 0px 12px, rgb(185, 103, 255) 3px 3px 0px",
      "side": "back",
      "action": "none",
      "target": ".vapor-term",
      "prop": "text-shadow",
      "rule": ".vapor-term",
      "expect": "rgb(255, 113, 206) 0px 0px 12px, rgb(185, 103, 255) 3px 3px 0px"
    },
    {
      "name": "at rest: .card background-color is rgba(0, 0, 0, 0)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgba(0, 0, 0, 0)"
    }
  ],
  "You Died": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(192, 57, 43)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(192, 57, 43)",
      "on": "#input-container input"
    },
    {
      "name": "at rest: .died-term font-family is \"Shippori Mincho B1\", serif",
      "side": "back",
      "action": "none",
      "target": ".died-term",
      "prop": "font-family",
      "rule": ".died-term",
      "expect": "\"Shippori Mincho B1\", serif"
    },
    {
      "name": "at rest: .card background-color is rgb(0, 0, 0)",
      "side": "front",
      "action": "none",
      "target": ".card",
      "prop": "background-color",
      "rule": ".card",
      "expect": "rgb(0, 0, 0)"
    }
  ],
  "Zenburn Theme": [
    {
      "name": "focusing #input-container input: #input-container input border-bottom-color is rgb(220, 220, 204)",
      "side": "front",
      "action": "focus",
      "target": "#input-container input",
      "prop": "border-bottom-color",
      "rule": "#input-container input:focus",
      "expect": "rgb(220, 220, 204)",
      "on": "#input-container input"
    },
    {
      "name": "hovering .bright: .bright opacity is 1",
      "side": "back",
      "action": "hover",
      "target": ".bright",
      "prop": "opacity",
      "rule": ".bright:hover, .bright:focus",
      "expect": "1",
      "on": ".bright"
    },
    {
      "name": "at rest: .zb-bright-yellow color is rgb(239, 239, 143)",
      "side": "back",
      "action": "none",
      "target": ".zb-bright-yellow",
      "prop": "color",
      "rule": ".zb-bright-yellow",
      "expect": "rgb(239, 239, 143)"
    }
  ]
};
