// ======= ZYRO BOT - INDEX.JS (FULL FEATURES + GEMINI TOOL-CALLING) =======

// ===== 1. IMPORTS & INIT =====
// ==== Require & Library ====
require("dotenv").config();
require("sodium-native");
const fetch = require("node-fetch");
const axios = require("axios");
const sodium = require("libsodium-wrappers");
const { Readable } = require("stream");
const fs = require("fs");
const util = require("util");
const cron = require("node-cron");
const { GoogleGenerativeAI, SchemaType } = require("@google/generative-ai");
const {
  Client,
  GatewayIntentBits,
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  EmbedBuilder,
  REST,
  Routes,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  SlashCommandBuilder,
  ChannelType,
  PermissionsBitField,
  ActivityType,
  Partials,
  AuditLogEvent,
  MessageFlags
} = require("discord.js");
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  NoSubscriberBehavior,
  StreamType,
  getVoiceConnection
} = require("@discordjs/voice");

// ==== Init Libsodium & Gemini AI ====
(async () => {
  await sodium.ready;
  console.log("✅ Libsodium ready");
})();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ==== Discord Client ====
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildModeration
  ],
  partials: [Partials.Channel]
});

// ===== 2. CONFIG & CONSTANTS =====
// ==== Env Variables ====
const TOKEN = process.env.TOKEN;
const STATSCHANNELID = process.env.STATSCHANNELID;
const ROLEBUTTONCHANNELID = process.env.ROLEBUTTONCHANNELID;
const DEFAULTROLEID = process.env.DEFAULTROLEID;
const CHILLROLEID = process.env.CHILLROLEID;

// ==== ID Owner, Bot & Channel Log ====
const ZYRO_ID = "1421591621165650074";
const OWNER_ID = "734845108536737964";
const LOG_VC = "1424823140617424956";
const LOG_ACTION = "1443148434210033694";
const VC_KICK_ROLE_ID = "1413145503516070049";

// ==== ID Channel & Role Fitur Server ====
const TOGGLE_ROLE_CHANNEL_ID = "1519612255287775433";
const TOGGLE_ROLE_ID = "1414381042499846205";
const AFK_ROLE_ID = "1471027916015009894";
const HUBCHANNELID = "1451167494004936807";
const CATEGORY_ID = "1412805976356159691";
const ALLOWEDROLEID = "1410242567525629972";
const PREFIX = "/";
const DEFAULT_EMOJI = "🔊";

// ==== Cooldown & Durasi Global ====
const COOLDOWN_TIME = 10 * 60 * 1000; // 10 menit
const MINIMAL_DURASI_MS = 10000;
const COOLDOWN_MS = 300000; // 5 menit
const autoDeleteMs = 10000;

// ==== AI System Config ====
const PER_USER_AI_CHANNEL = "1581220916459995257";
const AMBIENT_BLOCKED_CHANNELS = new Set([
  STATSCHANNELID,
  ROLEBUTTONCHANNELID,
  TOGGLE_ROLE_CHANNEL_ID,
  LOG_ACTION,
  LOG_VC,
  "1413141437931065375", // channel welcome
  "1445771432398422128"  // custom role panel
].filter(Boolean));
const AMBIENT_REPLY_CHANCE = 0.08;
const AMBIENT_COOLDOWN_MS = 45000;
const MAX_TOOL_ITERATIONS = 4;
const HISTORY_STORE_LIMIT = 40;
const DISCORD_PERM_WHITELIST = new Set([
  "Administrator",
  "ManageGuild",
  "ManageRoles",
  "ManageChannels",
  "ManageMessages",
  "KickMembers",
  "BanMembers",
  "ModerateMembers"
]);
const UNIVERSAL_503_REPLIES = [
  "Sori, ga baca tadi. kirim ulang coba.",
  "Eh. Coba bilang lagi, sori sori barusan ada urusan.",
  "Gak fokus dikit tadi, ulang lagi coba.",
  "bentar dulu ya, lagi ada urusan sebentar. Nah udah, coba ulang",
  "Eh sori, gak nangkep tadi lagi ngelamun. coba ulang deh.",
  "Ehhh bentar, apa tadi? ga baca jir sori sori"
];

// ==== VC Auto-Disconnect Config ====
const musicVCs = new Set([
  "1472393598505980086",
  "1585420322323177482"
]);
const exemptIds = new Set([
  "411916947773587456",
  "884800931819048980",
  "684773505157431347",
  "749248172756303913",
  "1480326962311463067",
  "916775039263715349"
]);
const firstEntryReplies = [
  "Kayanya cuma kamu satu-satunya di sini. Kamu punya 5 menit sebelum auto-disconnect. Coba pake `/playlist show` kalo kamu bingung buat milih lagu.",
  "Terdeteksi sendirian di voice channel! Kalo gaada yang join dalam waktu 5 menit, kamu bakalan dikeluarin dari sini. Butuh ide? Pake command `/playlist show` buat pilih pilih lagu."
];
const row = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setLabel("Click Here")
    .setStyle(ButtonStyle.Link)
    .setURL("https://discord.gg/hACD6jexZQ"),
  new ButtonBuilder()
    .setLabel("Or Here")
    .setStyle(ButtonStyle.Link)
    .setURL("https://discord.gg/3VeA5cMQrZ")
);

// ==== Status Bot ====
const statuses = [
  { name: "Server Utilities", type: ActivityType.Watching },
  { name: "AI Integrations", type: ActivityType.Playing }
];
let currentIndex = 0;

// ==== Font Mapping ====
const upperMap = {
  A: "𝙰", B: "𝙱", C: "𝙲", D: "𝙳", E: "𝙴", F: "𝙵", G: "𝙶", H: "𝙷", I: "𝙸", J: "𝙹",
  K: "𝙺", L: "𝙻", M: "𝙼", N: "𝙽", O: "𝙾", P: "𝙿", Q: "𝚀", R: "𝚁", S: "𝚂", T: "𝚃",
  U: "𝚄", V: "𝚅", W: "𝚆", X: "𝚇", Y: "𝚈", Z: "𝚉"
};
const lowerMap = {
  a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ғ", g: "ɢ", h: "ʜ", i: "ɪ", j: "ᴊ",
  k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ", s: "s", t: "ᴛ",
  u: "ᴜ", v: "ᴠ", w: "ᴠ", x: "x", y: "ʏ", z: "ᴢ"
};


// ===== 3. STATE & MEMORY (NEW MAP) =====
const activePlaylistCollectors = new Map();
const activePromptCollectors = new Map();
const emojiCooldown = new Map();
const renameCooldown = new Map();
const vcTimers = new Map();
const userJoinTimestamps = new Map();
const activeEmbeds = new Map();
const activeIntervals = new Map();
const vcCountdownEndAt = new Map();
const privateVcDeleteTimers = new Map();
const recentAutoDisconnects = new Map();
const exemptReconnectTimers = new Map();
const ambientCooldown = new Map();
const lastChannelActivity = new Map();
const vcJoinTime = new Map();
const lastLogSent = new Map();
const afkUsers = new Map();
const afkMentionCooldown = new Map();
const chatHistories = new Map();
const lastResolvedTarget = new Map();

// VC Lock, FIFO Keyholder Queue & Voice Status State
const vcJoinQueue = new Map();        // channelId -> string[] (userIds in join order, excl bot & exemptIds)
const vcLockState = new Map();        // channelId -> { locked: boolean, lockedBy: string, lockedAt: number, grantedUsers: string[] }
const vcStatusLastSent = new Map();     // channelId -> string
const vcStatusDebounceTimers = new Map(); // channelId -> Timeout

let playlistDB = new Map();
let privateVcData = new Map();
let extraPrompts = [];
let statsMessage = null;
let nicknameDB = new Map();

// ===== 4. FILE JSON =====
const PLAYLIST_FILE = "./Playlist.json";

if (fs.existsSync(PLAYLIST_FILE)) {
  try {
    const data = JSON.parse(fs.readFileSync(PLAYLIST_FILE, "utf8"));
    playlistDB = new Map(Object.entries(data));
    console.log(`📂 Loaded ${playlistDB.size} playlists from file.`);
  } catch (err) {
    console.error("Error loading Playlist.json:", err);
    playlistDB = new Map();
  }
}

function savePlaylistDB() {
  const obj = Object.fromEntries(playlistDB);
  fs.writeFileSync(PLAYLIST_FILE, JSON.stringify(obj, null, 2));
}

const ZYRO_PROMPT_FILE = "./ZyroPrompt.json";

function loadExtraPrompts() {
  if (fs.existsSync(ZYRO_PROMPT_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(ZYRO_PROMPT_FILE, "utf8"));
      extraPrompts = Array.isArray(data) ? data : [];
      console.log(`📂 Loaded ${extraPrompts.length} extra prompts.`);
    } catch (err) {
      console.error("Error loading ZyroPrompt.json:", err);
      extraPrompts = [];
    }
  }
}

function saveExtraPrompts() {
  try {
    fs.writeFileSync(ZYRO_PROMPT_FILE, JSON.stringify(extraPrompts, null, 2));
  } catch (err) {
    console.error("Error saving ZyroPrompt.json:", err);
  }
}

loadExtraPrompts();

const PRIVATEVC_FILE = "./PrivateVc.json";

function savePrivateVcData() {
  try {
    const obj = Object.fromEntries(privateVcData);
    fs.writeFileSync(PRIVATEVC_FILE, JSON.stringify(obj, null, 2));
  } catch (err) {
    console.error("Error saving PrivateVc.json:", err);
  }
}

function loadPrivateVcData() {
  if (fs.existsSync(PRIVATEVC_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(PRIVATEVC_FILE, "utf8"));
      privateVcData = new Map(Object.entries(data));
      console.log(`📂 Loaded ${privateVcData.size} private VCs from PrivateVc.json`);
      return;
    } catch (err) {
      console.error("Error loading PrivateVc.json:", err);
      privateVcData = new Map();
    }
  }

  let migrated = false;
  if (fs.existsSync("./OwnerVc.json")) {
    try {
      const owners = JSON.parse(fs.readFileSync("./OwnerVc.json", "utf8"));
      for (const [channelId, ownerId] of Object.entries(owners)) {
        privateVcData.set(channelId, {
          ...(privateVcData.get(channelId) || {}),
          ownerId
        });
      }
      migrated = true;
    } catch (err) {
      console.error("Error migrating OwnerVc.json:", err);
    }
  }

  if (fs.existsSync("./NameChannel.json")) {
    try {
      const names = JSON.parse(fs.readFileSync("./NameChannel.json", "utf8"));
      for (const [channelId, info] of Object.entries(names)) {
        privateVcData.set(channelId, {
          ...(privateVcData.get(channelId) || {}),
          ...info
        });
      }
      migrated = true;
    } catch (err) {
      console.error("Error migrating NameChannel.json:", err);
    }
  }

  if (migrated) {
    savePrivateVcData();
    console.log(`🔄 Migrated ${privateVcData.size} entries into PrivateVc.json`);
  }
}

loadPrivateVcData();

const NICKNAMES_FILE = "./Nicknames.json";

function loadNicknames() {
  if (!fs.existsSync(NICKNAMES_FILE)) return;
  try {
    const data = JSON.parse(fs.readFileSync(NICKNAMES_FILE, "utf8"));
    nicknameDB = new Map(Object.entries(data));
    console.log(`📂 Loaded ${nicknameDB.size} nicknames.`);
  } catch (err) {
    console.error("Error loading Nicknames.json:", err);
    nicknameDB = new Map();
  }
}

function saveNicknames() {
  try {
    fs.writeFileSync(NICKNAMES_FILE, JSON.stringify(Object.fromEntries(nicknameDB), null, 2));
  } catch (err) {
    console.error("Error saving Nicknames.json:", err);
  }
}

loadNicknames();


// ===== 5. HELPER FUNCTIONS =====
function autoFooter(guild) {
  if (!guild) return { text: "Powered by Zyro" };
  return { text: `${guild.name} • Powered by Zyro` };
}

function getRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function toSpecialFont(text) {
  return text
    .split("")
    .map(char => upperMap[char] || lowerMap[char] || char)
    .join("");
}

function sanitizeNickname(raw) {
  return String(raw || "")
    .replace(/@(everyone|here)/gi, "")
    .replace(/<@!?&\d+>/g, "")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, 24);
}

function cleanDisplayName(raw) {
  return sanitizeNickname(String(raw || "").replace(/^AFK\s*\|\s*/i, ""));
}

function isPrivateVcChannel(channel) {
  if (!channel) return false;
  if (privateVcData.has(channel.id)) return true;
  return /^(💤|🎧|📚|🎮|🔊)║/.test(channel.name || "");
}

function is503Error(error) {
  const status = error?.status ?? error?.statusCode ?? error?.response?.status;
  if (Number(status) === 503) return true;
  const msg = String(error?.message || error || "");
  return /\b503\b|Service Unavailable|overloaded|high demand/i.test(msg);
}

function formatDuration(ms) {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const parts = [];
  if (hours > 0) parts.push(`${hours} jam`);
  if (minutes > 0) parts.push(`${minutes} menit`);
  if (seconds > 0) parts.push(`${seconds} detik`);
  if (parts.length === 0) parts.push("0 detik");
  return parts.join(" ");
}

function toWIB(ms) {
  const date = new Date(ms);
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const wib = new Date(utc + 7 * 3600000);
  let hour = wib.getHours();
  const minute = String(wib.getMinutes()).padStart(2, "0");
  const period = hour >= 12 ? "PM" : "AM";
  hour = hour % 12;
  if (hour === 0) hour = 12;
  return `${hour}:${minute} ${period}`;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

function hsvToHex(h, s, v) {
  const f = (n, k = (n + h / 60) % 6) => v - v * s * Math.max(Math.min(k, 4 - k, 1), 0);
  return (Math.round(f(5) * 255) << 16) + (Math.round(f(3) * 255) << 8) + Math.round(f(1) * 255);
}

function updateStatus() {
  if (!client.user) return;
  const status = statuses[currentIndex];
  client.user.setActivity(status);
  currentIndex = (currentIndex + 1) % statuses.length;
}

function stopPlaylistCollectorIfDeleted(messageId) {
  const activeCollector = activePlaylistCollectors.get(messageId);
  if (activeCollector) {
    activePlaylistCollectors.delete(messageId);
    activeCollector.stop("deleted");
  }
}

function stopPromptCollectorIfDeleted(messageId) {
  const activeCollector = activePromptCollectors.get(messageId);
  if (activeCollector) {
    activePromptCollectors.delete(messageId);
    activeCollector.stop("deleted");
  }
}

async function updateChannelEmbed(channel, userId) {
  try {
    const lastEmoji = emojiCooldown.get(userId) || 0;
    const lastRename = renameCooldown.get(userId) || 0;
    const now = Date.now();
    const isEmojiCooldown = now - lastEmoji < COOLDOWN_TIME;
    const isRenameCooldown = now - lastRename < COOLDOWN_TIME;

    const messages = await channel.messages.fetch({ limit: 10 });
    const embedMessage = messages.find(
      m => m.author.id === client.user.id && m.embeds[0]?.title === "Channel kamu udah jadi!"
    );
    if (!embedMessage) return;

    const btnRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`emoji_${channel.id}`)
        .setLabel("Ganti Emoji")
        .setStyle(isEmojiCooldown ? ButtonStyle.Secondary : ButtonStyle.Primary)
        .setDisabled(isEmojiCooldown),
      new ButtonBuilder()
        .setCustomId(`rename_${channel.id}`)
        .setLabel("Ganti Nama")
        .setStyle(isRenameCooldown ? ButtonStyle.Secondary : ButtonStyle.Danger)
        .setDisabled(isRenameCooldown)
    );

    await embedMessage.edit({ embeds: [embedMessage.embeds[0]], components: [btnRow] });
  } catch (err) {
    console.error("Gagal update embed:", err);
  }
}

