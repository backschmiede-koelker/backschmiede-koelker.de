# AGENTS.md

## Release-Version

Erhöhe bei jedem Update, das als neuer Stand ausgeliefert wird, die eigene Patchversion genau einmal pro Release. Committe die Version mit dem Update und prüfe nach dem Deploy die tatsächlich ausgelieferte Version. Maßgeblich ist `package.json` mit synchronisiertem `package-lock.json`. `version.ts` liest diese Version.
