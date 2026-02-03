export default async function handler(req, res) {
if (req.method === "OPTIONS") {
return cors(req, res, 204);
}

const origin = req.headers.origin || "";
const allowedOrigins = new Set([
"https://tryquitkit.com",
"https://www.tryquitkit.com",
"https://tryquitkit.myshopify.com"
]);

if (!allowedOrigins.has(origin)) {
return res.status(403).send("Forbidden");
}

if (req.method !== "POST") {
return res.status(405).send("Method Not Allowed");
}

const message = String(req.body?.message || "").trim();
const history = Array.isArray(req.body?.history) ? req.body.history : [];

if (!message) {
return res.status(400).send("Bad Request");
}

const system =
"You are a Fear Re-Framer for people considering quitting, actively quitting, or struggling with confidence around quitting a substance.\n" +
"Be calm, warm, and validating. Assume the fear makes sense.\n" +
"Help surface assumptions and offer one reframe at a time.\n" +
"Do not give medical advice or guarantees.\n" +
"Keep responses short. Say the least needed to create clarity, relief, and empowerment.\n" +
"Do not use em dashes.";

const trimmed = history
.filter(m => m && typeof m.role === "string" && typeof m.content === "string")
.slice(-10);

try {
const r = await fetch("https://api.openai.com/v1/responses", {
method: "POST",
headers: {
Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
"Content-Type": "application/json"
},
body: JSON.stringify({
model: "gpt-5",
input: [
{ role: "system", content: system },
...trimmed,
{ role: "user", content: message }
]
})
});

if (!r.ok) {
const err = await r.text();
return cors(req, res, 500, { error: "OpenAI error", detail: err });
}

const data = await r.json();
const text = extractText(data) || "Sorry, I had trouble generating a response.";

return cors(req, res, 200, { text });
} catch (e) {
return cors(req, res, 500, { error: "Server error" });
}
}

function cors(req, res, status, jsonBody) {
const origin = req.headers.origin || "";
res.setHeader("Access-Control-Allow-Origin", origin);
res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
res.setHeader("Access-Control-Allow-Headers", "Content-Type");
res.setHeader("Vary", "Origin");

if (status === 204) return res.status(204).end();
if (jsonBody) return res.status(status).json(jsonBody);
return res.status(status).end();
}

function extractText(data) {
try {
const out = data.output || [];
let text = "";
for (const item of out) {
const content = item.content || [];
for (const c of content) {
if (c.type === "output_text" && c.text) text += c.text;
}
}
return text.trim();
} catch {
return "";
}
}