async function setVoiceStatus(channelId, statusText) {
  if (statusText === undefined || statusText === null) return { success: false, status: 400, error: "Status kosong" };
  try {
    const response = await fetch(
      `https://discord.com/api/v10/channels/${channelId}/voice-status`,
      {
        method: "PUT",
        headers: { Authorization: `Bot ${TOKEN || client.token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status: String(statusText).slice(0, 500) })
      }
    );
    if (response.ok) {
      vcStatusLastSent.set(channelId, String(statusText).slice(0, 500));
      return { success: true };
    }
    const errorText = await response.text().catch(() => "Tidak bisa membaca response");
    return { success: false, status: response.status, error: errorText };
  } catch (error) {
    return { success: false, status: 500, error: error.message };
  }
}

function getVcQueue(channelId) {
  if (!vcJoinQueue.has(channelId)) vcJoinQueue.set(channelId, []);
  return vcJoinQueue.get(channelId);
}

function syncVcJoinQueue(vc, { joinedUserId = null, leftUserId = null } = {}) {
  if (!vc?.id) return [];
  const presentIds = new Set(
    [...vc.members.values()]
      .filter(m => !m.user.bot && !exemptIds.has(m.id))
      .map(m => m.id)
  );
  const queue = getVcQueue(vc.id).filter(id => presentIds.has(id) && id !== leftUserId);
  if (joinedUserId && presentIds.has(joinedUserId)) {
    const idx = queue.indexOf(joinedUserId);
    if (idx !== -1) queue.splice(idx, 1);
    queue.push(joinedUserId);
  }
  for (const id of presentIds) {
    if (!queue.includes(id)) queue.push(id);
  }
  vcJoinQueue.set(vc.id, queue);
  return queue;
}

function getActiveVcController(vc) {
  if (!vc?.id) return null;
  const queue = syncVcJoinQueue(vc);
  return queue[0] || null;
}

function scheduleVcKeyholderStatus(vc, delayMs = 2200) {
  if (!vc?.id) return;
  const existing = vcStatusDebounceTimers.get(vc.id);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(async () => {
    vcStatusDebounceTimers.delete(vc.id);
    const freshVc = client.channels.cache.get(vc.id) || (await client.channels.fetch(vc.id).catch(() => null));
    if (!freshVc || !freshVc.isVoiceBased()) return;

    const lockInfo = vcLockState.get(freshVc.id);
    if (!lockInfo?.locked) return;

    const controllerId = getActiveVcController(freshVc);
    if (!controllerId) return;

    const member = freshVc.members.get(controllerId) || (await freshVc.guild.members.fetch(controllerId).catch(() => null));
    const holderName = cleanDisplayName(member?.displayName || member?.user?.globalName || member?.user?.username || "");
    if (!holderName) return;

    if (vcStatusLastSent.get(freshVc.id) === holderName) return;
    await setVoiceStatus(freshVc.id, holderName).catch(() => {});
  }, delayMs);

  vcStatusDebounceTimers.set(vc.id, timer);
}

async function unlockVoiceChannel(vc, { clearStatus = true } = {}) {
  if (!vc?.id || !vc.guild) return false;
  const lockInfo = vcLockState.get(vc.id);
  const guild = vc.guild;

  const overwritesToRemove = [guild.roles.everyone.id];
  if (DEFAULTROLEID) overwritesToRemove.push(DEFAULTROLEID);
  if (CHILLROLEID) overwritesToRemove.push(CHILLROLEID);
  if (Array.isArray(lockInfo?.grantedUsers)) {
    for (const uid of lockInfo.grantedUsers) overwritesToRemove.push(uid);
  }

  for (const targetId of new Set(overwritesToRemove)) {
    const existing = vc.permissionOverwrites.cache.get(targetId);
    if (!existing) continue;
    if (targetId === guild.roles.everyone.id || targetId === DEFAULTROLEID || targetId === CHILLROLEID) {
      await vc.permissionOverwrites.edit(targetId, { Connect: null }).catch(() => {});
    } else if (lockInfo?.grantedUsers?.includes(targetId)) {
      await existing.delete("VC auto-unlocked").catch(() => {});
    }
  }

  vcLockState.delete(vc.id);
  if (clearStatus) {
    const pendingTimer = vcStatusDebounceTimers.get(vc.id);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      vcStatusDebounceTimers.delete(vc.id);
    }
    vcStatusLastSent.delete(vc.id);
    await setVoiceStatus(vc.id, "").catch(() => {});
  }
  return true;
}

function getRandom503Reply() {
  return UNIVERSAL_503_REPLIES[Math.floor(Math.random() * UNIVERSAL_503_REPLIES.length)];
}

async function sendActionLogError(error, message, label = "AI Error") {
  try {
    const logChannel = await client.channels.fetch(LOG_ACTION);
    if (!logChannel || !logChannel.isTextBased()) return;
    const detail = error?.stack || error?.message || String(error);
    const trimmedDetail = detail.length > 1400 ? detail.slice(0, 1400) + "..." : detail;
    const channelInfo = message?.channel ? `<#${message.channel.id}> (${message.channel.id})` : "unknown";
    const userInfo = message?.author ? `<@${message.author.id}> (${message.author.tag || message.author.username})` : "unknown";
    await logChannel.send({
      content: `⚠️ **${label}**\n• **Channel:** ${channelInfo}\n• **User:** ${userInfo}\n\`\`\`\n${trimmedDetail}\n\`\`\``
    });
  } catch {}
}

function getCurrentTimeContextWIB() {
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());
  return `Referensi waktu internal saja (jangan nyebutin hari/tanggal/jam secara asal kalau tidak ditanya. tapi, kamu juga harus hafal jam sama hari.): ${formatted} WIB.`;
}

function getBotFeaturesContext() {
  return (
    "\nReferensi identitas dan fitur bot Zyro (pakai hanya saat ditanya tentang siapa kamu, fungsi bot, fitur, command, cara pakai, atau batasan bot; kalau tidak ditanya soal ini, abaikan dan ngobrol santai seperti biasa):\n" +
    "- Identitas & peran: Kamu adalah Zyro, bot custom pribadi yang dibuat khusus untuk server Discord ini oleh creator-mu. Fungsimu menggabungkan utilitas server/voice chat dengan AI untuk ngobrol santai, membantu member, dan meramaikan channel. Kamu BUKAN bot publik umum dan BUKAN bot pemutar lagu langsung di voice channel (kamu hanya mengelola daftar playlist & sistem VC).\n" +
    "- Cara interaksi AI: Mention @Zyro di channel mana pun untuk ngobrol, bertanya, kirim gambar untuk dijelaskan, atau minta baca isi pesan/embed yang di-reply.\n" +
    "- /playlist show, /playlist add, /playlist delete, /region, /set status, /set afk, /font, /emoji add & delete, /delete, /send, /linkdc, /test.\n" +
    "- Auto-disconnect VC: khusus berlaku di dua music voice channel (<#1472393598505980086> dan <#1585420322323177482>), 5 menit sendirian.\n" +
    "- Membuat VC otomatis: masuk ke hub voice channel (<#1451167494004936807>), otomatis kehapus kalau kosong 1 menit.\n" +
    "- ATURAN KHUSUS: Kalau user nanya soal KENAPA FITUR/COMMAND ZYRO CUMA SEGITU / BATASAN FITUR ZYRO SENDIRI: bilang gatau, lalu mention ownernya <@" + OWNER_ID + ">.\n" +
    "- Roasting avatar target khusus interaksi AI (bisa nge-judge foto profil orang langsung dari gambarnya).\n" +
    "- Intip isi server & VC: bisa ngabsen siapa yang lagi nongkrong di VC, sama cek daftar role.\n" +
    "- Detektif member: bisa cek kapan orang join, urutan member, status/activity.\n" +
    "- Ingatan & konteks: baca konteks obrolan + gambar, dan tetep ngaku jujur kalau datanya emang ga ada."
  );
}

function extractComponentsText(components, depth = 0) {
  if (!components || depth > 6) return "";
  const list = Array.isArray(components) ? components : [components];
  const out = [];
  for (const comp of list) {
    if (!comp) continue;
    const json = typeof comp.toJSON === "function" ? comp.toJSON() : comp;
    if (typeof json.content === "string" && json.content.trim()) out.push(json.content.trim());
    if (typeof json.label === "string" && json.label.trim()) out.push(json.label.trim());
    if (typeof json.description === "string" && json.description.trim()) out.push(json.description.trim());
    if (Array.isArray(json.fields)) {
      for (const f of json.fields) {
        const line = [(f?.name || "").trim(), (f?.value || "").trim()].filter(Boolean).join(": ");
        if (line) out.push(line);
      }
    }
    if (json.components) {
      const nested = extractComponentsText(json.components, depth + 1);
      if (nested) out.push(nested);
    }
  }
  return out.join(" | ");
}

function formatDiscordTimestamps(text) {
  return text.replace(/<t:(-?\d+)(?::[tTdDfFR])?>/g, (_, sec) => {
    const s = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: false
    }).format(new Date(Number(sec) * 1000));
    return `${s} WIB`;
  });
}

function extractEmbedText(msg, maxLen = 1500) {
  if (!msg) return "";
  const chunks = [];
  if (Array.isArray(msg.embeds) && msg.embeds.length > 0) {
    for (const emb of msg.embeds) {
      if (emb.author?.name) chunks.push(`Author: ${emb.author.name.trim()}`);
      if (emb.title) chunks.push(`Title: ${emb.title.trim()}`);
      if (emb.description) chunks.push(`Desc: ${emb.description.trim()}`);
      if (Array.isArray(emb.fields)) {
        for (const f of emb.fields) {
          const line = [(f.name || "").trim(), (f.value || "").trim()].filter(Boolean).join(": ");
          if (line) chunks.push(line);
        }
      }
      if (emb.footer?.text) chunks.push(`Footer: ${emb.footer.text.trim()}`);
      if (emb.image?.url) chunks.push("[Embed ada gambar]");
      if (emb.thumbnail?.url) chunks.push("[Embed ada thumbnail]");
    }
  }
  if (msg.stickers?.size > 0) {
    chunks.push(`Stickers: ${[...msg.stickers.values()].map(s => s.name).join(", ")}`);
  }

  const compText = extractComponentsText(msg.components);
  if (compText) chunks.push(`Components: ${compText}`);
  if (msg.attachments?.size > 0) {
    chunks.push(`Attachments: ${[...msg.attachments.values()].map(a => a.name || a.contentType || "file").join(", ")}`);
  }
  const combined = formatDiscordTimestamps(chunks.join(" | ")).replace(/\s+/g, " ").trim();
  if (!combined) return "";
  return combined.length > maxLen ? combined.slice(0, maxLen) + "..." : combined;
}

async function getRepliedMessageDetails(message) {
  const refId = message.reference?.messageId;
  if (!refId) return null;
  try {
    const refMsg = message.channel.messages.cache.get(refId) || (await message.channel.messages.fetch(refId));
    if (!refMsg) return { ok: false, reason: "pesan tidak ditemukan" };
    return {
      ok: true,
      authorId: refMsg.author?.id || null,
      author: refMsg.member?.displayName || refMsg.author?.globalName || refMsg.author?.username || "seseorang",
      isBot: Boolean(refMsg.author?.bot),
      content: formatDiscordTimestamps((refMsg.content || "").trim()).slice(0, 500),
      embed: extractEmbedText(refMsg, 1500)
    };
  } catch (err) {
    await sendActionLogError(err, message, "Fetch Reply Context Failed");
    return { ok: false, reason: err?.message || "gagal fetch pesan" };
  }
}

// ==== Member Resolver, Presence, VC, Avatar & Gemini Tools ====
function normalizeMatchText(str) {
  return cleanDisplayName(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s._-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

async function resolveGuildMembers(guild, rawQuery) {
  const rawStr = String(rawQuery || "").trim();
  if (!rawStr) return { exact: [], fuzzy: [], notFound: false };

  const idMatch = rawStr.match(/(\d{17,20})/);
  if (idMatch) {
    const id = idMatch[1];
    const byId = guild.members.cache.get(id) || (await guild.members.fetch(id).catch(() => null));
    if (byId) {
      return {
        exact: [{ id: byId.id, displayName: cleanDisplayName(byId.displayName) || byId.user.username, isBot: byId.user.bot, score: 200 }],
        fuzzy: [],
        notFound: false
      };
    }
    return { exact: [], fuzzy: [], notFound: true };
  }

  const rawCleaned = rawStr.replace(/^@+/, "").trim();
  const q = normalizeMatchText(rawCleaned);
  if (!q) return { exact: [], fuzzy: [], notFound: true };

  const hasMatchInCache = guild.members.cache.some(m => {
    const names = [m.displayName, nicknameDB.get(m.id)?.nickname, m.user?.globalName, m.user?.username];
    return names.some(n => normalizeMatchText(n).includes(q) || String(n || "").toLowerCase().includes(rawCleaned.toLowerCase()));
  });

  if (guild.members.cache.size < 50) {
    await guild.members.fetch({ limit: 100 }).catch(() => {});
  } else if (!hasMatchInCache) {
    await guild.members.fetch({ query: rawCleaned.slice(0, 32), limit: 15 }).catch(() => {});
  }

  const exact = [];
  const fuzzy = [];

  for (const member of guild.members.cache.values()) {
    const nickSaved = nicknameDB.get(member.id)?.nickname || "";
    const candidates = [
      { label: cleanDisplayName(member.displayName), weight: 1.0 },
      { label: cleanDisplayName(nickSaved), weight: 0.95 },
      { label: member.user.globalName, weight: 0.85 },
      { label: member.user.username, weight: 0.8 }
    ].filter(c => c.label);

    let isExact = false;
    let bestScore = 0;
    const displayName = cleanDisplayName(member.displayName) || member.user.username;

    for (const c of candidates) {
      const rawLower = String(c.label).toLowerCase().trim();
      const norm = normalizeMatchText(c.label);
      if (rawLower === rawCleaned.toLowerCase() || (norm && norm === q)) {
        isExact = true;
        bestScore = 100 * c.weight;
        break;
      }
      if (rawLower.includes(rawCleaned.toLowerCase()) || (norm && (norm.startsWith(q) || norm.includes(q)))) {
        bestScore = Math.max(bestScore, 70 * c.weight);
      } else if (norm) {
        const dist = levenshteinDistance(q, norm);
        const maxLen = Math.max(q.length, norm.length);
        const maxAllowed = maxLen <= 2 ? 0 : maxLen <= 4 ? 1 : 2;
        if (maxAllowed > 0 && dist <= maxAllowed) {
          bestScore = Math.max(bestScore, (60 - dist * 15) * c.weight);
        }
      }
    }

    const item = { id: member.id, displayName, username: member.user.username, isBot: member.user.bot, score: bestScore };
    if (isExact) exact.push(item);
    else if (bestScore >= 35) fuzzy.push(item);
  }

  fuzzy.sort((a, b) => b.score - a.score);
  return { exact, fuzzy: fuzzy.slice(0, 6), notFound: exact.length === 0 && fuzzy.length === 0 };
}

function buildPresenceSnapshot(member) {
  if (!member) return "User tidak ditemukan.";
  const p = member.presence;
  const name = cleanDisplayName(member.displayName) || member.user.username;
  if (!p || p.status === "offline" || !p.status) {
    return `${name} (<@${member.id}>): offline`;
  }
  const activities = (p.activities || []).map(a => {
    if (a.type === ActivityType.Custom) return a.state ? `custom status: ${a.state}` : null;
    if (a.name === "Spotify" && a.details) return `Spotify: ${a.details} - ${a.state || ""}`.trim();
    return a.details ? `main ${a.name} (${a.details})` : `main ${a.name}`;
  }).filter(Boolean);
  return `${name} (<@${member.id}>): ${p.status}${activities.length ? ` -> ${activities.join(", ")}` : " -> tidak ada activity/Spotify terdeteksi"}`;
}

function buildVcSnapshot(guild, focusMember = null) {
  const activeVcs = [...guild.channels.cache.values()].filter(ch => ch.isVoiceBased() && ch.members.size > 0);
  if (activeVcs.length === 0) return "Semua voice channel sedang kosong.";
  const lines = [];
  for (const vc of activeVcs) {
    const members = [...vc.members.values()];
    const memberDetails = members.slice(0, 12).map(m => {
      const vs = m.voice;
      const flags = [];
      if (vs?.mute || vs?.selfMute) flags.push("mute");
      if (vs?.deaf || vs?.selfDeaf) flags.push("deafen");
      if (vs?.selfVideo) flags.push("cam");
      if (vs?.streaming) flags.push("stream");
      const name = cleanDisplayName(m.displayName) || m.user.username;
      return flags.length ? `${name} (<@${m.id}>, ${flags.join(", ")})` : `${name} (<@${m.id}>)`;
    });
    const ownerId = privateVcData.get(vc.id)?.ownerId;
    const controllerId = getActiveVcController(vc);
    const lockInfo = vcLockState.get(vc.id);
    const notes = [];
    if (ownerId) notes.push(`private VC owner: <@${ownerId}>`);
    if (controllerId) notes.push(`keyholder: <@${controllerId}>`);
    if (lockInfo?.locked) notes.push("LOCKED");
    lines.push(`VC ${vc.name} (${members.length}): ${memberDetails.join(", ")}${notes.length ? ` [${notes.join(", ")}]` : ""}`);
  }
  if (focusMember?.voice?.channel) lines.unshift(`Fokus target: berada di VC ${focusMember.voice.channel.name}`);
  return lines.slice(0, 10).join("\n");
}

function buildRoleSnapshot(guild, member) {
  if (!guild || !member) return "Target member tidak ditemukan di server.";
  const roles = [...member.roles.cache.values()]
    .filter(r => r.id !== guild.id)
    .sort((a, b) => b.position - a.position)
    .slice(0, 25)
    .map(r => r.name);
  const name = cleanDisplayName(member.displayName) || member.user.username;
  return roles.length > 0
    ? `Role ${name} (<@${member.id}>): ${roles.map(n => `\`${n}\``).join(", ")}`
    : `Role ${name} (<@${member.id}>): tidak punya role tambahan (selain @everyone)`;
}

async function ensureMembersCached(guild) {
  if (!guild) return;
  if (guild.members.cache.size >= guild.memberCount) return;
  if (guild.memberCount > 500) return;
  await guild.members.fetch({ time: 5000 }).catch(() => {});
}

function buildRoleMembersSnapshot(guild, rawQuery) {
  if (!guild) return "Guild tidak tersedia.";
  const q = String(rawQuery || "").replace(/^@+/, "").trim();
  if (!q) return "Nama role kosong.";
  const qLower = q.toLowerCase();
  const matched = [...guild.roles.cache.values()]
    .filter(r => r.id !== guild.id && (r.name === q || r.name.toLowerCase().includes(qLower)))
    .sort((a, b) => b.position - a.position)
    .slice(0, 3);
  if (matched.length === 0) return `Role "${q}" tidak ditemukan di server.`;
  return matched.map(role => {
    const members = [...role.members.values()].map(m => `${cleanDisplayName(m.displayName) || m.user.username} (<@${m.id}>)`);
    return members.length > 0
      ? `Role \`${role.name}\` (${members.length}): ${members.join(", ")}`
      : `Role \`${role.name}\` (0): tidak ada member yang memakai role ini`;
  }).join("\n");
}

