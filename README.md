# dsh-style-adjust

A minimal DeepSeek Harness plugin that adds a width-ratio slider to the composer dock.

This release keeps only the width feature. Font-size controls have been removed.

## What it does

- Adds a `样式调整 · 宽度` slider below the composer.
- Range: 100%–200%, step: 5%.
- 100% uses DSH's native conversation width baseline.
- Stores the ratio in `localStorage` and applies it after reload.
- Writes the filename variable `--dsh-chat-user-width` on `[data-conversation-content]`.

## Compatibility

- DSH `^0.3.0-rc.3`
- Web / Desktop client

## Install

From the DSH plugin market:

```text
Plugins → Market → search "dsh-style-adjust" → Install → Enable
```

Or from CLI:

```sh
dsh plugin --profile <profile> add dsh-style-adjust
```

## Disable

Disable the plugin in the Plugins page. The plugin removes its own width override and localStorage keys on cleanup.
