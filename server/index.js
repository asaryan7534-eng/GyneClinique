/**
 * index.js — Gyne Clinique AI Chat Agent Server
 *
 * Express API server that serves the chat widget frontend and handles
 * conversation requests via the rules-based agent engine.
 */

const express = require("express");
const path = require("path");
const agent = require("./agent");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());

// CORS — allow embedding on any site
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

// ─── Static Files ─────────────────────────────────────────────────────────────
// Serve the dist folder for the widget and demo page
app.use(express.static(path.join(__dirname, "..", "dist")));

// ─── API Routes ───────────────────────────────────────────────────────────────

/**
 * GET /api/greeting
 * Returns the initial greeting message and quick-tap chips
 */
app.get("/api/greeting", (req, res) => {
  const sessionId = req.headers["x-session-id"] || `session-${Date.now()}`;
  res.json({
    sessionId,
    greeting: agent.GREETING,
    chips: agent.QUICK_CHIPS,
    clinic: agent.CLINIC,
  });
});

/**
 * POST /api/chat
 * Accepts a user message and returns the agent's response
 * Body: { message: string, sessionId: string }
 */
app.post("/api/chat", (req, res) => {
  const { message, sessionId } = req.body;

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ error: "Message is required" });
  }

  const id = sessionId || `session-${Date.now()}`;
  const result = agent.generateResponse(id, message.trim());

  res.json({
    sessionId: id,
    response: result.response,
    chips: result.chips,
    exchangeCount: agent.getSession ? agent.getSession(id).exchangeCount : undefined,
  });
});

/**
 * POST /api/reset
 * Reset a conversation session
 */
app.post("/api/reset", (req, res) => {
  const { sessionId } = req.body;
  if (sessionId) {
    agent.resetSession(sessionId);
  }
  res.json({ status: "reset", sessionId });
});

/**
 * GET /api/clinic
 * Returns clinic information
 */
app.get("/api/clinic", (req, res) => {
  res.json(agent.CLINIC);
});

// ─── Serve everything else as static from dist ───────────────────────────────
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "dist", "embed.html"));
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🏥 Gyne Clinique AI Agent running on http://0.0.0.0:${PORT}`);
  console.log(`   API: http://0.0.0.0:${PORT}/api/chat`);
  console.log(`   Demo: http://0.0.0.0:${PORT}/`);
});