async function fetchAvatarUrl(guild, targetMember, wantsServerIcon) {
  if (wantsServerIcon) return guild.iconURL({ extension: "png", size: 512 }) || null;
  return targetMember?.user?.displayAvatarURL({ extension: "png", size: 512 }) || null;
}

async function fetchRecentChannelContext(message, limit = 8) {
  try {
    const fetched = await message.channel.messages.fetch({ limit });
    const items = [...fetched.values()]
      .filter(m => m.id !== message.id && !m.content.startsWith("!"))
      .reverse()
      .slice(-7)
      .map(m => {
        const name = cleanDisplayName(m.member?.displayName || m.author.globalName || m.author.username);
        const text = formatDiscordTimestamps((m.content || "").trim()).slice(0, 200);
        return text ? `${name} (<@${m.author.id}>): ${text}` : null;
      })
      .filter(Boolean);
    return items.join("\n") || "Tidak ada pesan terbaru.";
  } catch {
    return "Gagal mengambil riwayat channel.";
  }
}

function shouldUseToolModel(prompt, replied, message) {
  const text = `${prompt || ""} ${replied?.content || ""} ${replied?.embed || ""}`.toLowerCase();
  return /\b(role|roles|admin|mod|moderator|perm|permission|izin|join|joined|masuk server|member|siapa|vc|voice|online|offline|spotify|activity|avatar|foto profil|icon|logo server|chat terakhir|riwayat|tendang|kick|dc|disconnect|cabut|masuk vc|join vc|keluar vc|leave|mute|unmute|deafen|undeafen|kunci|lock|unlock|buka vc|akses)\b/i.test(text);
}

const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "lookup_member",
        description: "Cari member/bot di server berdasarkan nama, nickname, username, atau user ID. Gunakan juga untuk mengecek profil, status online, dan aktivitas/Spotify user.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            query: { type: SchemaType.STRING, description: "Nama, nickname, username, atau Discord ID member (bisa 'self' untuk pengirim pesan, atau 'zyro' untuk bot)." },
            include_presence: { type: SchemaType.BOOLEAN, description: "Sertakan status online/offline & aktivitas/Spotify." }
          },
          required: ["query"]
        }
      },
      {
        name: "get_member_roles",
        description: "Ambil daftar role yang dimiliki oleh seorang member/bot tertentu.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            user_id: { type: SchemaType.STRING, description: "Discord ID member jika sudah diketahui." },
            query: { type: SchemaType.STRING, description: "Nama/username member jika user_id belum diketahui (atau 'self')." }
          }
        }
      },
      {
        name: "get_role_members",
        description: "Cari role di server berdasarkan nama/emoji dan lihat siapa saja member yang memakainya.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            role_query: { type: SchemaType.STRING, description: "Nama atau emoji role." }
          },
          required: ["role_query"]
        }
      },
      {
        name: "get_vc_snapshot",
        description: "Ambil kondisi terkini semua voice channel aktif, siapa yang ada di VC, mute/cam/stream, pemegang kunci, status lock, dan owner private VC.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            focus_user_id: { type: SchemaType.STRING, description: "Opsional: ID user yang ingin difokuskan." }
          }
        }
      },
      {
        name: "get_server_avatar",
        description: "Antrikan avatar member atau icon server untuk dilampirkan sebagai file gambar asli pada balasan Discord.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            target_user_id: { type: SchemaType.STRING, description: "Discord ID member yang avatarnya mau dikirim." },
            query: { type: SchemaType.STRING, description: "Nama member jika target_user_id belum diketahui (atau 'self')." },
            server_icon: { type: SchemaType.BOOLEAN, description: "Set true jika ingin mengambil icon/logo server." }
          }
        }
      },
      {
        name: "get_recent_chat",
        description: "Ambil beberapa pesan terakhir di channel ini untuk memahami konteks obrolan.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            limit: { type: SchemaType.NUMBER, description: "Jumlah pesan (maks 10)." }
          }
        }
      },
      {
        name: "get_all_server_roles",
        description: "Ambil daftar seluruh role di server (urut dari posisi tertinggi ke bawah).",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            include_members: { type: SchemaType.BOOLEAN, description: "Sertakan daftar member per role (dibatasi maks 40 per role)." }
          }
        }
      },
      {
        name: "get_member_join_info",
        description: "Ambil info waktu join server, urutan bergabung (jika cache lengkap), dan umur akun member.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            user_id: { type: SchemaType.STRING, description: "Discord ID member." },
            query: { type: SchemaType.STRING, description: "Nama/username member atau 'self'." }
          }
        }
      },
      {
        name: "get_roles_by_permission",
        description: "Cari role di server yang memiliki permission tertentu (misal Administrator, ManageGuild, ModerateMembers).",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            permission: { type: SchemaType.STRING, description: "Nama permission Discord (misal Administrator, ManageGuild, ManageRoles, ManageMessages, KickMembers, BanMembers, ModerateMembers)." },
            include_members: { type: SchemaType.BOOLEAN, description: "Sertakan daftar member per role (dibatasi maks 40 per role)." }
          },
          required: ["permission"]
        }
      },
      {
        name: "disconnect_member",
        description: "Keluarkan member dari voice channel. Hanya pemegang role khusus yang diizinkan.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            user_id: { type: SchemaType.STRING, description: "Discord ID member target." },
            query: { type: SchemaType.STRING, description: "Nama/username member target." },
            reason: { type: SchemaType.STRING, description: "Alasan singkat disconnect." }
          }
        }
      },
      {
        name: "join_vc",
        description: "Masuk ke voice channel tertentu atau VC tempat pengirim pesan berada.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            channel_id: { type: SchemaType.STRING, description: "ID voice channel target (opsional)." },
            channel_query: { type: SchemaType.STRING, description: "Nama voice channel target (opsional)." },
            self_mute: { type: SchemaType.BOOLEAN, description: "Mute diri sendiri saat join." },
            self_deaf: { type: SchemaType.BOOLEAN, description: "Deafen diri sendiri saat join." }
          }
        }
      },
      {
        name: "leave_vc",
        description: "Keluar dari voice channel yang sedang ditempati Zyro.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {}
        }
      },
      {
        name: "set_voice_self_state",
        description: "Atur self-mute dan/atau self-deafen milik Zyro di voice channel aktif.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            self_mute: { type: SchemaType.BOOLEAN, description: "Status self-mute Zyro." },
            self_deaf: { type: SchemaType.BOOLEAN, description: "Status self-deafen Zyro." }
          }
        }
      },
      {
        name: "set_vc_lock",
        description: "Kunci atau buka voice channel. Hanya pemegang kunci aktif (antrean masuk FIFO) yang boleh.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            locked: { type: SchemaType.BOOLEAN, description: "true untuk mengunci, false untuk membuka." },
            channel_id: { type: SchemaType.STRING, description: "ID voice channel target (opsional)." }
          },
          required: ["locked"]
        }
      },
      {
        name: "grant_vc_access",
        description: "Berikan akses masuk ke voice channel yang terkunci untuk member tertentu. Hanya pemegang kunci aktif yang boleh.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            user_id: { type: SchemaType.STRING, description: "Discord ID member." },
            query: { type: SchemaType.STRING, description: "Nama/username member." },
            channel_id: { type: SchemaType.STRING, description: "ID voice channel target (opsional)." }
          }
        }
      },
      {
        name: "revoke_vc_access",
        description: "Cabut akses masuk khusus member di voice channel yang terkunci. Hanya pemegang kunci aktif yang boleh.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            user_id: { type: SchemaType.STRING, description: "Discord ID member." },
            query: { type: SchemaType.STRING, description: "Nama/username member." },
            channel_id: { type: SchemaType.STRING, description: "ID voice channel target (opsional)." }
          }
        }
      }
    ]
  }
];

function extractFunctionCalls(response) {
  const direct = response?.functionCalls?.();
  if (Array.isArray(direct) && direct.length > 0) return direct;
  const parts = response?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return [];
  return parts
    .filter(p => p && p.functionCall && p.functionCall.name)
    .map(p => ({ name: p.functionCall.name, args: p.functionCall.args || {} }));
}

function extractResponseText(response) {
  try {
    const txt = response?.text?.();
    if (typeof txt === "string" && txt.trim()) return txt.trim();
  } catch {}
  const parts = response?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .map(p => (typeof p?.text === "string" ? p.text : ""))
    .join("\n")
    .trim();
}

