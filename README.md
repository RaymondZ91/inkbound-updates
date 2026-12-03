# Inkbound updates

The Inkbound desktop app checks `version.json` here when it starts (and every 30 minutes).
If the version is newer than the one it has, it downloads the files listed under `game/`
and shows "Update ready → Restart now".

To ship an update: copy the new game files into `game/`, list them in `version.json`, and bump `version`.
