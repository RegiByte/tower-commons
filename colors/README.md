# Worker colours

A colour for each worker on its card: its title in the colour (its callsign when it has no title), or that and a pastel
wash over the card (`look`; `swatch`, its old name, draws as `title`). The worker's header (the page's and the phone's,
and its desk in Tower 3D) keeps the theme's colours unless `head` is on: the colour is for telling workers apart in a
list. It reads the title Titles publishes and the role Roles gives, so it wants `titles` 1.0 and `roles` 1.1: with
Titles off, a colour set by hand stays, and every other worker takes its colour from its first prompt's opening line, as
it does when it has no title set.

Each card's colour is, in order:

1. the colour set by hand, the newest `colors.hue` fact over the worker's lineage, so it outlives a retitle and a resume;
2. the colour `settings.hues` gives its exact title;
3. the first of `settings.rules` that matches the card;
4. a named hue picked from its title's words, so the same title is always the same colour. Coral and rose are never
   picked, since they sit near the red of a card that needs you; set them by hand, in `hues` or by a rule.

The colour is worked out again each time the board is, and nothing is written: a retitle or a change of role moves it at
once. The card's `x.colors.from` says which of these gave it (`hand`, `setting`, `rule`, `title`); a rule's
also says which, `x.colors.rule`, its place in the list counted from 0.

A colour is one of the ten named hues (teal, violet, rose, gold, olive, steel, plum, moss, sand, coral) or any
`#rrggbb`. Each renderer fits it to its theme: its hue kept, its lightness moved until the title reaches 4.5:1 on the
card, the contrast text needs.

Set one from a card's menu (Set colour…) or from a shell, any worker by its callsign:

```
tower x colors facts/hue --session RIGEL-68 --value gold
tower x colors facts/hue --session RIGEL-68 --value '#ffd700'
tower x colors facts/hue --session RIGEL-68 --value null     # back to the colour from its title
```

A colour named by one of the ten is a preset `#rrggbb`, fitted like any other.

A card that needs you never draws the wash. While washes show, it takes a fuller fill and a thicker border, so it stays
the one loud card beside a coral or rose wash.

## Rules

`rules` colours workers by what their card holds. Each rule names paths on the card, with what each path's value must
be, and a colour; the first rule whose every path matches gives the card its colour:

```json
"extensions": {
  "colors": {
    "settings": {
      "rules": [
        { "when": { "x.titles.title": { "prefix": "Coordinator:" } }, "hue": "gold" },
        { "when": { "x.roles.role": { "equals": "reviewer" } }, "hue": "violet" },
        { "when": { "x.roles.role": { "equals": "worker" }, "project": { "equals": "lab" } }, "hue": "#4a90c2" },
        { "when": { "opening": { "matches": "^(Review|Re-check) " } }, "hue": "plum" }
      ]
    }
  }
}
```

A path is dotted, read from the card. It reaches the card's own fields, such as `callsign`, `project`, `opening` (the
first line of its first prompt), `runtime`, `checkout` and `worktree.branch`, and the parts of the two extensions
colours wants: `x.titles.title` and `x.roles.role`. A path into any other extension's part never matches, since colours
is never shown it, and nor does a path whose value is missing.

Each path takes one or more predicates, all of which must pass:

- `equals`: the value is exactly this string, number or boolean.
- `prefix`: the value is a string that starts with this.
- `matches`: the value is a string this regular expression (JavaScript's, with the `u` flag) finds anywhere in;
  anchor it with `^` and `$` to match the whole. It covers what the other two don't: a suffix, a word anywhere, either
  of several, any case (`[Rr]eview`). Keep patterns simple: they run on every card each time the board is built, inside
  the tower, so one that backtracks badly (`^(a+)+$`) on a long value stalls the whole tower.

`hues` is the narrow form of a rule, `equals` on the title, and is checked first: `"hues": { "PR lander": "moss" }`
does what `{ "when": { "x.titles.title": { "equals": "PR lander" } }, "hue": "moss" }` would, and also matches a worker
with no title whose opening line is `PR lander`. Write new colours as rules.

A rule colours does not read (an unknown predicate, a hue that is none of the ten nor `#rrggbb`, a regular expression
that doesn't parse, a `when` naming no path) is skipped, and the rest still apply. Each skipped rule is said as a quiet
ask (it offers, never rings, since nothing waits on it), naming its place in the config and why: on the board for the
system's settings, on the floor for a floor's own rules. A floor that sets `rules` replaces the system's list whole.

## Checking it

`node --test colors/rules.test.ts` from the repository's root runs the rules' tests.
