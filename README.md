# Zyro

Custom Discord bot for server utilities, voice channel automation, and natural-language AI tool-calling.

## Highlights
- **Natural Co-Host (Tool-Calling):** Responds to mentions and replies with Gemini function calling instead of rigid command prefixes.
- **Organic VC Keyholder (FIFO):** Tracks voice entry order (excluding bots/exempt IDs), hands off control automatically, and auto-unlocks when the channel is empty.
- **Clean Voice Status:** Mirrors the active keyholder's display name in the VC status (plain text, no emojis) with debounce and duplicate-skipping.
- **Role-Gated Actions & Coexistence:** Supports VC join/leave, self mute/deafen, lock/access controls, and role-gated disconnects while coexisting with music bots.
- **Server Utilities:** Custom playlists, private hub VCs, AFK mode, custom role panel, and voice/action logging.

## Stack
- Node.js, `discord.js`, `@discordjs/voice`
- `@google/generative-ai` (Gemini tool-calling)

## Setup
1. Install dependencies: `npm install`
2. Configure `.env` (`TOKEN`, `GEMINI_API_KEY`, channel/role IDs as needed).
3. Syntax check: `node -c index.js`
4. Run: `node index.js`

## Notes
- Keep `.env` and runtime JSON state files out of public commits.
- Replace guild, channel, and role IDs with placeholders before publishing publicly.