async function executeGeminiTool(call, { message, memoryKey, queuedAvatarUrls }) {
  const guild = message.guild;
  const args = call.args || {};

  const resolveMemberArg = async (userId, query) => {
    if (userId && /^\d{17,20}$/.test(String(userId))) {
      return guild.members.cache.get(userId) || (await guild.members.fetch(userId).catch(() => null));
    }
    const q = String(query || "").trim();
    if (!q || /^(self|gw|gue|aku|saya)$/i.test(q)) return message.member;
    if (/^(zyro|bot)$/i.test(q)) return guild.members.me;
    const res = await resolveGuildMembers(guild, q);
    if (res.exact.length === 1) {
      return guild.members.fetch(res.exact[0].id).catch(() => null);
    }
    return { __lookupResult: res };
  };

  const resolveTargetVc = async (channelId, channelQuery) => {
    if (channelId && /^\d{17,20}$/.test(String(channelId))) {
      const ch = guild.channels.cache.get(channelId) || (await guild.channels.fetch(channelId).catch(() => null));
      return ch?.isVoiceBased() ? ch : null;
    }
    if (channelQuery) {
      const q = String(channelQuery).toLowerCase().trim();
      const found = [...guild.channels.cache.values()].find(ch => ch.isVoiceBased() && ch.name.toLowerCase().includes(q));
      if (found) return found;
    }
    return message.member?.voice?.channel || null;
  };

  switch (call.name) {
    case "lookup_member": {
      const resolved = await resolveMemberArg(args.user_id, args.query);
      if (resolved && resolved.__lookupResult) {
        const { exact, fuzzy, notFound } = resolved.__lookupResult;
        if (notFound) return { found: false, message: `Member "${args.query}" tidak ditemukan di server.` };
        const pool = exact.length > 0 ? exact : fuzzy;
        return {
          found: true,
          ambiguous: pool.length > 1,
          candidates: pool.slice(0, 6).map(c => ({
            id: c.id,
            displayName: c.displayName,
            username: c.username,
            isBot: c.isBot
          }))
        };
      }
      if (!resolved) return { found: false, message: "Member tidak ditemukan." };
      lastResolvedTarget.set(memoryKey, { kind: "member", id: resolved.id, displayName: cleanDisplayName(resolved.displayName) || resolved.user.username, at: Date.now() });
      const info = {
        found: true,
        id: resolved.id,
        mention: `<@${resolved.id}>`,
        displayName: cleanDisplayName(resolved.displayName) || resolved.user.username,
        isBot: resolved.user.bot,
        vcChannel: resolved.voice?.channel?.name || null
      };
      if (args.include_presence !== false) {
        info.presence = buildPresenceSnapshot(resolved);
      }
      return info;
    }

    case "get_all_server_roles": {
      await ensureMembersCached(guild);
      const includeMembers = Boolean(args.include_members);
      const roles = [...guild.roles.cache.values()]
        .filter(r => r.id !== guild.id)
        .sort((a, b) => b.position - a.position)
        .slice(0, 50)
        .map(r => {
          const item = { id: r.id, name: r.name, position: r.position, memberCount: r.members.size };
          if (includeMembers) {
            const list = [...r.members.values()].map(m => ({ id: m.id, name: cleanDisplayName(m.displayName) || m.user.username }));
            item.members = list.slice(0, 40);
            item.truncated = list.length > 40;
          }
          return item;
        });
      return { count: roles.length, roles };
    }

    case "get_member_join_info": {
      const hasExplicitTarget = Boolean(args.user_id || String(args.query || "").trim());
      const last = lastResolvedTarget.get(memoryKey);
      let member = hasExplicitTarget ? await resolveMemberArg(args.user_id, args.query) : null;
      if (!hasExplicitTarget && last?.kind === "member") {
        member = guild.members.cache.get(last.id) || (await guild.members.fetch(last.id).catch(() => null));
      }
      if (member && member.__lookupResult) {
        return { found: false, candidates: (member.__lookupResult.exact.length ? member.__lookupResult.exact : member.__lookupResult.fuzzy).slice(0, 6) };
      }
      if (!member) return { found: false, message: "Member tidak ditemukan." };
      const joinedTs = member.joinedTimestamp || 0;
      const cacheComplete = guild.members.cache.size >= guild.memberCount;
      const joinRank = joinedTs && cacheComplete
        ? [...guild.members.cache.values()].filter(m => (m.joinedTimestamp || 0) > 0 && (m.joinedTimestamp || 0) <= joinedTs).length
        : null;
      return {
        found: true,
        id: member.id,
        displayName: cleanDisplayName(member.displayName) || member.user.username,
        joinedAt: member.joinedAt ? member.joinedAt.toISOString() : null,
        joinRank,
        accountCreatedAt: member.user.createdAt.toISOString()
      };
    }

    case "get_roles_by_permission": {
      const perm = String(args.permission || "").trim();
      if (!DISCORD_PERM_WHITELIST.has(perm)) {
        return { error: `Permission tidak valid/diizinkan: ${perm}`, allowed: [...DISCORD_PERM_WHITELIST] };
      }
      await ensureMembersCached(guild);
      const includeMembers = Boolean(args.include_members);
      const flag = PermissionsBitField.Flags[perm];
      const roles = [...guild.roles.cache.values()]
        .filter(r => r.id !== guild.id && r.permissions.has(flag))
        .sort((a, b) => b.position - a.position)
        .map(r => {
          const item = { id: r.id, name: r.name, position: r.position, memberCount: r.members.size };
          if (includeMembers) {
            const list = [...r.members.values()].map(m => ({ id: m.id, name: cleanDisplayName(m.displayName) || m.user.username }));
            item.members = list.slice(0, 40);
            item.truncated = list.length > 40;
          }
          return item;
        });
      return { permission: perm, count: roles.length, roles };
    }

    case "get_member_roles": {
      const last = lastResolvedTarget.get(memoryKey);
      let member = await resolveMemberArg(args.user_id, args.query);
      if (!member && last?.kind === "member") {
        member = guild.members.cache.get(last.id) || (await guild.members.fetch(last.id).catch(() => null));
      }
      if (member && member.__lookupResult) {
        return { found: false, candidates: (member.__lookupResult.exact.length ? member.__lookupResult.exact : member.__lookupResult.fuzzy).slice(0, 6) };
      }
      if (!member) return { found: false, snapshot: "Target member tidak ditemukan." };
      lastResolvedTarget.set(memoryKey, { kind: "member", id: member.id, displayName: cleanDisplayName(member.displayName) || member.user.username, at: Date.now() });
      return { found: true, snapshot: buildRoleSnapshot(guild, member) };
    }

    case "get_role_members": {
      return { snapshot: buildRoleMembersSnapshot(guild, args.role_query) };
    }

    case "get_vc_snapshot": {
      const focus = args.focus_user_id ? (guild.members.cache.get(args.focus_user_id) || (await guild.members.fetch(args.focus_user_id).catch(() => null))) : null;
      return { snapshot: buildVcSnapshot(guild, focus) };
    }

    case "get_server_avatar": {
      const wantsIcon = Boolean(args.server_icon);
      const last = lastResolvedTarget.get(memoryKey);
      let target = wantsIcon ? null : await resolveMemberArg(args.target_user_id, args.query);
      if (!wantsIcon && !target && last?.kind === "member") {
        target = guild.members.cache.get(last.id) || (await guild.members.fetch(last.id).catch(() => null));
      }
      if (!wantsIcon && target && target.__lookupResult) {
        return { found: false, candidates: (target.__lookupResult.exact.length ? target.__lookupResult.exact : target.__lookupResult.fuzzy).slice(0, 6) };
      }
      const url = await fetchAvatarUrl(guild, target, wantsIcon);
      if (!url) return { found: false, message: "Avatar/icon tidak tersedia." };
      if (queuedAvatarUrls.length < 5 && !queuedAvatarUrls.includes(url)) queuedAvatarUrls.push(url);
      if (wantsIcon) {
        lastResolvedTarget.set(memoryKey, { kind: "guild", id: guild.id, displayName: guild.name, at: Date.now() });
      } else if (target) {
        lastResolvedTarget.set(memoryKey, { kind: "member", id: target.id, displayName: cleanDisplayName(target.displayName) || target.user.username, at: Date.now() });
      }
      return { found: true, queued_as_attachment: true, target_id: wantsIcon ? "guild_icon" : target?.id };
    }

    case "get_recent_chat": {
      const limit = Math.min(Math.max(Number(args.limit) || 7, 1), 10);
      return { messages: await fetchRecentChannelContext(message, limit) };
    }

    case "disconnect_member": {
      const hasRole = Boolean(message.member?.roles?.cache?.has(VC_KICK_ROLE_ID));
      if (!hasRole) {
        return { allowed: false, reason: "missing_required_role", required_role_id: VC_KICK_ROLE_ID };
      }
      if (!guild.members.me?.permissions.has(PermissionsBitField.Flags.MoveMembers)) {
        return { ok: false, reason: "bot_missing_move_members_permission" };
      }

      const last = lastResolvedTarget.get(memoryKey);
      let target = await resolveMemberArg(args.user_id, args.query);
      if (!target && last?.kind === "member") {
        target = guild.members.cache.get(last.id) || (await guild.members.fetch(last.id).catch(() => null));
      }
      if (target && target.__lookupResult) {
        return { ok: false, ambiguous: true, candidates: (target.__lookupResult.exact.length ? target.__lookupResult.exact : target.__lookupResult.fuzzy).slice(0, 6) };
      }
      if (!target) return { ok: false, reason: "target_not_found" };
      if (!target.voice?.channel) return { ok: false, reason: "target_not_in_vc", target_id: target.id };

      const vcName = target.voice.channel.name;
      const reason = String(args.reason || "Disconnected by Zyro").slice(0, 200);
      await target.voice.disconnect(reason);
      return { ok: true, disconnected_user_id: target.id, channel_name: vcName };
    }

    case "join_vc": {
      const vc = await resolveTargetVc(args.channel_id, args.channel_query);
      if (!vc) return { ok: false, reason: "vc_not_found_or_user_not_in_vc" };

      const existingConn = getVoiceConnection(guild.id);
      const selfMute = args.self_mute !== undefined ? Boolean(args.self_mute) : Boolean(guild.members.me?.voice?.selfMute);
      const selfDeaf = args.self_deaf !== undefined ? Boolean(args.self_deaf) : Boolean(guild.members.me?.voice?.selfDeaf);

      if (existingConn && existingConn.joinConfig.channelId === vc.id) {
        existingConn.rejoin({ channelId: vc.id, selfMute, selfDeaf });
      } else {
        joinVoiceChannel({
          channelId: vc.id,
          guildId: guild.id,
          adapterCreator: guild.voiceAdapterCreator,
          selfMute,
          selfDeaf
        });
      }
      return { ok: true, channel_id: vc.id, channel_name: vc.name, self_mute: selfMute, self_deaf: selfDeaf };
    }

    case "leave_vc": {
      const conn = getVoiceConnection(guild.id);
      const currentVcId = conn?.joinConfig?.channelId || guild.members.me?.voice?.channelId || null;
      if (!conn && !currentVcId) return { ok: false, reason: "not_in_vc" };
      if (conn) conn.destroy();
      else if (guild.members.me?.voice?.channel) await guild.members.me.voice.disconnect().catch(() => {});
      return { ok: true, left_channel_id: currentVcId };
    }

    case "set_voice_self_state": {
      const conn = getVoiceConnection(guild.id);
      const currentVcId = conn?.joinConfig?.channelId || guild.members.me?.voice?.channelId;
      if (!currentVcId) return { ok: false, reason: "zyro_not_in_vc" };

      const selfMute = args.self_mute !== undefined ? Boolean(args.self_mute) : Boolean(guild.members.me?.voice?.selfMute);
      const selfDeaf = args.self_deaf !== undefined ? Boolean(args.self_deaf) : Boolean(guild.members.me?.voice?.selfDeaf);

      if (conn) {
        conn.rejoin({ channelId: currentVcId, selfMute, selfDeaf });
      } else {
        joinVoiceChannel({
          channelId: currentVcId,
          guildId: guild.id,
          adapterCreator: guild.voiceAdapterCreator,
          selfMute,
          selfDeaf
        });
      }
      return { ok: true, channel_id: currentVcId, self_mute: selfMute, self_deaf: selfDeaf };
    }

    case "set_vc_lock": {
      const vc = await resolveTargetVc(args.channel_id, null);
      if (!vc) return { ok: false, reason: "vc_not_found_or_user_not_in_vc" };

      const controllerId = getActiveVcController(vc);
      if (!controllerId || controllerId !== message.author.id) {
        return { allowed: false, reason: "not_vc_keyholder", keyholder_id: controllerId || null };
      }

      const wantLock = Boolean(args.locked);
      if (!wantLock) {
        await unlockVoiceChannel(vc, { clearStatus: true });
        return { ok: true, locked: false, channel_id: vc.id, channel_name: vc.name };
      }

      const existingLock = vcLockState.get(vc.id) || { grantedUsers: [] };
      await vc.permissionOverwrites.edit(guild.roles.everyone.id, { Connect: false }).catch(() => {});
      if (DEFAULTROLEID) await vc.permissionOverwrites.edit(DEFAULTROLEID, { Connect: false }).catch(() => {});
      if (CHILLROLEID) await vc.permissionOverwrites.edit(CHILLROLEID, { Connect: false }).catch(() => {});
      await vc.permissionOverwrites.edit(client.user.id, { ViewChannel: true, Connect: true }).catch(() => {});

      vcLockState.set(vc.id, {
        locked: true,
        lockedBy: message.author.id,
        lockedAt: Date.now(),
        grantedUsers: existingLock.grantedUsers || []
      });

      const holderName = cleanDisplayName(message.member?.displayName || message.author.globalName || message.author.username);
      if (holderName) await setVoiceStatus(vc.id, holderName).catch(() => {});

      return { ok: true, locked: true, channel_id: vc.id, channel_name: vc.name, keyholder_id: controllerId };
    }

    case "grant_vc_access":
    case "revoke_vc_access": {
      const vc = await resolveTargetVc(args.channel_id, null);
      if (!vc) return { ok: false, reason: "vc_not_found_or_user_not_in_vc" };

      const controllerId = getActiveVcController(vc);
      if (!controllerId || controllerId !== message.author.id) {
        return { allowed: false, reason: "not_vc_keyholder", keyholder_id: controllerId || null };
      }

      const target = await resolveMemberArg(args.user_id, args.query);
      if (target && target.__lookupResult) {
        return { ok: false, ambiguous: true, candidates: (target.__lookupResult.exact.length ? target.__lookupResult.exact : target.__lookupResult.fuzzy).slice(0, 6) };
      }
      if (!target) return { ok: false, reason: "target_not_found" };

      const lockInfo = vcLockState.get(vc.id) || { locked: false, lockedBy: controllerId, lockedAt: Date.now(), grantedUsers: [] };
      const grantedSet = new Set(lockInfo.grantedUsers || []);

      if (call.name === "grant_vc_access") {
        await vc.permissionOverwrites.edit(target.id, { ViewChannel: true, Connect: true }).catch(() => {});
        grantedSet.add(target.id);
        vcLockState.set(vc.id, { ...lockInfo, grantedUsers: [...grantedSet] });
        return { ok: true, action: "granted", target_user_id: target.id, channel_id: vc.id };
      } else {
        const ow = vc.permissionOverwrites.cache.get(target.id);
        if (ow) await ow.delete("Revoked VC access").catch(() => {});
        grantedSet.delete(target.id);
        vcLockState.set(vc.id, { ...lockInfo, grantedUsers: [...grantedSet] });
        return { ok: true, action: "revoked", target_user_id: target.id, channel_id: vc.id };
      }
    }

    default:
      return { error: `Unknown tool: ${call.name}` };
  }
}

function shouldTriggerAmbientReply(message) {
  if (!message?.channel?.id || message.channel.type !== ChannelType.GuildText) return false;
  if (AMBIENT_BLOCKED_CHANNELS.has(message.channel.id)) return false;
  if (message.author.bot || message.mentions.everyone || message.mentions.roles.size > 0) return false;
  const cleanText = (message.content || "").trim();
  if (cleanText.length < 12 || cleanText.startsWith("/") || cleanText.startsWith("!")) return false;
  const lastAmbient = ambientCooldown.get(message.channel.id) || 0;
  if (Date.now() - lastAmbient < AMBIENT_COOLDOWN_MS) return false;
  return Math.random() < AMBIENT_REPLY_CHANCE;
}

// ==== Server Stats Helpers ====
async function buildServerStatsEmbed(guild) {
  const total = guild.memberCount;
  const humans = guild.members.cache.filter(m => !m.user.bot).size;
  const bots = guild.members.cache.filter(m => m.user.bot).size;
  const LinkServer = "https://discord.gg/crwPjHMf36";
  const inVoice = guild.members.cache.filter(m => m.voice?.channel).size;

  const createdTimestamp = Math.floor(guild.createdTimestamp / 1000);
  const ageInDays = Math.floor((Date.now() - guild.createdTimestamp) / (1000 * 60 * 60 * 24));
  const ageText = ageInDays > 365 ? `${(ageInDays / 365).toFixed(1)} years` : `${ageInDays} days`;

  return new EmbedBuilder()
    .setTitle("`📊` | Server Information")
    .setColor(0x0000FF)
    .setDescription(`**Server Created:**\n<t:${createdTimestamp}:F>\n\n**Server Age:**\n${ageText}`)
    .addFields(
      { name: "**Total Members:**", value: `${total}`, inline: false },
      { name: "**Total Humans:**", value: `${humans}`, inline: false },
      { name: "**Total Bots:**", value: `${bots}`, inline: false },
      { name: "**Members in Voice:**", value: `${inVoice}`, inline: false },
      { name: "**Server Link:**", value: `${LinkServer}`, inline: false }
    )
    .setFooter(autoFooter(guild))
    .setTimestamp();
}

async function initStats() {
  const channel = await client.channels.fetch(STATSCHANNELID).catch(() => null);
  if (!channel?.guild) return;
  const guild = channel.guild;
  const history = await channel.messages.fetch({ limit: 20 });
  statsMessage = history.find(msg => msg.author.id === client.user.id && msg.embeds[0]?.title === "`📊` | Server Information");
  const embed = await buildServerStatsEmbed(guild);
  if (statsMessage) await statsMessage.edit({ embeds: [embed] });
  else statsMessage = await channel.send({ embeds: [embed] });
}

// ==== VC Countdown & Refresh Helpers ====
function cancelCountdownEmbed(vc) {
  if (!vc) return;
  vcCountdownEndAt.delete(vc.id);
  if (activeEmbeds.has(vc.id)) {
    activeEmbeds.get(vc.id).delete().catch(() => {});
    activeEmbeds.delete(vc.id);
  }
  if (activeIntervals.has(vc.id)) {
    clearInterval(activeIntervals.get(vc.id));
    activeIntervals.delete(vc.id);
  }
}

function startCountdownEmbed(vc) {
  if (!vc || activeIntervals.has(vc.id)) return;
  const soloUser = vc.members.filter(m => !m.user.bot && !exemptIds.has(m.id)).first();
  if (!soloUser) {
    cancelCountdownEmbed(vc);
    return;
  }
  const endAt = Date.now() + 300 * 1000;
  vcCountdownEndAt.set(vc.id, endAt);
  let hue = 0;
  const mention = soloUser.toString();
  const initialSeconds = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  const embed = new EmbedBuilder()
    .setTitle("`⏳` Timer Started")
    .setDescription(`You're alone in voice channel! Disconnecting in ${formatTime(initialSeconds)}...`)
    .setColor(hsvToHex(hue, 1, 1))
    .setFooter({ text: "Want to stay connected? Invite friends or a bot" });

  vc.send({ content: mention, embeds: [embed] }).then(msg => {
    activeEmbeds.set(vc.id, msg);
    const interval = setInterval(() => {
      const targetEnd = vcCountdownEndAt.get(vc.id) || endAt;
      const secondsLeft = Math.max(0, Math.ceil((targetEnd - Date.now()) / 1000));
      hue = (hue + 5) % 360;
      const updatedEmbed = EmbedBuilder.from(embed)
        .setDescription(`You're alone in voice channel! Disconnecting in ${formatTime(secondsLeft)}...`)
        .setColor(hsvToHex(hue, 1, 1));
      msg.edit({ content: mention, embeds: [updatedEmbed] }).catch(() => {});
      if (secondsLeft <= 0) {
        clearInterval(interval);
        vcCountdownEndAt.delete(vc.id);
        activeEmbeds.delete(vc.id);
        activeIntervals.delete(vc.id);
        recentAutoDisconnects.set(soloUser.id, Date.now());
        msg.delete().catch(() => {});
        soloUser.voice.disconnect().catch(() => null);
        setTimeout(() => {
          const randomMessages = [
            "Lupa muter lagu lagi atau ketiduran? lama banget diemnya, jadi gw keluarin aja ya",
            "Diem mulu udah 5 menit… ketiduran ya? Yaudah ku keluarin aja.",
            "Tidur itu di kasur, bukan di Discord. Istirahatin device sana, biar ga meledak.",
            "Gaada pergerakan sama sekali, kayanya lu tidur. Jadi gw keluarin nih."
          ];
          const disconnectEmbed = new EmbedBuilder()
            .setTitle("`🚫` Disconnected from voice channel")
            .setDescription(getRandom(randomMessages))
            .setColor("#ff0000")
            .setFooter({ text: "Want to rejoin?" });
          vc.send({ content: soloUser.toString(), embeds: [disconnectEmbed], components: [row] }).catch(() => null);
        }, 300);
        userJoinTimestamps.delete(soloUser.id);
        vcTimers.delete(soloUser.id);
        setTimeout(() => recentAutoDisconnects.delete(soloUser.id), 3000);
      }
    }, 1000);
    activeIntervals.set(vc.id, interval);
  }).catch(() => {
    vcCountdownEndAt.delete(vc.id);
  });
}

function updateVCTimer(vc) {
  if (!vc) return;
  const members = [...vc.members.values()];
  const normalUsers = members.filter(member => !member.user.bot && !exemptIds.has(member.id));
  const hasExemptCompanion = members.some(member => exemptIds.has(member.id));

  if (hasExemptCompanion) {
    normalUsers.forEach(user => {
      vcTimers.delete(user.id);
      userJoinTimestamps.delete(user.id);
    });
    cancelCountdownEmbed(vc);
    return;
  }

  if (normalUsers.length === 1) {
    vcTimers.delete(normalUsers[0].id);
    startCountdownEmbed(vc);
    return;
  }

  normalUsers.forEach(user => vcTimers.delete(user.id));
  cancelCountdownEmbed(vc);
}

async function refreshVC(vcId) {
  try {
    const vc = await client.channels.fetch(vcId).catch(() => null);
    if (!vc || !vc.isVoiceBased()) return;
    const guild = vc.guild;
    const voiceStates = guild.voiceStates.cache.filter(state => state.channelId === vcId);
    const members = [...voiceStates.values()].map(s => guild.members.cache.get(s.id)).filter(Boolean);
    const normalUsers = members.filter(m => !m.user.bot && !exemptIds.has(m.id));
    const hasExemptCompanion = members.some(m => exemptIds.has(m.id));
    if (hasExemptCompanion) {
      normalUsers.forEach(u => { vcTimers.delete(u.id); userJoinTimestamps.delete(u.id); });
      cancelCountdownEmbed(vc);
      return;
    }
    if (normalUsers.length === 1) {
      vcTimers.delete(normalUsers[0].id);
      startCountdownEmbed(vc);
      return;
    }
    normalUsers.forEach(u => vcTimers.delete(u.id));
    cancelCountdownEmbed(vc);
  } catch (error) {
    console.error(`❌ Gagal refresh VC ${vcId}:`, error);
  }
}

