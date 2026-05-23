# auth-keeper

Small Node.js CLI for opening a persistent browser session via [pinchtab](https://pinchtab.com) for manual SSO login.

## How It Works

Session data lives inside the pinchtab profile's Chrome user data directory (`~/.pinchtab/...`). No files are written to the repository. Cookies and storage state are saved automatically by Chrome whenever you navigate or close the browser.

## Prerequisites

- [pinchtab](https://pinchtab.com) installed and on `$PATH`
- Agent sessions enabled in `~/.pinchtab/config.json`:
  ```bash
  jq '.sessions.agent.enabled = true' ~/.pinchtab/config.json > /tmp/c && mv /tmp/c ~/.pinchtab/config.json
  pinchtab daemon restart
  ```

## Commands

Open browser with the default `aw-default` profile:

```bash
npm run open
```

Open again with the same saved session (equivalent to `open` — the profile persists automatically):

```bash
npm run resume
```

Use a named profile:

```bash
npm run open -- --profile work
npm run resume -- --profile work
```

After the browser opens, log in to whatever sites you need. Press **Enter** in the terminal (or close the browser) when done.

## Options

| Flag | Default | Description |
|------|---------|-------------|
| `--profile <name>` | `aw-default` | pinchtab profile to open |
| `--no-prompt` | — | Exit immediately without waiting for Enter |
