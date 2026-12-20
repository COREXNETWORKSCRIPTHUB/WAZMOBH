import express from "express";
import cors from "cors";
import fs from "node:fs/promises";
import path from "node:path";

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLISH_KEY = process.env.PUBLISH_KEY || "";

const BASE_DIR = path.resolve(".");
const PUBLIC_DIR = path.join(BASE_DIR, "public");
const SITES_DIR = path.join(BASE_DIR, "sites");

await fs.mkdir(PUBLIC_DIR, { recursive: true });
await fs.mkdir(SITES_DIR, { recursive: true });

app.use(cors());
app.use(express.json({ limit: "5mb" }));

function cleanName(input = "") {
  return String(input)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

function getIndexPath(slug) {
  const resolved = path.resolve(SITES_DIR, slug, "index.html");
  if (!resolved.startsWith(SITES_DIR + path.sep)) return null;
  return resolved;
}

// บันทึกเว็บไซต์ตามชื่อที่ตั้ง
app.post("/api/create", async (req, res) => {
  try {
    if (PUBLISH_KEY && req.headers["x-publish-key"] !== PUBLISH_KEY) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    const slug = cleanName(req.body?.name || req.body?.slug || "");
    const html = String(req.body?.html || "");

    if (!slug) {
      return res.status(400).json({ ok: false, error: "กรุณาตั้งชื่อลิงก์" });
    }
    if (!html.trim()) {
      return res.status(400).json({ ok: false, error: "กรุณาใส่ไฟล์หรือโค้ดเว็บ" });
    }

    const indexPath = getIndexPath(slug);
    if (!indexPath) {
      return res.status(400).json({ ok: false, error: "ชื่อไม่ถูกต้อง" });
    }

    await fs.mkdir(path.dirname(indexPath), { recursive: true });
    await fs.writeFile(indexPath, html, "utf8");

    const renderPreviewUrl = `${req.protocol}://${req.get("host")}/s/${slug}`;
    return res.json({
      ok: true,
      slug,
      url: `https://${slug}`,
      previewUrl: renderPreviewUrl
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Create failed" });
  }
});

// เปิดดูหน้าเว็บที่สร้างไว้จริงบน Render
app.get("/s/:slug", async (req, res) => {
  const slug = cleanName(req.params.slug);
  const indexPath = getIndexPath(slug);
  if (!indexPath) return res.status(404).send("Not Found");

  try {
    const html = await fs.readFile(indexPath, "utf8");
    return res.status(200).type("html").send(html);
  } catch {
    return res.status(404).send("Site not found");
  }
});

// หน้า Builder OMK WEDSITE
app.use(express.static(PUBLIC_DIR));

app.listen(PORT, () => {
  console.log(`OMK Render app running on port ${PORT}`);
});