function isIgnorableNetworkError(err) {
  const targets = [err, err?.cause].filter(Boolean);
  const ignoredCodes = new Set(["UND_ERR_CONNECT_TIMEOUT", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT", "UND_ERR_SOCKET", "EAI_AGAIN", "ENOTFOUND", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH", "EPIPE"]);
  const ignoredPhrases = ["ConnectTimeoutError", "Connect Timeout Error", "HeadersTimeoutError", "BodyTimeoutError", "UND_ERR_CONNECT_TIMEOUT", "EAI_AGAIN", "ENOTFOUND", "getaddrinfo", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH", "fetch failed", "socket hang up", "GuildMembersTimeout", "Members didn't arrive in time"];
  return targets.some(target => {
    const combined = `${target?.name || ""} ${target?.code || ""} ${target?.message || ""}`;
    return ignoredCodes.has(String(target?.code || "")) || ignoredPhrases.some(p => combined.includes(p));
  });
}

function safeConsoleError(...args) {
  if (args.some(arg => isIgnorableNetworkError(arg))) return;
  console.error(...args);
}


// ===== 6. SLASH COMMANDS =====
const Commands = [
  new SlashCommandBuilder().setName("region").setDescription("Ubah region voice channel kamu").toJSON(),
  new SlashCommandBuilder().setName("test").setDescription("Buat test bot aktif atau ngga").toJSON(),
  new SlashCommandBuilder().setName("linkdc").setDescription("Dapetin link Discord server").toJSON(),
  new SlashCommandBuilder().setName("playlist").setDescription("Kelola playlist kustom")
    .addSubcommand(sub => sub.setName("show").setDescription("Lihat semua playlist"))
    .addSubcommand(sub => sub.setName("add").setDescription("Tambah playlist baru")
      .addStringOption(opt => opt.setName("nama").setDescription("Nama playlist").setRequired(true))
      .addStringOption(opt => opt.setName("link").setDescription("Link playlist Spotify").setRequired(true)))
    .addSubcommand(sub => sub.setName("delete").setDescription("Hapus playlist")
      .addStringOption(opt => opt.setName("playlist").setDescription("Pilih playlist").setRequired(true).setAutocomplete(true))).toJSON(),
  new SlashCommandBuilder().setName("font").setDescription("Ubah teks jadi gaya server")
    .addStringOption(option => option.setName("teks").setDescription("Teks yang mau diubah").setRequired(true)).toJSON(),
  new SlashCommandBuilder().setName("emoji").setDescription("Kelola emoji server")
    .addSubcommand(sub => sub.setName("add").setDescription("Tambah emoji baru")
      .addStringOption(option => option.setName("nama").setDescription("Nama emoji").setRequired(true).setMaxLength(32).setMinLength(2))
      .addAttachmentOption(option => option.setName("file").setDescription("Upload gambar").setRequired(true)))
    .addSubcommand(sub => sub.setName("delete").setDescription("Hapus emoji dari server")
      .addStringOption(option => option.setName("emoji").setDescription("Pilih emoji").setRequired(true).setAutocomplete(true))).toJSON(),
  new SlashCommandBuilder().setName("delete").setDescription("Hapus pesan di channel ini")
    .addIntegerOption(option => option.setName("amount").setDescription("Jumlah pesan (1-100)").setMinValue(1).setMaxValue(100))
    .addStringOption(option => option.setName("message_id").setDescription("ID pesan spesifik")).toJSON(),
  new SlashCommandBuilder().setName("send").setDescription("Kirim pesan ke channel ini (Admin Only)")
    .addStringOption(option => option.setName("pesan").setDescription("Isi pesan").setRequired(true))
    .addBooleanOption(option => option.setName("embed").setDescription("Kirim sebagai embed?"))
    .addStringOption(option => option.setName("warna").setDescription("Warna embed").addChoices(
      { name: "Biru (#0000ff)", value: "0000ff" },
      { name: "Merah (#ff0000)", value: "ff0000" },
      { name: "Hijau (#00ff00)", value: "00ff00" }))
    .addAttachmentOption(option => option.setName("file").setDescription("Upload file")).toJSON(),
  new SlashCommandBuilder().setName("set").setDescription("Atur konfigurasi bot")
    .addSubcommand(sub => sub.setName("status").setDescription("Ganti status voice channel")
      .addStringOption(option => option.setName("edit").setDescription("Status baru").setRequired(true))
      .addStringOption(option => option.setName("gaya").setDescription("Gaya teks").addChoices(
        { name: "Tebal", value: "bold" },
        { name: "Miring", value: "italic" },
        { name: "Tebal Miring", value: "bold_italic" })))
    .addSubcommand(sub => sub.setName("afk").setDescription("Aktifkan status AFK")
      .addStringOption(opt => opt.setName("reason").setDescription("Alasan AFK"))
      .addAttachmentOption(opt => opt.setName("foto").setDescription("Upload foto"))).toJSON()
];

const rest = new REST({ version: "10" }).setToken(TOKEN);
(async () => {
  try {
    console.log("🚀 Registering slash commands...");
    await rest.put(Routes.applicationGuildCommands("1421591621165650074", "1396149441513132155"), { body: Commands });
    console.log("✅ Slash commands ready!");
  } catch (err) {
    console.error("❌ Error register:", err);
  }
})();


// ===== 7. EVENT HANDLERS =====
client.once(Events.ClientReady, async () => {
  console.log(`✅ ${client.user.tag} udah online!`);
  updateStatus();
  setInterval(updateStatus, 10000);
  await initStats();
  setInterval(initStats, 60 * 1000);

  const btnChannel = await client.channels.fetch(ROLEBUTTONCHANNELID).catch(() => null);
  if (btnChannel?.isTextBased()) {
    const history = await btnChannel.messages.fetch({ limit: 50 }).catch(() => []);
    const oldButtonMsg = history.find?.(m => m.author.id === client.user.id && m.components.some(r => r.components.some(c => c.customId === "verifikasi")));
    if (oldButtonMsg) await oldButtonMsg.delete().catch(() => {});
    const verifRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("verifikasi").setLabel("Klik untuk Verifikasi").setStyle(ButtonStyle.Success)
    );
    const embed = new EmbedBuilder().setColor(0x0000FF).setTitle("Verifikasi Disini").setDescription("Gunakan tombol di bawah ini untuk membuka akses ke channel lainnya.").setFooter(autoFooter(btnChannel.guild));
    await btnChannel.send({ embeds: [embed], components: [verifRow] }).catch(console.error);
  }

  const toggleChannel = await client.channels.fetch(TOGGLE_ROLE_CHANNEL_ID).catch(() => null);
  if (toggleChannel?.isTextBased()) {
    const oldMessages = await toggleChannel.messages.fetch({ limit: 10 });
    const oldToggle = oldMessages.find(m => m.author.id === client.user.id && m.embeds[0]?.title === "**Citer Sialan**");
    if (oldToggle) await oldToggle.delete().catch(() => {});
    const embed = new EmbedBuilder().setColor(0x0000FF).setTitle("**Citer Sialan**").setDescription("Gunakan tombol di bawah ini untuk membuka akses ke channel cit rolnuk.").setFooter(autoFooter(toggleChannel.guild));
    const toggleRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("ambil_role").setLabel("Ambil Role").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("hapus_role").setLabel("Hapus Role").setStyle(ButtonStyle.Danger)
    );
    await toggleChannel.send({ embeds: [embed], components: [toggleRow] });
  }

  const customRoleChannel = await client.channels.fetch("1445771432398422128").catch(() => null);
  if (customRoleChannel?.isTextBased()) {
    const panelEmbed = new EmbedBuilder()
      .setTitle("Design Your Role")
      .setDescription(
        "**Cara membuat role:**\n" +
        "Klik **Buat Role** → isi form:\n" +
        "• Target: Me atau ID/Username\n" +
        '(Ketik "Me" buat ngasih role ke diri sendiri)\n' +
        "• Emoji: (Contoh: `⭐`)\n" +
        "• Nama: (Contoh: Anu)\n" +
        "• Warna: (Contoh: #00FF00)\n" +
        "Nanti jadinya kaya gini: **`! ⭐ | Anu`**\n" +
        "([Ambil warna disini](https://www.computerhope.com/htmcolor.htm))\n\n" +
        "Klik tombol **Hapus Role** untuk menghapus role dirimu sendiri"
      )
      .setColor(0x0000ff)
      .setFooter(autoFooter(customRoleChannel.guild));
    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("openRoleForm").setLabel("Buat Role").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("deleteRole").setLabel("Hapus Role").setStyle(ButtonStyle.Danger)
    );
    try {
      const msg = await customRoleChannel.messages.fetch("1451193224260747378");
      await msg.edit({ embeds: [panelEmbed], components: [buttons] });
    } catch {
      await customRoleChannel.send({ embeds: [panelEmbed], components: [buttons] });
    }
  }

  setInterval(async () => {
    const now = Date.now();
    for (const [userId, lastClick] of emojiCooldown) {
      if (now - lastClick >= COOLDOWN_TIME) {
        for (const [channelId, data] of privateVcData.entries()) {
          if (data?.ownerId === userId) {
            const channel = client.channels.cache.get(channelId);
            if (channel) await updateChannelEmbed(channel, userId).catch(() => {});
          }
        }
        emojiCooldown.delete(userId);
      }
    }
    for (const [userId, lastClick] of renameCooldown) {
      if (now - lastClick >= COOLDOWN_TIME) {
        for (const [channelId, data] of privateVcData.entries()) {
          if (data?.ownerId === userId) {
            const channel = client.channels.cache.get(channelId);
            if (channel) await updateChannelEmbed(channel, userId).catch(() => {});
          }
        }
        renameCooldown.delete(userId);
      }
    }
  }, 1000);

  for (const vcId of musicVCs) await refreshVC(vcId);
  console.log("✅ Bot ready! - Full features + Gemini tool-calling active!");
});

client.on(Events.MessageDelete, m => { if (m?.id) { stopPlaylistCollectorIfDeleted(m.id); stopPromptCollectorIfDeleted(m.id); } });
client.on(Events.MessageBulkDelete, ms => { if (ms) for (const id of ms.keys()) { stopPlaylistCollectorIfDeleted(id); stopPromptCollectorIfDeleted(id); } });
client.on(Events.ChannelDelete, channel => {
  if (!channel?.id) return;
  cancelCountdownEmbed(channel);
  vcJoinQueue.delete(channel.id);
  vcLockState.delete(channel.id);
  vcStatusLastSent.delete(channel.id);
  const statusTimer = vcStatusDebounceTimers.get(channel.id);
  if (statusTimer) {
    clearTimeout(statusTimer);
    vcStatusDebounceTimers.delete(channel.id);
  }
  const delTimer = privateVcDeleteTimers.get(channel.id);
  if (delTimer) {
    clearTimeout(delTimer);
    privateVcDeleteTimers.delete(channel.id);
  }
});

client.on(Events.GuildMemberAdd, async member => {
  await member.roles.add(DEFAULTROLEID).catch(() => {});
  await initStats();
  const channel = client.channels.cache.get("1413141437931065375");
  if (channel) {
    await channel.send({
      content: `<@${member.id}> has just joined the ${member.guild.name}`,
      embeds: [
        new EmbedBuilder()
          .setTitle("Welcome in, make yourself at home 🤝")
          .setDescription("Get Access Here → <#1411746818034896928>")
          .setColor(0x0000FF)
          .setImage("https://cdn.discordapp.com/attachments/1421152765333213234/1443157857552961598/tenor.gif")
      ]
    });
  }
});
client.on(Events.GuildMemberRemove, () => initStats());

