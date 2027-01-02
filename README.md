# tower-commons

The registry that ships with [the tower](https://github.com/RegiByte/the-tower): extensions maintained alongside it,
offered through its `registries` extension.

## The extensions

- [`atrium`](atrium/): a small renderer to start yours from, at `/r/atrium/`: the floors, and a worker with its tabs,
  its terminal and the buttons extensions add, in plain JavaScript with no build.
- [`colors`](colors/): a colour for each worker, from its title, rules on its card or set by hand, as a square before
  its title or a pastel wash over its card.
- [`files`](files/): a Files tab on every worker, its checkout as a tree with git's marks, a file opened beside it, code
  highlighted by Shiki (its one dependency).
- [`grid`](grid/): up to four workers' terminals side by side in the main pane, kept per floor across reloads.
- [`handoff`](handoff/): a skill that teaches workers to leave a handoff note when they stop partway.
- [`harbor`](harbor/): a theme for the tower page, a cool palette in both schemes; pick it with
  `renderers.page.theme: "harbor/harbor"`.
- [`hire-for`](hire-for/): start a worker on a message and stay in the conversation.
- [`narrate`](narrate/): workers' short memos said aloud, and Listen on drafts, shown files and sections, in a voice
  a command you choose gives.
- [`pr-status`](pr-status/): a badge on a worker's card naming its branch's pull request and where it stands, and the
  same beside every pull request a message links, asked of GitHub with `gh`.
- [`roles`](roles/): a worker's role on each hire: its default model and effort, a prompt joining its system prompt,
  and whether it hires or is consulted.
- [`tabline`](tabline/): a short line under a worker's card, written by the user or the worker itself.
- [`tabline-remind`](tabline-remind/): tab line, with workers reminded to keep their line; it provides the same
  capability, so install it in place of `tabline`, not beside it.

## Using it

Turn on the tower's bundled `registries` extension (`"extensions": { "registries": { "off": false } }`), then add this
repository as a source and read what it offers:

```
tower x registries add --url https://github.com/RegiByte/tower-commons
tower x registries list
tower x registries catalog <key>
```

`list` names the source's key. Every install goes through a review of the exact content being installed, then installs
on that verdict, by the commit the catalog lists for the version:

```
tower x registries review --url https://github.com/RegiByte/tower-commons --dir grid --commit <commit>
tower x registries install --url https://github.com/RegiByte/tower-commons --dir grid --commit <commit> --verdict <review>
```

`files` has dependencies: its install also takes `--acceptDependencies`, your acknowledgement that the review did not
read their code, and runs `npm ci --ignore-scripts --omit=dev` from its lockfile. The registries extension's
[README](https://github.com/RegiByte/the-tower/blob/main/extensions/registries/README.md) has every verb: updating,
rolling back and uninstalling among them.

## Versions

Each extension is one folder at the root (`<id>/extension.json`) and is versioned by its own tags, `<id>/vX.Y.Z`
(`grid/v2.5.0`, `roles/v1.1.0`), annotated with the message `<id> vX.Y.Z`. A tag carries the version in the
extension's manifest, as `X.Y.0` when the manifest says `X.Y`. A commit that isn't tagged is never offered, and a
pushed tag is never moved: a fix is a new version.

To release one, raise its manifest's `version` in a pull request; once it is merged, tag the commit it landed as on
`main`:

```
git tag -a grid/v2.6.0 -m "grid v2.6.0" <commit>
git push origin grid/v2.6.0
```

Each extension needs the tower API its manifest's `requires.tower` names, which the catalog checks against the tower it
runs on.
