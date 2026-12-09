import { Router, Request, Response } from "express";
import fs from "fs";
import path from "path";

/*
 * Penghitung pembaca TintaPress (data nyata, tanpa akun):
 * - Browser membuat id acak sekali (disimpan di localStorage) lalu memanggil
 *   GET /api/presence?id=<id> tiap 45 detik selama tab terbuka.
 * - online  = id yang mengirim sinyal dalam 90 detik terakhir
 * - today   = id unik sejak 00.00 WIB hari ini
 * - total   = id unik sejak penghitung dipasang
 * Yang disimpan ke disk hanya id acak & tanggal. IP tidak disimpan; IP hanya
 * dipakai di memori untuk membatasi id baru per alamat (anti angka digelembungkan).
 */

const router = Router();

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "presence.json");
const ONLINE_WINDOW_MS = 90 * 1000;
const MAX_NEW_IDS_PER_IP_PER_DAY = 15;
const ID_RE = /^[a-z0-9-]{12,40}$/;

type Saved = { day: string; today: string[]; total: string[]; since: string };

const online = new Map<string, number>();
let today = new Set<string>();
let total = new Set<string>();
let day = wibDay();
let since = new Date().toISOString();
const newIdsByIp = new Map<string, number>();
let dirty = false;

function wibDay(): string {
  // Tanggal kalender WIB (UTC+7)
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function load() {
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, "utf8")) as Saved;
    total = new Set(raw.total || []);
    since = raw.since || since;
    if (raw.day === wibDay()) {
      day = raw.day;
      today = new Set(raw.today || []);
    }
  } catch {
    /* belum ada file: mulai dari nol */
  }
}

function save() {
  if (!dirty) return;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const data: Saved = { day, today: [...today], total: [...total], since };
    fs.writeFileSync(FILE + ".tmp", JSON.stringify(data));
    fs.renameSync(FILE + ".tmp", FILE);
    dirty = false;
  } catch (err) {
    console.log("presence save failed:", err instanceof Error ? err.message : err);
  }
}

function rollDay() {
  const d = wibDay();
  if (d !== day) {
    day = d;
    today = new Set();
    newIdsByIp.clear();
    dirty = true;
  }
}

function prune() {
  const cutoff = Date.now() - ONLINE_WINDOW_MS;
  for (const [id, t] of online) if (t < cutoff) online.delete(id);
}

function clientIp(req: Request): string {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || req.socket.remoteAddress || "unknown";
}

load();
setInterval(save, 30 * 1000).unref();
process.on("SIGTERM", () => {
  save();
  process.exit(0);
});

router.get("/presence", (req: Request, res: Response) => {
  res.set("Cache-Control", "no-store");
  rollDay();
  prune();

  const id = String(req.query.id || "").toLowerCase();
  if (ID_RE.test(id)) {
    const known = total.has(id);
    const ip = clientIp(req);
    const used = newIdsByIp.get(ip) || 0;
    if (known || used < MAX_NEW_IDS_PER_IP_PER_DAY) {
      if (!known) newIdsByIp.set(ip, used + 1);
      online.set(id, Date.now());
      if (!today.has(id)) {
        today.add(id);
        dirty = true;
      }
      if (!known) {
        total.add(id);
        dirty = true;
      }
    }
  }

  res.json({
    status: true,
    online: online.size,
    today: today.size,
    total: total.size,
    since,
  });
});

export default router;