// ==== InteractionCreate (Slash, Buttons, Modals, Select) ====
client.on("interactionCreate", async interaction => {
  if (interaction.isAutocomplete() && interaction.commandName === "playlist") {
    const filtered = Array.from(playlistDB.entries())
      .map(([id, data]) => ({ name: data.nama.slice(0, 100), value: id }))
      .filter(p => p.name.toLowerCase().includes(interaction.options.getFocused().toLowerCase()))
      .slice(0, 25);
    return interaction.respond(filtered);
  }
  if (interaction.isAutocomplete() && interaction.commandName === "emoji") {
    const q = interaction.options.getFocused().toLowerCase();
    const filtered = interaction.guild.emojis.cache
      .map(e => ({ name: `${e.name} (${e})`, value: e.id }))
      .filter(e => e.name.toLowerCase().includes(q))
      .slice(0, 25);
    return interaction.respond(filtered);
  }

  if (interaction.isButton()) {
    if (interaction.customId === "verifikasi") {
      if (interaction.member.roles.cache.has(DEFAULTROLEID)) {
        await interaction.member.roles.remove(DEFAULTROLEID).catch(() => {});
      }
      await interaction.member.roles.add(CHILLROLEID).catch(() => {});
      return interaction.reply({
        content: "Kamu sudah terverifikasi, have fun!\nMasuk kesini kalo mau bikin role sendiri:\n<#1445771432398422128>",
        flags: MessageFlags.Ephemeral
      });
    }
    if (interaction.customId === "ambil_role") {
      const role = interaction.guild.roles.cache.get(TOGGLE_ROLE_ID);
      if (!role) return interaction.reply({ content: "Role tidak ditemukan.", flags: MessageFlags.Ephemeral });
      if (interaction.member.roles.cache.has(role.id)) return interaction.reply({ content: "Kamu udah punya rolenya", flags: MessageFlags.Ephemeral });
      await interaction.member.roles.add(role);
      return interaction.reply({ content: "Role berhasil ditambahkan.", flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId === "hapus_role") {
      const role = interaction.guild.roles.cache.get(TOGGLE_ROLE_ID);
      if (!role) return interaction.reply({ content: "Role tidak ditemukan.", flags: MessageFlags.Ephemeral });
      if (!interaction.member.roles.cache.has(role.id)) return interaction.reply({ content: "Kamu belum punya rolenya", flags: MessageFlags.Ephemeral });
      await interaction.member.roles.remove(role);
      return interaction.reply({ content: "Role berhasil dihapus.", flags: MessageFlags.Ephemeral });
    }
    if (interaction.customId.startsWith("emoji_")) {
      const channelId = interaction.customId.replace("emoji_", "");
      const channel = interaction.guild.channels.cache.get(channelId);
      if (!channel) return interaction.reply({ content: "❌ Channel tidak ditemukan.", flags: MessageFlags.Ephemeral });
      if (privateVcData.get(channelId)?.ownerId !== interaction.user.id) {
        return interaction.reply({ content: "❌ Hanya pemilik channel yang bisa mengganti emoji.", flags: MessageFlags.Ephemeral });
      }
      const lastEmoji = emojiCooldown.get(interaction.user.id);
      if (lastEmoji && Date.now() - lastEmoji < COOLDOWN_TIME) {
        const remaining = Math.ceil((COOLDOWN_TIME - (Date.now() - lastEmoji)) / 1000);
        return interaction.reply({ content: `⏳ Tunggu **${remaining} detik** lagi.`, flags: MessageFlags.Ephemeral });
      }
      emojiCooldown.set(interaction.user.id, Date.now());
      await updateChannelEmbed(channel, interaction.user.id);
      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`selectEmoji_${channelId}`)
        .setPlaceholder("Pilih emoji baru")
        .addOptions(
          { label: "AFK", value: "💤", emoji: "💤" },
          { label: "Musik", value: "🎧", emoji: "🎧" },
          { label: "Belajar", value: "📚", emoji: "📚" },
          { label: "Game", value: "🎮", emoji: "🎮" },
          { label: "Default", value: "🔊", emoji: "🔊" }
        );
      return interaction.reply({
        content: "Pilih emoji baru untuk channel kamu:",
        components: [new ActionRowBuilder().addComponents(selectMenu)],
        flags: MessageFlags.Ephemeral
      });
    }
    if (interaction.customId.startsWith("rename_")) {
      const channelId = interaction.customId.replace("rename_", "");
      const channel = interaction.guild.channels.cache.get(channelId);
      if (!channel) return interaction.reply({ content: "❌ Channel tidak ditemukan.", flags: MessageFlags.Ephemeral });
      if (privateVcData.get(channelId)?.ownerId !== interaction.user.id) {
        return interaction.reply({ content: "❌ Hanya pemilik channel yang bisa mengganti nama.", flags: MessageFlags.Ephemeral });
      }
      const lastRename = renameCooldown.get(interaction.user.id);
      if (lastRename && Date.now() - lastRename < COOLDOWN_TIME) {
        const remaining = Math.ceil((COOLDOWN_TIME - (Date.now() - lastRename)) / 1000);
        return interaction.reply({ content: `⏳ Tunggu **${remaining} detik** lagi.`, flags: MessageFlags.Ephemeral });
      }
      renameCooldown.set(interaction.user.id, Date.now());
      await updateChannelEmbed(channel, interaction.user.id);
      const modal = new ModalBuilder().setCustomId(`renameModal_${channelId}`).setTitle("Ganti Nama Channel");
      const nameInput = new TextInputBuilder().setCustomId("newName").setLabel("Nama baru (tanpa emoji)").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(90);
      modal.addComponents(new ActionRowBuilder().addComponents(nameInput));
      return interaction.showModal(modal);
    }
    if (interaction.customId.startsWith("regionBtn_")) {
      const [, channelId, region] = interaction.customId.split("_");
      const channel = interaction.guild.channels.cache.get(channelId);
      if (!channel) return interaction.reply({ content: "❌ VC tidak ditemukan.", flags: MessageFlags.Ephemeral });
      if (interaction.member.voice?.channelId !== channelId) {
        return interaction.reply({ content: "❌ Kamu sudah tidak berada di voice channel tersebut.", flags: MessageFlags.Ephemeral });
      }
      if (channel.rtcRegion === region) {
        return interaction.reply({ content: `ℹ️ Region ini sudah memakai **${region}**.`, flags: MessageFlags.Ephemeral });
      }
      await channel.setRTCRegion(region);
      const isSingapore = region === "singapore";
      const isJapan = region === "japan";
      const updatedRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`regionBtn_${channel.id}_singapore`).setLabel("Singapore").setEmoji("🇸🇬").setStyle(isSingapore ? ButtonStyle.Secondary : ButtonStyle.Success).setDisabled(isSingapore),
        new ButtonBuilder().setCustomId(`regionBtn_${channel.id}_japan`).setLabel("Japan").setEmoji("🇯🇵").setStyle(isJapan ? ButtonStyle.Secondary : ButtonStyle.Success).setDisabled(isJapan)
      );
      return interaction.update({ content: `✅ Region diubah ke **${region}**.`, embeds: [], components: [updatedRow] });
    }
    if (interaction.customId === "openRoleForm") {
      const modal = new ModalBuilder().setCustomId("createRoleModal").setTitle("Buat Custom Role");
      modal.addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("target").setLabel("Target (Me / ID / Username)").setStyle(TextInputStyle.Short).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("emoji").setLabel("Emoji (Opsional)").setStyle(TextInputStyle.Short).setRequired(false)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("name").setLabel("Nama Role (Opsional)").setStyle(TextInputStyle.Short).setRequired(false)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Kode Warna (#00ff00)").setStyle(TextInputStyle.Short).setRequired(true))
      );
      return interaction.showModal(modal);
    }
    if (interaction.customId === "deleteRole") {
      const oldRole = interaction.member.roles.cache.find(r => r.name.startsWith("!"));
      if (!oldRole) return interaction.reply({ content: "❌ Kamu tidak punya role warna.", flags: MessageFlags.Ephemeral });
      await interaction.member.roles.remove(oldRole);
      await oldRole.delete().catch(() => {});
      const logChannel = await interaction.guild.channels.fetch(LOG_ACTION).catch(() => null);
      if (logChannel?.isTextBased()) {
        logChannel.send({ embeds: [new EmbedBuilder().setDescription(`${interaction.user} menghapus role warna miliknya sendiri: *${oldRole.name}*`).setColor(0xff0000).setTimestamp()] }).catch(() => {});
      }
      return interaction.reply({ content: `✅ Role ${oldRole.name} dihapus.`, flags: MessageFlags.Ephemeral });
    }
  }

  if (interaction.isStringSelectMenu() && interaction.customId.startsWith("selectEmoji_")) {
    const channelId = interaction.customId.replace("selectEmoji_", "");
    const newEmoji = interaction.values[0];
    const channel = interaction.guild.channels.cache.get(channelId);
    if (!channel || privateVcData.get(channelId)?.ownerId !== interaction.user.id) {
      return interaction.reply({ content: "❌ Tidak diizinkan.", flags: MessageFlags.Ephemeral });
    }
    const baseName = channel.name.replace(/^(💤|🎧|📚|🎮|🔊)║/, "");
    const finalName = `${newEmoji}║${baseName}`;
    await channel.setName(finalName);
    privateVcData.set(channelId, { ...(privateVcData.get(channelId) || {}), lastName: finalName, lastEmoji: newEmoji, updatedAt: Date.now() });
    savePrivateVcData();
    await updateChannelEmbed(channel, interaction.user.id);
    return interaction.update({ content: `✅ Emoji diganti jadi **${newEmoji}**`, components: [] });
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith("renameModal_")) {
    const channelId = interaction.customId.replace("renameModal_", "");
    const newName = interaction.fields.getTextInputValue("newName");
    const channel = interaction.guild.channels.cache.get(channelId);
    if (!channel || privateVcData.get(channelId)?.ownerId !== interaction.user.id) {
      return interaction.reply({ content: "❌ Tidak diizinkan.", flags: MessageFlags.Ephemeral });
    }
    const currentEmoji = privateVcData.get(channelId)?.lastEmoji || DEFAULT_EMOJI;
    const baseName = toSpecialFont(newName);
    const finalName = `${currentEmoji}║${baseName}`.slice(0, 100);
    await channel.setName(finalName);
    privateVcData.set(channelId, { ...(privateVcData.get(channelId) || {}), lastName: finalName, lastEmoji: currentEmoji, updatedAt: Date.now() });
    savePrivateVcData();
    await updateChannelEmbed(channel, interaction.user.id);
    return interaction.reply({ content: `✅ Nama channel diganti jadi **${finalName}**`, flags: MessageFlags.Ephemeral });
  }

  if (interaction.isModalSubmit() && interaction.customId === "createRoleModal") {
    const targetInput = interaction.fields.getTextInputValue("target")?.trim();
    const emoji = interaction.fields.getTextInputValue("emoji")?.trim() || "";
    const name = interaction.fields.getTextInputValue("name")?.trim() || "";
    const color = interaction.fields.getTextInputValue("color")?.trim();
    const match = color.match(/^#?([0-9A-F]{6})$/i);
    if (!match) return interaction.reply({ content: "❌ Kode warna tidak valid.", flags: MessageFlags.Ephemeral });
    const finalColor = parseInt(match[1], 16);
    const targetMember = targetInput.toLowerCase() === "me"
      ? interaction.member
      : await interaction.guild.members.fetch(targetInput.replace(/[<@!>]/g, "")).catch(() => null);
    if (!targetMember) return interaction.reply({ content: "❌ Target user tidak ditemukan.", flags: MessageFlags.Ephemeral });
    const roleName = emoji && name ? `! ${emoji} | ${name}` : emoji ? `! ${emoji}` : name ? `! ${name}` : "! Custom Color";
    const oldRole = targetMember.roles.cache.find(r => r.name.startsWith("!"));
    const newRole = await interaction.guild.roles.create({ name: roleName, color: finalColor });
    const boosterRole = interaction.guild.roles.cache.get("1412431098176077825");
    if (boosterRole) await newRole.setPosition(boosterRole.position + 1).catch(() => {});
    await targetMember.roles.add(newRole);
    if (oldRole) {
      await targetMember.roles.remove(oldRole);
      await oldRole.delete().catch(() => {});
    }
    const logChannel = await interaction.guild.channels.fetch(LOG_ACTION).catch(() => null);
    if (logChannel?.isTextBased()) {
      const desc = oldRole
        ? `${interaction.user} mengganti role milik ${targetMember.user} dari *${oldRole.name}* ➝ **${newRole.name}**`
        : `${interaction.user} membuat custom role baru untuk ${targetMember.user}: **${newRole.name}**`;
      logChannel.send({ embeds: [new EmbedBuilder().setDescription(desc).setColor(finalColor).setTimestamp()] }).catch(() => {});
    }
    return interaction.reply({ content: `✅ Role ${newRole.name} dibuat untuk ${targetMember.user}!`, flags: MessageFlags.Ephemeral });
  }

  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName === "test") {
    const sent = await interaction.reply({ content: "Testing...", fetchReply: true });
    return interaction.editReply(`Latency: ${sent.createdTimestamp - interaction.createdTimestamp}ms | WS: ${Math.round(interaction.client.ws.ping)}ms`);
  }
  if (interaction.commandName === "linkdc") return interaction.reply("https://discord.gg/crwPjHMf36");
  if (interaction.commandName === "font") {
    return interaction.reply({ content: `\`${toSpecialFont(interaction.options.getString("teks"))}\``, flags: MessageFlags.Ephemeral });
  }
  if (interaction.commandName === "region") {
    const vc = interaction.member.voice?.channel;
    if (!vc) return interaction.reply({ content: "❌ Masuk VC dulu.", flags: MessageFlags.Ephemeral });
    if (!interaction.guild.members.me?.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
      return interaction.reply({ content: "❌ Bot butuh permission **Manage Channels**.", flags: MessageFlags.Ephemeral });
    }
    const isSingapore = vc.rtcRegion === "singapore";
    const isJapan = vc.rtcRegion === "japan";
    const rowRegion = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`regionBtn_${vc.id}_singapore`).setLabel("Singapore").setEmoji("🇸🇬").setStyle(isSingapore ? ButtonStyle.Secondary : ButtonStyle.Success).setDisabled(isSingapore),
      new ButtonBuilder().setCustomId(`regionBtn_${vc.id}_japan`).setLabel("Japan").setEmoji("🇯🇵").setStyle(isJapan ? ButtonStyle.Secondary : ButtonStyle.Success).setDisabled(isJapan)
    );
    return interaction.reply({ content: `Pilih region untuk **${vc.name}**:`, components: [rowRegion], flags: MessageFlags.Ephemeral });
  }
  if (interaction.commandName === "playlist") {
    const sub = interaction.options.getSubcommand();
    if (sub === "show") {
      const playlistArray = Array.from(playlistDB.entries()).map(([id, data]) => ({ id, ...data }));
      if (!playlistArray.length) return interaction.reply({ content: "Belum ada playlist.", flags: MessageFlags.Ephemeral });
      for (let i = playlistArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [playlistArray[i], playlistArray[j]] = [playlistArray[j], playlistArray[i]];
      }
      const chunkSize = 5;
      const pages = [];
      for (let i = 0; i < playlistArray.length; i += chunkSize) {
        const slice = playlistArray.slice(i, i + chunkSize);
        const lines = await Promise.all(slice.map(async (item, idx) => {
          const member = interaction.guild.members.cache.get(item.addedBy);
          const user = member?.user || client.users.cache.get(item.addedBy) || (await client.users.fetch(item.addedBy).catch(() => null));
          const creatorName = member?.displayName || user?.globalName || user?.username || "Unknown";
          return `${i + idx + 1}. [${item.nama}](${item.link}) - ${creatorName}`;
        }));
        pages.push(lines.join("\n\n"));
      }
      let page = 0;
      const embed = new EmbedBuilder().setTitle("**Playlist Music**").setColor(0x0000ff).setDescription(pages[page]).setFooter({ text: `Halaman ${page + 1}/${pages.length} • Total ${playlistArray.length} playlist` });
      const initRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("playlist_prev_init").setLabel("❮❮❮❮").setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId("playlist_next_init").setLabel("❯❯❯❯").setStyle(ButtonStyle.Secondary).setDisabled(pages.length === 1)
      );
      await interaction.reply({ embeds: [embed], components: [initRow] });
      const msg = await interaction.fetchReply();
      const prevId = `playlist_prev_${msg.id}`;
      const nextId = `playlist_next_${msg.id}`;
      const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(prevId).setLabel("❮❮❮❮").setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId(nextId).setLabel("❯❯❯❯").setStyle(ButtonStyle.Secondary).setDisabled(pages.length === 1)
      );
      await msg.edit({ components: [navRow] }).catch(() => {});
      const collector = msg.createMessageComponentCollector({
        filter: i => i.user.id === interaction.user.id && i.message.id === msg.id && (i.customId === prevId || i.customId === nextId),
        idle: 60_000
      });
      activePlaylistCollectors.set(msg.id, collector);
      collector.on("collect", async i => {
        if (i.customId === prevId) page--;
        if (i.customId === nextId) page++;
        const newEmbed = EmbedBuilder.from(embed).setDescription(pages[page]).setFooter({ text: `Halaman ${page + 1}/${pages.length} • Total ${playlistArray.length} playlist` });
        const newRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(prevId).setLabel("❮❮❮❮").setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
          new ButtonBuilder().setCustomId(nextId).setLabel("❯❯❯❯").setStyle(ButtonStyle.Secondary).setDisabled(page === pages.length - 1)
        );
        await i.update({ embeds: [newEmbed], components: [newRow] }).catch(() => {});
      });
      collector.on("end", async (_, reason) => {
        activePlaylistCollectors.delete(msg.id);
        if (reason === "deleted") return;
        const stillExists = await interaction.channel?.messages.fetch(msg.id).catch(() => null);
        if (stillExists) await stillExists.delete().catch(() => {});
      });
      return;
    }
    if (sub === "add") {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const nama = interaction.options.getString("nama");
      const link = interaction.options.getString("link");
      const match = link.match(/playlist\/([a-zA-Z0-9]+)(?:\?|$)/);
      if (!match) return interaction.editReply("❌ Link Spotify tidak valid.");
      if (playlistDB.has(match[1])) return interaction.editReply(`⚠️ Playlist **${playlistDB.get(match[1]).nama}** sudah ada.`);
      playlistDB.set(match[1], { nama, link, addedBy: interaction.user.id, addedAt: Date.now() });
      savePlaylistDB();
      return interaction.editReply(`✅  Playlist **${nama}** disimpan.`);
    }
    if (sub === "delete") {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const id = interaction.options.getString("playlist");
      if (!playlistDB.has(id)) return interaction.editReply("❌ Tidak ditemukan.");
      const deleted = playlistDB.get(id);
      playlistDB.delete(id);
      savePlaylistDB();
      return interaction.editReply(`✅ Playlist **${deleted.nama}** dihapus.`);
    }
  }
  if (interaction.commandName === "emoji") {
    const sub = interaction.options.getSubcommand();
    if (sub === "add") {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      if (!interaction.guild.members.me?.permissions.has(PermissionsBitField.Flags.ManageEmojisAndStickers)) {
        return interaction.editReply("❌ Bot tidak punya izin Manage Emojis and Stickers.");
      }
      const file = interaction.options.getAttachment("file");
      if (!["image/png", "image/jpeg", "image/jpg", "image/gif"].includes(file.contentType)) {
        return interaction.editReply("❌ Format tidak didukung. Gunakan PNG, JPG, atau GIF.");
      }
      const cleanName = interaction.options.getString("nama").toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 32);
      if (cleanName.length < 2) return interaction.editReply("❌ Nama emoji tidak valid.");
      const emojiLimit = interaction.guild.premiumTier >= 2 ? 250 : 50;
      if (interaction.guild.emojis.cache.size >= emojiLimit) return interaction.editReply(`❌ Slot emoji penuh (${interaction.guild.emojis.cache.size}/${emojiLimit})`);
      const res = await axios.get(file.url, { responseType: "arraybuffer" });
      let imageBuffer = Buffer.from(res.data);
      if (imageBuffer.length > 256 * 1024) {
        try {
          const sharp = require("sharp");
          imageBuffer = await sharp(imageBuffer).resize(128, 128, { fit: "inside" }).png({ quality: 80 }).toBuffer();
          if (imageBuffer.length > 256 * 1024) return interaction.editReply("❌ Gambar terlalu besar bahkan setelah dikompres.");
        } catch {
          return interaction.editReply("❌ Gagal kompres gambar.");
        }
      }
      const emoji = await interaction.guild.emojis.create({ attachment: imageBuffer, name: cleanName });
      return interaction.editReply(`✅ Emoji ${emoji} ditambah.`);
    }
    if (sub === "delete") {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      if (!interaction.guild.members.me?.permissions.has(PermissionsBitField.Flags.ManageEmojisAndStickers)) {
        return interaction.editReply("❌ Bot tidak punya izin Manage Emojis and Stickers.");
      }
      const emoji = interaction.guild.emojis.cache.get(interaction.options.getString("emoji"));
      if (!emoji) return interaction.editReply("❌ Emoji tidak ada.");
      await emoji.delete();
      return interaction.editReply(`✅ Emoji ${emoji.name} dihapus.`);
    }
  }
  if (interaction.commandName === "delete") {
    const amount = interaction.options.getInteger("amount");
    const messageId = interaction.options.getString("message_id")?.trim();
    if (!amount && !messageId) return interaction.reply({ content: "❌ Isi amount atau message_id.", flags: MessageFlags.Ephemeral });
    if (amount && messageId) return interaction.reply({ content: "❌ Pilih salah satu aja: amount atau message_id.", flags: MessageFlags.Ephemeral });
    if (messageId) {
      const msg = await interaction.channel.messages.fetch(messageId).catch(() => null);
      if (!msg) return interaction.reply({ content: "❌ Pesan tidak ditemukan.", flags: MessageFlags.Ephemeral });
      await msg.delete();
      return interaction.reply({ content: "✅ Pesan dihapus.", flags: MessageFlags.Ephemeral });
    }
    const deleted = await interaction.channel.bulkDelete(amount, true);
    return interaction.reply({ content: `✅ Menghapus **${deleted.size}** pesan.`, flags: MessageFlags.Ephemeral });
  }
  if (interaction.commandName === "send") {
    const ALLOWED_ROLE_IDS = ["1415018887765823539", "1413145503516070049"];
    if (!ALLOWED_ROLE_IDS.some(id => interaction.member.roles.cache.has(id))) {
      return interaction.reply({ content: "⚠️ Command ini cuma bisa dipake atmin", flags: MessageFlags.Ephemeral });
    }
    const pesan = interaction.options.getString("pesan");
    const useEmbed = interaction.options.getBoolean("embed") || false;
    const warna = parseInt(interaction.options.getString("warna") || "0000ff", 16);
    const attachment = interaction.options.getAttachment("file");
    if (useEmbed) {
      const emb = new EmbedBuilder().setDescription(pesan).setColor(warna).setTimestamp();
      if (attachment?.contentType?.startsWith("image")) emb.setImage(attachment.url);
      await interaction.channel.send({
        embeds: [emb],
        files: attachment && !attachment.contentType?.startsWith("image") ? [attachment.url] : []
      });
    } else {
      await interaction.channel.send({ content: pesan, files: attachment ? [attachment.url] : [] });
    }
    return interaction.reply({ content: "✅ Terkirim.", flags: MessageFlags.Ephemeral });
  }
  if (interaction.commandName === "set" && interaction.options.getSubcommand() === "status") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let newStatus = interaction.options.getString("edit");
    const gaya = interaction.options.getString("gaya") || "normal";
    if (gaya === "bold") newStatus = `**${newStatus}**`;
    if (gaya === "italic") newStatus = `_${newStatus}_`;
    if (gaya === "bold_italic") newStatus = `**_${newStatus}_**`;
    if (newStatus.length > 500) return interaction.editReply("❌ Status maksimal 500 karakter.");
    const vc = interaction.member.voice?.channel;
    if (!vc) return interaction.editReply("❌ Masuk VC dulu.");
    if (isPrivateVcChannel(vc) && privateVcData.get(vc.id)?.ownerId && privateVcData.get(vc.id)?.ownerId !== interaction.user.id) {
      return interaction.editReply("❌ Hanya pemilik private VC yang bisa mengganti statusnya.");
    }
    const res = await setVoiceStatus(vc.id, newStatus);
    return interaction.editReply(res.success ? "✅ Status VC diganti." : `❌ Gagal (${res.status})`);
  }
  if (interaction.commandName === "set" && interaction.options.getSubcommand() === "afk") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (afkUsers.has(interaction.member.id)) {
      const existingAfk = afkUsers.get(interaction.member.id);
      const sinceSec = Math.floor(existingAfk.since / 1000);
      const embed = new EmbedBuilder()
        .setColor("#FFA500")
        .setTitle("⚠️ Kamu sudah AFK")
        .setDescription(`Sejak <t:${sinceSec}:R>\nAlasan: ${existingAfk.reason || "-"}`)
        .setFooter(autoFooter(interaction.guild));
      return interaction.editReply({ embeds: [embed] });
    }
    const reason = interaction.options.getString("reason") || "-";
    const attachment = interaction.options.getAttachment("foto");
    const fotoUrl = attachment?.contentType?.startsWith("image/") ? attachment.url : null;
    const originalName = interaction.member.nickname || cleanDisplayName(interaction.member.displayName) || interaction.member.user.username;
    afkUsers.set(interaction.member.id, { reason, since: Date.now(), originalName, fotoUrl });
    const role = interaction.guild.roles.cache.get(AFK_ROLE_ID);
    if (role) await interaction.member.roles.add(role).catch(() => {});
    await interaction.member.setNickname(`AFK | ${originalName}`.slice(0, 32)).catch(() => {});
    return interaction.editReply("✅ AFK aktif.");
  }
});

