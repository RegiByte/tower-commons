# Worker colours

A colour for each worker on its card: a small square before its title, or that square and a pastel wash over the card
(`look`). It reads the title Titles publishes, so it requires `titles` 1.0; a worker with no title set takes its first
prompt's opening line.

Each card's colour is, in order:

1. the colour set by hand, the newest `colors.hue` fact over the worker's lineage, so it outlives a retitle and a resume;
2. the colour `settings.hues` gives its exact title;
3. a named hue picked from its title's words, so the same title is always the same colour.

A colour is one of the ten named hues (teal, violet, rose, gold, olive, steel, plum, moss, sand, coral) or any
`#rrggbb`. Each renderer fits it to its theme: its hue kept, its lightness moved until it reaches 3:1 on the card.

Set one from a card's menu (Set colour…) or from a shell, any worker by its callsign:

```
tower x colors facts/hue --session RIGEL-68 --value gold
tower x colors facts/hue --session RIGEL-68 --value '#ffd700'
tower x colors facts/hue --session RIGEL-68 --value null     # back to the colour from its title
```

A card that needs you never draws the wash: its own fill and border stay the one loud card.
