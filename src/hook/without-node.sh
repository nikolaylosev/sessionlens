#!/bin/sh
# SessionLens: the Claude Code plugin's hook where `node` is not on the PATH (0.8.11). Each event in hooks.json has two
# commands: `node sessionlens-hook.js`, and this script, which does nothing when there is a node. An editor started from
# the Dock or a menu has not the PATH of a terminal, so a Node installed by Homebrew or nvm is not found: the hook failed
# with "node: command not found" and nobody saw it. Here it is looked for where installers put it, and the same hook runs.
# With none at all, the start of the session gives the agent the plugin's rule and tells the person that nothing is
# reviewed (without-node.json, built with the rule). A command of its own, not one instead of `node …`: on Windows with no
# Git Bash the commands run in PowerShell, which has no sh. Needs no tool but sh and cat. Its argument: the event's name.
command -v node >/dev/null 2>&1 && exit 0
here=${0%/*}
works() {
  "$1" -e 'process.exit(parseInt(process.versions.node) < 18 ? 1 : 0)' </dev/null >/dev/null 2>&1
}
for node in \
  "${VOLTA_HOME:-$HOME/.volta}/bin/node" \
  "${NVM_DIR:-$HOME/.nvm}"/versions/node/*/bin/node \
  "${FNM_DIR:-$HOME/.local/share/fnm}/aliases/default/bin/node" \
  "$HOME/Library/Application Support/fnm/aliases/default/bin/node" \
  "${ASDF_DATA_DIR:-$HOME/.asdf}/shims/node" \
  "$HOME/.local/share/mise/shims/node" \
  "$HOME/.nodenv/shims/node" \
  "$HOME/.local/bin/node" \
  /opt/homebrew/bin/node \
  /opt/homebrew/opt/node*/bin/node \
  /usr/local/bin/node \
  /usr/local/opt/node*/bin/node \
  /home/linuxbrew/.linuxbrew/bin/node \
  /opt/local/bin/node \
  /usr/bin/node \
  "${NVM_SYMLINK:-/c/nodejs}/node.exe" \
  "${PROGRAMFILES:-/c/Program Files}/nodejs/node.exe"; do
  works "$node" && exec "$node" "$here/sessionlens-hook.js"
done
[ "$1" = SessionStart ] && cat "$here/without-node.json"
exit 0