// ==== MessageCreate (Owner Commands, Tool-Calling AI, AFK) ====
client.on("messageCreate", async message => {
  if (!message?.author || message.author.bot) return;
  const raw = message.content.trim();
  const currentDisplayName = cleanDisplayName(message.member?.displayName || message.author.globalName || message.author.username);
  const savedNick = nicknameDB.get(message.author.id);
  if (savedNick && currentDisplayName && savedNick.displayName !== currentDisplayName) {
    nicknameDB.set(message.author.id, { ...savedNick, displayName: currentDisplayName });
    saveNicknames();
  }

  // Auto-clear AFK saat user aktif ngirim pesan (termasuk saat trigger AI)
  const afkData = afkUsers.get(message.author.id);
  if (afkData && message.member && message.guild) {
    const role = message.guild.roles.cache.get(AFK_ROLE_ID);
    if (role) await message.member.roles.remove(role).catch(() => {});
    await message.member.setNickname(afkData.originalName || null).catch(() => {});
    afkUsers.delete(message.author.id);
    message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor("#FF0000")
          .setTitle(`Welcome back ${message.member.displayName}`)
          .setDescription("Status afk kamu sudah terhapus")
      ]
    }).then(m => setTimeout(() => m.delete().catch(() => {}), autoDeleteMs)).catch(() => {});
  }

  if (message.author.id === OWNER_ID) {
    if (raw.toLowerCase().startsWith("!prompt ")) {
      extraPrompts.push(raw.slice(8).trim());
      saveExtraPrompts();
      return message.reply(`Aturan prompt #${extraPrompts.length} disimpan.`);
    }
    if (raw.toLowerCase() === "!listprompt") {
      if (extraPrompts.length === 0) {
        const emptyEmbed = new EmbedBuilder().setColor(0x0000ff).setTitle("**Daftar Prompt Tambahan**").setDescription("❌ Belum ada prompt tambahan di `ZyroPrompt.json`.").setFooter(autoFooter(message.guild));
        return message.reply({ embeds: [emptyEmbed] });
      }
      const chunkSize = 5;
      const pages = [];
      for (let i = 0; i < extraPrompts.length; i += chunkSize) {
        const desc = extraPrompts.slice(i, i + chunkSize).map((item, idx) => `**${i + idx + 1}.** ${String(item).length > 500 ? String(item).slice(0, 497) + "..." : String(item)}`).join("\n\n");
        pages.push(desc);
      }
      let page = 0;
      const embed = new EmbedBuilder().setTitle("**Daftar Prompt Tambahan**").setColor(0x0000ff).setDescription(pages[page]).setFooter({ text: `Halaman ${page + 1}/${pages.length} • Total ${extraPrompts.length} prompt` });
      const initialRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("prompt_prev_init").setLabel("❮❮❮❮").setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId("prompt_next_init").setLabel("❯❯❯❯").setStyle(ButtonStyle.Secondary).setDisabled(pages.length === 1)
      );
      const msg = await message.reply({ embeds: [embed], components: [initialRow] });
      const prevId = `prompt_prev_${msg.id}`;
      const nextId = `prompt_next_${msg.id}`;
      const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(prevId).setLabel("❮❮❮❮").setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId(nextId).setLabel("❯❯❯❯").setStyle(ButtonStyle.Secondary).setDisabled(pages.length === 1)
      );
      await msg.edit({ components: [navRow] }).catch(() => {});
      const collector = msg.createMessageComponentCollector({
        filter: i => i.user.id === OWNER_ID && i.message.id === msg.id && (i.customId === prevId || i.customId === nextId),
        idle: 60_000
      });
      activePromptCollectors.set(msg.id, collector);
      collector.on("collect", async i => {
        if (i.customId === prevId) page--;
        if (i.customId === nextId) page++;
        const newEmbed = EmbedBuilder.from(embed).setDescription(pages[page]).setFooter({ text: `Halaman ${page + 1}/${pages.length} • Total ${extraPrompts.length} prompt` });
        const newRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(prevId).setLabel("❮❮❮❮").setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
          new ButtonBuilder().setCustomId(nextId).setLabel("❯❯❯❯").setStyle(ButtonStyle.Secondary).setDisabled(page === pages.length - 1)
        );
        await i.update({ embeds: [newEmbed], components: [newRow] }).catch(() => {});
      });
      collector.on("end", async (_, reason) => {
        activePromptCollectors.delete(msg.id);
        if (reason === "deleted") return;
        const stillExists = await message.channel?.messages.fetch(msg.id).catch(() => null);
        if (stillExists) await stillExists.delete().catch(() => {});
      });
      return;
    }
    if (raw.toLowerCase().startsWith("!hapusprompt")) {
      const arg = raw.slice(12).trim().toLowerCase();
      if (arg === "all") {
        extraPrompts = [];
        saveExtraPrompts();
        return message.reply("Semua prompt tambahan dihapus.");
      }
      const idx = parseInt(arg, 10) - 1;
      if (isNaN(idx) || idx < 0 || idx >= extraPrompts.length) return message.reply("Nomor tidak valid.");
      const [removed] = extraPrompts.splice(idx, 1);
      saveExtraPrompts();
      return message.reply(`Prompt #${idx + 1} dihapus: ${removed}`);
    }
    if (raw.toLowerCase() === "!resetai") {
      const guild = message.guild;
      const channelIds = guild ? new Set(guild.channels.cache.keys()) : new Set();
      const memberIds = guild ? new Set(guild.members.cache.keys()) : new Set();
      channelIds.add(message.channel.id);
      memberIds.add(message.author.id);
      let clearedHist = 0;
      let clearedTarget = 0;
      for (const key of [...chatHistories.keys()]) {
        if (channelIds.has(key) || memberIds.has(key)) { chatHistories.delete(key); clearedHist++; }
      }
      for (const key of [...lastResolvedTarget.keys()]) {
        if (channelIds.has(key) || memberIds.has(key)) { lastResolvedTarget.delete(key); clearedTarget++; }
      }
      return message.reply(`Riwayat chat & target AI di-reset (history: ${clearedHist}, target: ${clearedTarget}).`);
    }
  }

  if (raw.toLowerCase().startsWith("!namapanggilan")) {
    const nick = sanitizeNickname(raw.slice("!namapanggilan".length));
    if (!nick) return message.reply("Formatnya `!namapanggilan <nama>` (maks 24 karakter).");
    nicknameDB.set(message.author.id, { displayName: currentDisplayName, nickname: nick, offered: true });
    saveNicknames();
    return message.reply(`Sip, mulai sekarang gw panggil **${nick}**.`);
  }

  if (raw.toLowerCase() === "!hapusnama") {
    nicknameDB.set(message.author.id, { displayName: currentDisplayName, nickname: "", offered: true });
    saveNicknames();
    return message.reply("Nama panggilan lu udah dihapus.");
  }

  const isPrivateAiChannel = message.channel.id === PER_USER_AI_CHANNEL;
  const isDirectMention = message.mentions.has(client.user);

  let repliedMsgObj = null;
  if (message.reference?.messageId) {
    repliedMsgObj =
      message.channel.messages.cache.get(message.reference.messageId) ||
      (await message.channel.messages.fetch(message.reference.messageId).catch(() => null));
  }
  const isReplyToZyro = Boolean(!isDirectMention && repliedMsgObj && repliedMsgObj.author?.id === client.user.id);

  const isDirectTrigger = isDirectMention || isReplyToZyro;
  const isAmbientTrigger = !isDirectTrigger && shouldTriggerAmbientReply(message);

  if (isDirectTrigger || isAmbientTrigger) {
    if (isAmbientTrigger) ambientCooldown.set(message.channel.id, Date.now());
    lastChannelActivity.set(message.channel.id, Date.now());

    const prompt = message.content.replace(`<@${client.user.id}>`, "").replace(`<@!${client.user.id}>`, "").trim();

    const hasOwnEmbed = Boolean(extractEmbedText(message, 100));
    const hasReply = Boolean(message.reference?.messageId);
    if (isDirectMention && !prompt && message.attachments.size === 0 && !hasOwnEmbed && !hasReply) {
      return message.reply("Apaan manggil manggil?").catch(() => {});
    }

    if (isDirectTrigger) await message.channel.sendTyping().catch(() => {});

    const queuedAvatarUrls = [];
    const memoryKey = isPrivateAiChannel ? message.author.id : message.channel.id;
    let systemInstruction = "";
    let userText = "";

    try {
      const channelName = message.channel.name || "channel ini";
      const speakerName = message.member?.displayName || message.author.globalName || message.author.username;
      const isBotOwner = message.author.id === OWNER_ID;

      const existingNick = nicknameDB.get(message.author.id);
      const shouldOfferNickname = isDirectTrigger && !existingNick;
      const activeName = existingNick?.nickname || currentDisplayName || speakerName;

      const nicknameInstruction = existingNick?.nickname
        ? `Nama panggilan resmi user ini: "${existingNick.nickname}".`
        : shouldOfferNickname
          ? `Nama display user ini: "${activeName}". Jawab pertanyaannya dulu, lalu tutup dengan 1 celetukan singkat untuk nawarin \`!namapanggilan <nama>\`.`
          : `Nama display user ini: "${activeName}".`;

      const replied = await getRepliedMessageDetails(message);
      const repliedBlock = replied?.ok
        ? `[Reply dari ${replied.author} (id: ${replied.authorId || "unknown"})]\n${[replied.content, replied.embed].filter(Boolean).join(" | ")}\n\n`
        : "";

      const lastTarget = lastResolvedTarget.get(memoryKey);
      const lastTargetNote = lastTarget && Date.now() - lastTarget.at < 5 * 60 * 1000
        ? `Target terakhir di percakapan ini (${lastTarget.kind}): ${lastTarget.displayName} (id: ${lastTarget.id}).`
        : "";

      const useToolModel = isDirectTrigger && shouldUseToolModel(prompt, replied, message);
      const selectedModelName = "gemini-3.1-flash-lite";

      systemInstruction = [
        extraPrompts.length > 0
          ? `Kepribadian Zyro:\n${extraPrompts.map(p => `- ${p}`).join("\n")}`
          : "Kamu adalah Zyro, bot Discord pribadi yang santai dan nyambung.",
        "[ATURAN TOOL CALLING & FORMAT]",
        "- Kamu TIDAK punya akses langsung ke Discord kecuali lewat tools yang disediakan. Panggil tool yang relevan dengan memahami konteks yang diminta user saat butuh data member, role, presence/Spotify, VC, avatar, riwayat chat, atau kontrol VC.",
        "- Untuk pertanyaan soal tanggal join, umur akun, role, status, atau VC member di server ini, WAJIB panggil `lookup_member` atau `get_member_join_info`.",
        "- Jika tool mengembalikan `{ allowed: false }`, balas penolakannya sesuai gaya kepribadian Zyro sendiri (boleh nyeletuk/roasting natural).",
        "- DILARANG menulis janji palsu seperti 'tunggu gw cek dulu' tanpa memanggil tool di iterasi yang sama.",
        "- Jika ada beberapa kandidat member (ambiguous: true), sebutkan pilihannya dan minta klarifikasi.",
        "- Jika data tidak ditemukan, katakan apa adanya. DILARANG mengarang ID, status, atau URL cdn.discordapp.com.",
        "- Jangan mention orang kalo ga disuruh, tapi utamakan sebut saja displayname-nya (tanpa backtick).",
        "- Nama role wajib satu role satu backtick, pisah koma.",
        "- Saat sedang memperlihatkan kandidat member yang ambigu, tampilkan displayName-nya plus `username` di dalam backtick (atau pembeda singkat seperti bot/status/role), dan DILARANG nampilin ID mentah atau kurung kotak seperti [123456...].",
        "[REFERENSI SERVER]",
        getBotFeaturesContext(),
        `Channel: #${channelName} | Lawan bicara: ${activeName} (<@${message.author.id}>)${isBotOwner ? " (owner)" : ""}`,
        nicknameInstruction,
        lastTargetNote,
        getCurrentTimeContextWIB(),
        isAmbientTrigger ? "Mode ambient: balas 1 celetukan singkat atau persis SKIP." : ""
      ].filter(Boolean).join("\n");

      const model = genAI.getGenerativeModel({
        model: selectedModelName,
        systemInstruction,
        tools: useToolModel ? GEMINI_TOOLS : undefined,
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
        ],
        generationConfig: {
          temperature: isAmbientTrigger ? 0.85 : 0.78,
          maxOutputTokens: isAmbientTrigger ? 140 : 1100
        }
      });

      const userParts = [];
      const cleanPromptText = isPrivateAiChannel ? prompt : `${speakerName}: ${prompt || "(lampiran)"}`;
      userText = `${repliedBlock}${cleanPromptText}`.trim();
      if (userText) userParts.push({ text: userText });

      const attachmentSource =
        message.attachments.size > 0
          ? message.attachments
          : repliedMsgObj?.attachments?.size > 0
            ? repliedMsgObj.attachments
            : null;

      if (isDirectTrigger && attachmentSource) {
        const imageAtts = attachmentSource
          .filter(a => a.contentType?.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(a.name || a.url || ""))
          .first(4);
        for (const att of imageAtts) {
          if (!att || (att.size && att.size > 8 * 1024 * 1024)) continue;
          try {
            const res = await axios.get(att.url, { responseType: "arraybuffer", timeout: 8000 });
            const mimeType = att.contentType?.startsWith("image/")
              ? att.contentType
              : /\.png$/i.test(att.name || att.url || "")
                ? "image/png"
                : /\.webp$/i.test(att.name || att.url || "")
                  ? "image/webp"
                  : "image/jpeg";
            userParts.push({
              inlineData: {
                data: Buffer.from(res.data).toString("base64"),
                mimeType
              }
            });
          } catch {}
        }
      }

      const sliceLimit = useToolModel ? -10 : -20;
      const rawHistory = chatHistories.get(memoryKey);
      const validHistory = Array.isArray(rawHistory)
        ? rawHistory
            .filter(h => h && (h.role === "user" || h.role === "model") && Array.isArray(h.parts) && h.parts.length > 0)
            .map(h => ({
              role: h.role,
              parts: h.parts
                .filter(p => typeof p?.text === "string" || p?.inlineData)
                .map(p => (typeof p?.text === "string" ? { text: p.text } : { inlineData: p.inlineData }))
            }))
            .filter(h => h.parts.length > 0)
            .slice(sliceLimit)
        : [];

      const contents = [
        ...validHistory,
        { role: "user", parts: userParts }
      ];

      let response;
      for (let iter = 0; iter <= MAX_TOOL_ITERATIONS; iter++) {
        const result = await model.generateContent({ contents });
        response = result.response;
        const calls = extractFunctionCalls(response);
        if (!calls || calls.length === 0 || iter === MAX_TOOL_ITERATIONS) break;

        const candidateParts = response?.candidates?.[0]?.content?.parts;
        if (Array.isArray(candidateParts) && candidateParts.length > 0) {
          contents.push({ role: "model", parts: candidateParts });
        }

        const toolSummaries = [];
        for (const call of calls) {
          const output = await executeGeminiTool(call, { message, memoryKey, queuedAvatarUrls });
          toolSummaries.push(`[Tool ${call.name}]: ${JSON.stringify(output)}`);
        }

        contents.push({ role: "user", parts: [{ text: toolSummaries.join("\n") }] });
      }

      const cleanText = extractResponseText(response);
      if (isAmbientTrigger && (!cleanText || /^SKIP$/i.test(cleanText))) return;

      const replyText = cleanText || "Hmm, belum dapet nih.";
      if (userText && replyText) {
        const prevStore = Array.isArray(rawHistory) ? rawHistory : [];
        chatHistories.set(memoryKey, [
          ...prevStore,
          { role: "user", parts: [{ text: userText }] },
          { role: "model", parts: [{ text: replyText }] }
        ].slice(-HISTORY_STORE_LIMIT));
      }

      const finalText = replyText.length > 2000 ? replyText.slice(0, 1997) + "..." : replyText;
      if (isAmbientTrigger) {
        await message.channel.send({ content: finalText, allowedMentions: { parse: ["users"] } });
      } else {
        const resolvedFiles = [];
        for (let i = 0; i < queuedAvatarUrls.length; i++) {
          const url = queuedAvatarUrls[i];
          try {
            const res = await axios.get(url, { responseType: "arraybuffer", timeout: 6000 });
            const ct = String(res.headers?.["content-type"] || "");
            const ext = ct.includes("gif") ? "gif" : ct.includes("webp") ? "webp" : ct.includes("jpeg") || ct.includes("jpg") ? "jpg" : "png";
            resolvedFiles.push({ attachment: Buffer.from(res.data), name: `avatar_${i + 1}.${ext}` });
          } catch {
            resolvedFiles.push(url);
          }
        }

        const sendPayload = {
          content: finalText,
          files: resolvedFiles,
          allowedMentions: { repliedUser: false, parse: ["users"] }
        };

        await message.reply(sendPayload).catch(async () => {
          await message.channel.send(sendPayload).catch(async () => {
            await message.channel.send({
              content: finalText,
              allowedMentions: { repliedUser: false, parse: ["users"] }
            }).catch(() => {});
          });
        });

        if (shouldOfferNickname) {
          nicknameDB.set(message.author.id, { displayName: currentDisplayName, nickname: "", offered: true });
          saveNicknames();
        }
      }
    } catch (error) {
      if (isAmbientTrigger) return;
      if (is503Error(error)) {
        await sendActionLogError(error, message, "Gemini 503 Overload");
        return message.reply({ content: getRandom503Reply(), allowedMentions: { repliedUser: false } }).catch(() => {});
      }
      await sendActionLogError(error, message, "Gemini Tool-Calling Error");
      return message.reply("❌ Otak gw lagi error pas eksekusi tool, coba ulang ya.").catch(() => {});
    }
    return;
  }

  // AFK mention notify
  if (message.guild && !message.mentions.everyone && !message.content.includes("@here") && message.mentions.roles.size === 0) {
    for (const user of message.mentions.users.values()) {
      const afk = afkUsers.get(user.id);
      if (!afk) continue;
      const cd = afkMentionCooldown.get(user.id);
      if (cd && Date.now() - cd < 30000) continue;
      afkMentionCooldown.set(user.id, Date.now());
      const targetMember = message.guild.members.cache.get(user.id) || (await message.guild.members.fetch(user.id).catch(() => null));
      if (!targetMember) continue;
      const emb = new EmbedBuilder()
        .setColor("#FFA500")
        .setTitle(`${targetMember.displayName} sedang afk`)
        .addFields({ name: "Reason", value: afk.reason || "-", inline: true }, { name: "Duration", value: formatDuration(Date.now() - afk.since), inline: true });
      if (afk.fotoUrl) emb.setImage(afk.fotoUrl);
      message.reply({ embeds: [emb] }).then(m => setTimeout(() => m.delete().catch(() => {}), autoDeleteMs)).catch(() => {});
    }
  }
});

