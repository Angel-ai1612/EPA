# App icons

The manifest, eligibility shortcut and touch-icon link use the checked-in
192×192 and 512×512 PNG ballot icons. Both have an opaque background matching
the manifest theme color; the ballot symbol stays within the central maskable
safe area.

Regenerate both files from the repository root with Node.js:

```sh
node client-app/scripts/generate-icons.mjs
```

The generator uses only Node's standard library and produces deterministic files.
