# Bot Zyro

Custom Discord bot for server utilities, voice channel automation, and natural-language AI tool-calling.

## Highlights
- **Natural Co-Host (Tool-Calling):** Responds to mentions, replies, and optional ambient chat with Gemini function calling instead of rigid command prefixes.
- **Voice Channel Controls & Status:** Supports `/set status` voice status updates, private hub VCs, music VC solo auto-disconnect timers, and VC join/leave tracking.
- **Role-Gated AI Actions:** Supports VC join/leave, self mute/deafen, avatar/icon fetching, and role-gated disconnects while coexisting with music bots.
- **Server Utilities:** Custom playlists (`/playlist`), AFK mode (`/set afk`), verification & toggle-role buttons, custom role panel, region switcher, and action/voice logging.

## Stack
- Node.js, `discord.js`, `@discordjs/voice`
- `@google/generative-ai` (`gemini-3.1-flash-lite` tool-calling)
- `node-fetch`, `axios`, `node-cron`, `libsodium-wrappers`, `sodium-native`, optional `sharp` (for emoji compression)

## Setup
1. Install dependencies: `npm install`
2. Create a `.env` file with the required variables:
   - `TOKEN` — Discord bot token
   - `GEMINI_API_KEY` — Google Gemini API key
   - `STATSCHANNELID` — Channel ID for the server stats embed
   - `ROLEBUTTONCHANNELID` — Channel ID for the verification button
   - `DEFAULTROLEID` — Role ID assigned on member join
   - `CHILLROLEID` — Role ID assigned after verification
   - `GUILD_ID` — Optional; used in the `uncaughtException` voice connection cleanup fallback
3. **Review hardcoded IDs & files before running:** Many channel, role, category, exempt, music VC, owner, and slash-command registration IDs are currently hardcoded in `index.js` (including `Routes.applicationGuildCommands(...)` and `PER_USER_AI_CHANNEL`). JSON files (`Playlist.json`, `ZyroPrompt.json`, `PrivateVc.json`, `Nicknames.json`) are also read/written locally.
4. Syntax check: `node -c index.js`
5. Run: `node index.js`

## Notes
- Built for a personal server; expect to audit and replace hardcoded IDs, channels, and permissions before running elsewhere.
- Sorry if the file is bad, I just learned how to make a Discord bot.
- Feel free to do whatever you like with this file if you want to change anything.