// ==== Unified VoiceStateUpdate Handler ====
client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
  const member = newState.member || oldState.member;
  if (!member) return;

  const userID = member.id;
  const oldVcId = oldState.channelId;
  const newVcId = newState.channelId;

  // 0. FIFO keyholder queue, handoff status & auto-unlock on last exit
  if (oldVcId && oldVcId !== newVcId && oldState.channel) {
    const oldVc = oldState.channel;
    syncVcJoinQueue(oldVc, { leftUserId: userID });
    if (oldVc.members.size === 0) {
      vcJoinQueue.delete(oldVc.id);
      if (vcLockState.has(oldVc.id)) {
        await unlockVoiceChannel(oldVc, { clearStatus: true });
      }
    } else if (vcLockState.get(oldVc.id)?.locked) {
      scheduleVcKeyholderStatus(oldVc);
    }
  }
  if (newVcId && newVcId !== oldVcId && newState.channel) {
    const newVc = newState.channel;
    syncVcJoinQueue(newVc, { joinedUserId: userID });
    if (vcLockState.get(newVc.id)?.locked) {
      scheduleVcKeyholderStatus(newVc);
    }
  }

  // 1. Music VC auto-disconnect timer refresh
  if (oldVcId && musicVCs.has(oldVcId)) {
    if (exemptIds.has(userID)) {
      if (exemptReconnectTimers.has(oldVcId)) clearTimeout(exemptReconnectTimers.get(oldVcId));
      const timer = setTimeout(() => { exemptReconnectTimers.delete(oldVcId); refreshVC(oldVcId); }, 10000);
      exemptReconnectTimers.set(oldVcId, timer);
    } else {
      setTimeout(() => refreshVC(oldVcId), 1500);
    }
  }
  if (newVcId && musicVCs.has(newVcId)) {
    if (exemptReconnectTimers.has(newVcId)) {
      clearTimeout(exemptReconnectTimers.get(newVcId));
      exemptReconnectTimers.delete(newVcId);
    }
    setTimeout(() => refreshVC(newVcId), 2000);
  }

  // 2. VC Tracker join/leave log
  const logChannel = client.channels.cache.get(LOG_VC);
  if (!oldState.channel && newState.channel) {
    vcJoinTime.set(userID, Date.now());
  }

  if (oldState.channel && !newState.channel) {
    const joinTime = vcJoinTime.get(userID);
    if (joinTime && logChannel?.isTextBased()) {
      const now = Date.now();
      const durationMs = now - joinTime;

      if (durationMs >= MINIMAL_DURASI_MS) {
        const lastLogTime = lastLogSent.get(userID) || 0;
        if (now - lastLogTime >= COOLDOWN_MS) {
          lastLogSent.set(userID, now);
          setTimeout(() => lastLogSent.delete(userID), COOLDOWN_MS * 2);
          vcJoinTime.delete(userID);

          let reasonText = "Keluar sendiri";
          await new Promise(r => setTimeout(r, 3000));

          try {
            const logs = await oldState.guild.fetchAuditLogs({
              limit: 15,
              type: AuditLogEvent.MemberDisconnect
            });

            let entry = logs.entries.find(e => e.targetId === userID && Date.now() - e.createdTimestamp < 15000);

            if (!entry) {
              const moveLogs = await oldState.guild.fetchAuditLogs({
                limit: 15,
                type: AuditLogEvent.MemberMove
              });
              entry = moveLogs.entries.find(e => e.targetId === userID && Date.now() - e.createdTimestamp < 15000);
            }

            if (entry && entry.executor) {
              if (entry.executor.id === ZYRO_ID) {
                reasonText = "Auto disconnect";
              } else {
                const executorMember = await oldState.guild.members.fetch(entry.executor.id).catch(() => null);
                const displayName = executorMember?.displayName || entry.executor.globalName || entry.executor.username;
                reasonText = `Dikeluarkan oleh ${displayName}`;
              }
            }
          } catch {}

          const masukJam = toWIB(joinTime);
          const keluarJam = toWIB(now);

          const embed = new EmbedBuilder()
            .setColor(0x0000FF)
            .setTitle("`🎤` | Voice Chat Tracker")
            .setDescription(`<@${member.user.id}> keluar dari VC: **${oldState.channel.name}**`)
            .addFields(
              { name: "`🕐` Jam Masuk:", value: masukJam, inline: true },
              { name: "`🕚` Jam Keluar:", value: keluarJam, inline: true },
              { name: "`⏱️` Durasi:", value: formatDuration(durationMs), inline: true },
              { name: "`📝` Reason:", value: reasonText }
            )
            .setFooter(autoFooter(oldState.guild))
            .setTimestamp();

          logChannel.send({ embeds: [embed] }).catch(() => {});
        } else {
          vcJoinTime.delete(userID);
        }
      } else {
        vcJoinTime.delete(userID);
      }
    }
  }

  // 3. Hub private VC create
  if (newState.channelId === HUBCHANNELID && (!oldState.channelId || oldState.channelId !== HUBCHANNELID)) {
    if (member.user.bot) return;

    try {
      const baseName = `${member.displayName}'s Channel`;
      const formattedName = toSpecialFont(baseName);
      const fullName = `${DEFAULT_EMOJI}║${formattedName}`;

      const newChannel = await newState.guild.channels.create({
        name: fullName,
        type: ChannelType.GuildVoice,
        parent: CATEGORY_ID,
        permissionOverwrites: [
          {
            id: newState.guild.roles.everyone.id,
            deny: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.Connect]
          },
          {
            id: ALLOWEDROLEID,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.Connect,
              PermissionsBitField.Flags.Speak,
              PermissionsBitField.Flags.Stream,
              PermissionsBitField.Flags.UseVAD
            ]
          },
          {
            id: member.id,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.Connect,
              PermissionsBitField.Flags.Speak,
              PermissionsBitField.Flags.Stream,
              PermissionsBitField.Flags.ManageChannels,
              PermissionsBitField.Flags.MoveMembers,
              PermissionsBitField.Flags.MuteMembers,
              PermissionsBitField.Flags.DeafenMembers,
              PermissionsBitField.Flags.PrioritySpeaker
            ]
          },
          {
            id: client.user.id,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.ManageChannels,
              PermissionsBitField.Flags.Connect,
              PermissionsBitField.Flags.Speak,
              PermissionsBitField.Flags.SendMessages
            ]
          }
        ]
      });

      privateVcData.set(newChannel.id, {
        ownerId: member.id,
        lastName: fullName,
        lastEmoji: DEFAULT_EMOJI,
        lastBaseName: formattedName,
        updatedAt: Date.now()
      });
      savePrivateVcData();

      await member.voice.setChannel(newChannel);

      const vcRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`emoji_${newChannel.id}`).setLabel("Ganti Emoji").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`rename_${newChannel.id}`).setLabel("Ganti Nama").setStyle(ButtonStyle.Danger)
      );

      const embed = new EmbedBuilder()
        .setColor("#0000ff")
        .setTitle("Channel kamu udah jadi!")
        .setDescription(
          `\n**Pemilik:** ${member}\n**Nama channel:** **${fullName}**\n\n**Command yang bisa dipake:**\n• \`/set status\` — ganti status VC\n\n**Note:** \nPas isi form ganti nama usahain jangan typo,\nsoalnya ada cooldown 10 menit.\n        `
        )
        .setFooter({ text: "Channel otomatis kehapus kalau kosong 1 menit" });

      await newChannel.send({ embeds: [embed], components: [vcRow] });
    } catch (error) {
      console.error("Gagal bikin Channel:", error);
    }
  }

  // 4. Cancel pending delete if someone joins private VC
  if (newState.channel && isPrivateVcChannel(newState.channel) && newState.channel.members.size > 0) {
    const existingTimer = privateVcDeleteTimers.get(newState.channel.id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      privateVcDeleteTimers.delete(newState.channel.id);
    }
  }

  // 5. Schedule delete if private VC becomes empty
  if (
    oldState.channel &&
    oldState.channel.parentId === CATEGORY_ID &&
    oldState.channelId !== HUBCHANNELID &&
    isPrivateVcChannel(oldState.channel) &&
    oldState.channel.members.size === 0
  ) {
    const channelId = oldState.channel.id;
    if (privateVcDeleteTimers.has(channelId)) clearTimeout(privateVcDeleteTimers.get(channelId));

    const timer = setTimeout(async () => {
      privateVcDeleteTimers.delete(channelId);
      const channel = client.channels.cache.get(channelId);
      if (channel && channel.members.size === 0) {
        try {
          await channel.delete();
          privateVcData.delete(channelId);
          savePrivateVcData();
        } catch (err) {
          console.error("Gagal hapus channel:", err);
        }
      }
    }, 60000);
    privateVcDeleteTimers.set(channelId, timer);
  }
});


// ===== 8. ERROR HANDLERS & BOOT =====
client.on("shardDisconnect", (event, shardID) => {
  const channel = client.channels.cache.get(LOG_ACTION);
  if (channel?.isTextBased()) channel.send(`⚠️ Shard ${shardID} disconnected. Bot akan reconnect otomatis.`).catch(() => {});
});
client.on("reconnecting", () => {
  const channel = client.channels.cache.get(LOG_ACTION);
  if (channel?.isTextBased()) channel.send("🔄 Bot reconnecting...").catch(() => {});
});
client.on("resume", () => {
  const channel = client.channels.cache.get(LOG_ACTION);
  if (channel?.isTextBased()) channel.send("✅ Bot reconnected dan siap aktif kembali.").catch(() => {});
});
client.on("error", async err => {
  try {
    if (!err || isIgnorableNetworkError(err)) return;
    const channel = client.channels.cache.get(LOG_ACTION);
    if (channel?.isTextBased()) await channel.send(`❌ Error terdeteksi: \`${err?.message || String(err)}\``);
  } catch {}
});
process.on("uncaughtException", async err => {
  safeConsoleError("💥 Bot crash:", err);
  try {
    const connection = getVoiceConnection(process.env.GUILD_ID);
    if (connection) connection.destroy();
    if (!isIgnorableNetworkError(err)) {
      const logChannel = client.channels.cache.get(LOG_ACTION);
      if (logChannel?.isTextBased()) await logChannel.send(`💥 Uncaught Exception:\n\`\`\`\n${err.stack || err.message}\n\`\`\``);
    }
  } catch {}
  if (!isIgnorableNetworkError(err)) {
    console.log("🔄 Exiting process, Pterodactyl will restart the bot...");
    process.exit(1);
  }
});
process.on("unhandledRejection", async err => {
  try {
    if (!err || isIgnorableNetworkError(err)) return;
    const channel = client.channels.cache.get(LOG_ACTION);
    if (channel?.isTextBased()) await channel.send(`🧨 Unhandled Rejection:\n\`\`\`\n${util.inspect(err, { depth: 5 })}\n\`\`\``).catch(() => {});
  } catch {}
});

function startBot() {
  client.login(TOKEN).catch(err => {
    safeConsoleError("❌ Login gagal:", err);
    setTimeout(startBot, 5000);
  });
}
startBot();