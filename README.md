# tower-commons

The registry that ships with [the tower](https://github.com/RegiByte/the-tower): extensions maintained alongside it,
offered through its `registries` extension.

Each extension sits one folder deep (`<id>/extension.json`) and is offered by its own tags, `<id>/vX.Y.Z`. A commit
that isn't tagged is never offered.

## Using it

Turn on the tower's bundled `registries` extension, then add this repository as a source:

```
tower x registries add https://github.com/RegiByte/tower-commons
```

Every install goes through a review of the exact content being installed before it runs.
