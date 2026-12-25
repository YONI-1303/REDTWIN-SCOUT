const https = require("node:https");
const dns = require("node:dns").promises;
const net = require("node:net");

const MAX_BYTES = 1500000;
const MAX_CHARS = 45000;
const MAX_REDIRECTS = 3;
const RATE_WINDOW = 60000;
const RATE_LIMIT = 16;
const hits = new Map();

function isPublicIp(ip) {
  const family = net.isIP(ip);
  if (family === 4) {
    const p = ip.split(".").map(Number);
    if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
    const a = p[0], b = p[1], c = p[2];
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2))) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (family === 6) {
    const x = ip.toLowerCase();
    if (x === "::" || x === "::1" || x.startsWith("::ffff:")) return false;
    if (x.startsWith("fc") || x.startsWith("fd") || /^fe[89ab]/.test(x) || x.startsWith("ff")) return false;
    if (x.startsWith("2001:db8:") || x.startsWith("2001:10:")) return false;
    return true;
  }
  return false;
}

async function validateTarget(url) {
  if (url.protocol !== "https:") throw new Error("Only public HTTPS pages can be fetched.");
  if (url.username || url.password) throw new Error("URLs containing embedded login details are not allowed.");
  if (url.port && url.port !== "443") throw new Error("Only the standard HTTPS port is allowed.");
  if (url.hostname.length > 253 || net.isIP(url.hostname)) throw new Error("Use a public website domain name, not an IP address.");
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host.includes(".") || /(^|\.)((localhost)|local|internal|test|invalid|example)$/.test(host)) {
    throw new Error("That hostname is not a public website domain.");
  }
  let addresses;
  try { addresses = await dns.lookup(host, { all: true, verbatim: true }); }
  catch (_) { throw new Error("The website domain could not be resolved."); }
  if (!addresses.length || addresses.some((entry) => !isPublicIp(entry.address))) {
    throw new Error("The website resolved to a restricted network address and was blocked.");
  }
  return addresses[0];
}

function requestOnce(url, address) {
  return new Promise((resolve, reject) => {
    const options = {
      protocol: "https:",
      hostname: url.hostname,
      port: 443,
      method: "GET",
      path: (url.pathname || "/") + url.search,
      headers: {
        "User-Agent": "OfferShield-Evidence-Checker/1.0",
        "Accept": "text/html,application/xhtml+xml,text/plain,application/json;q=0.8,*/*;q=0.4",
        "Accept-Language": "en-US,en;q=0.8"
      },
      lookup: function (_hostname, opts, callback) {
        if (opts && opts.all) return callback(null, [address]);
        return callback(null, address.address, address.family);
      },
      servername: url.hostname
    };
    const req = https.request(options, (res) => {
      const status = res.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(status)) {
        const location = res.headers.location;
        res.resume();
        return resolve({ redirect: location || null });
      }
      if (status < 200 || status >= 300) {
        res.resume();
        return reject(new Error("The page returned HTTP " + status + ". It may block automated requests or require sign-in."));
      }
      const type = String(res.headers["content-type"] || "").toLowerCase();
      if (!(type.includes("text/html") || type.includes("application/xhtml+xml") || type.includes("text/plain") || type.includes("application/json"))) {
        res.resume();
        return reject(new Error("This page did not return readable HTML or text. PDFs, images and downloads are not supported yet."));
      }
      const length = Number(res.headers["content-length"] || 0);
      if (length > MAX_BYTES) {
        res.destroy();
        return reject(new Error("The page is larger than the current 1.5 MB safety limit."));
      }
      const chunks = [];
      let bytes = 0;
      res.on("data", (chunk) => {
        bytes += chunk.length;
        if (bytes > MAX_BYTES) {
          res.destroy(new Error("The page exceeded the 1.5 MB safety limit."));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => resolve({ body: Buffer.concat(chunks).toString("utf8"), contentType: type, status }));
      res.on("error", reject);
    });
    req.setTimeout(8000, () => req.destroy(new Error("The website took too long to respond.")));
    req.on("error", reject);
    req.end();
  });
}

async function fetchPage(rawUrl, redirects) {
  let target;
  try { target = new URL(rawUrl); } catch (_) { throw new Error("Enter a valid public HTTPS URL."); }
  const address = await validateTarget(target);
  const result = await requestOnce(target, address);
  if (result.redirect) {
    if (redirects >= MAX_REDIRECTS) throw new Error("The page redirected too many times.");
    let next;
    try { next = new URL(result.redirect, target); } catch (_) { throw new Error("The page returned an invalid redirect."); }
    return fetchPage(next.href, redirects + 1);
  }
  return { ...result, finalUrl: target.href };
}

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(Number(n)); } catch (_) { return " "; } })
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => { try { return String.fromCodePoint(parseInt(n, 16)); } catch (_) { return " "; } });
}

function toPageText(html) {
  return decodeEntities(String(html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|canvas|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<(nav|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_CHARS);
}

function getClientKey(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || "unknown";
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, error: "Use POST to fetch a public source page." });
  }
  const key = getClientKey(req);
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((time) => now - time < RATE_WINDOW);
  if (recent.length >= RATE_LIMIT) return res.status(429).json({ success: false, error: "Too many checks from this connection. Please try again later." });
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 3000) {
    for (const [k, values] of hits) if (!values.length || now - values[values.length - 1] > RATE_WINDOW) hits.delete(k);
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_) { body = null; }
  }
  const rawUrl = body && typeof body.url === "string" ? body.url.trim() : "";
  if (!rawUrl || rawUrl.length > 2048) return res.status(400).json({ success: false, error: "Provide one public HTTPS page URL under 2,048 characters." });
  try {
    const parsed = new URL(rawUrl);
    const result = await fetchPage(parsed.href, 0);
    const page = result.body;
    const titleMatch = page.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeEntities(titleMatch[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).slice(0, 180) : "";
    const text = toPageText(page);
    if (text.length < 60) throw new Error("The page returned too little readable text. It may be JavaScript-only or protected.");
    const final = new URL(result.finalUrl);
    return res.status(200).json({
      success: true,
      title,
      url: result.finalUrl,
      hostname: final.hostname,
      contentType: result.contentType,
      fetchedAt: new Date().toISOString(),
      characters: text.length,
      text
    });
  } catch (error) {
    const message = error && error.message ? error.message : "The page could not be fetched.";
    const status = /restricted network|not a public|only public|embedded login|standard HTTPS|IP address/i.test(message) ? 400 : 502;
    return res.status(status).json({ success: false, error: message });
  }
};
