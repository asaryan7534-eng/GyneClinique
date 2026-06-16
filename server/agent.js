/**
 * agent.js — Gyne Clinique Conversation Engine
 *
 * Rules-based intent classifier + stateful conversation engine.
 * No external LLM API needed — domain is constrained enough for keyword matching.
 *
 * Handles intents: PCOS, Pregnancy, Infertility, Menopause, Booking, General
 * State management: tracks exchange count per session, injects phone/location after 2 exchanges.
 */

const fs = require("fs");
const path = require("path");

// ─── Clinic Info ───────────────────────────────────────────────────────────────
const CLINIC = {
  doctor: "Dr. Sarita Malik",
  rating: "4.9⭐",
  phone: "088377 32014",
  address: "Sector 80, Mohali",
  area: "near Chandigarh, Panchkula",
  hours: "Open till 8 PM",
};

// ─── Greeting ──────────────────────────────────────────────────────────────────
const GREETING =
  "Namaste! I'm Gyne Clinique's assistant. How can I help you today?";

const QUICK_CHIPS = ["PCOS", "Pregnancy", "Infertility", "Menopause", "Book Appointment", "Clinic Hours"];

// ─── Load conversation scripts ────────────────────────────────────────────────
const conversationsDir = path.join(__dirname, "conversations");
const INTENTS = new Map();

function loadConversations() {
  const files = fs.readdirSync(conversationsDir).filter((f) => f.endsWith(".json"));
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(path.join(conversationsDir, file), "utf-8"));
    INTENTS.set(data.intent, data);
  }
}

loadConversations();

// ─── Session Store (in-memory) ────────────────────────────────────────────────
const sessions = new Map();

function getSession(sessionId) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, {
      exchangeCount: 0,
      currentIntent: null,
      matchedFollowUpIndex: null,
    });
  }
  return sessions.get(sessionId);
}

// ─── Intent Classification ────────────────────────────────────────────────────
function classifyIntent(message) {
  const lower = message.toLowerCase().trim();

  // Check for exact quick-chip matches first
  const chipMap = {
    "pcos": "pcos",
    "pregnancy": "pregnancy",
    "infertility": "infertility",
    "menopause": "menopause",
    "book appointment": "booking",
    "clinic hours": "booking",
  };

  if (chipMap[lower]) return chipMap[lower];

  // Score each intent based on keyword matches
  let bestIntent = "general";
  let bestScore = 0;

  for (const [intentName, intentData] of INTENTS.entries()) {
    let score = 0;
    for (const keyword of intentData.keywords) {
      const kw = keyword.toLowerCase();
      if (lower.includes(kw)) {
        // Weight: exact matches score higher
        score += kw.length > 4 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intentName;
    }
  }

  return bestIntent;
}

// ─── Match follow-up within an intent ─────────────────────────────────────────
function matchFollowUp(message, intentData) {
  const lower = message.toLowerCase();
  const followUps = intentData.followUps || [];

  for (const fu of followUps) {
    for (const kw of fu.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        return fu;
      }
    }
  }

  // If no specific follow-up matched within the same intent,
  // return the first follow-up as a default
  return followUps.length > 0 ? followUps[0] : null;
}

// ─── Build the phone/location snippet ─────────────────────────────────────────
function getPhoneLocationSnippet() {
  return (
    `📞 You can speak with ${CLINIC.doctor} directly at **${CLINIC.phone}** ` +
    `📍 Located at ${CLINIC.address}, ${CLINIC.area}`
  );
}

function getNudge() {
  const nudges = [
    "Would you like to book an appointment? Feel free to call us at " + CLINIC.phone + ".",
    "Feel free to call the clinic anytime at " + CLINIC.phone + " — we're here for you.",
    "You can book a consultation by calling us at " + CLINIC.phone + ". We're open till 8 PM!",
  ];
  return nudges[Math.floor(Math.random() * nudges.length)];
}

// ─── Generate Response ────────────────────────────────────────────────────────
function generateResponse(sessionId, message) {
  const session = getSession(sessionId);
  session.exchangeCount++;

  const lower = message.toLowerCase().trim();

  // ── First user message ──────────────────────────────────────────────────────
  if (session.exchangeCount === 1) {
    const intentName = classifyIntent(message);
    const intentData = INTENTS.get(intentName);
    session.currentIntent = intentName;

    let response = intentData.greeting;

    // Check if message asks a specific follow-up right away
    const matchedFu = matchFollowUp(message, intentData);
    if (matchedFu && matchedFu.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      session.matchedFollowUpIndex = intentData.followUps.indexOf(matchedFu);
      response = intentData.greeting + "\n\n" + matchedFu.response;
    }

    // Check if the message has a location query
    if (lower.includes("address") || lower.includes("where") || lower.includes("location") || lower.includes("sector") || lower.includes("mohali")) {
      response = `Gyne Clinique is located at **${CLINIC.address}**, ${CLINIC.area}. It's open till 8 PM. ${CLINIC.doctor} (${CLINIC.rating}) would be happy to see you!`;
    }

    // Check for phone/contact query
    if (lower.includes("phone") || lower.includes("call") || lower.includes("contact") || lower.includes("number")) {
      response = `You can reach us at **${CLINIC.phone}**. ${CLINIC.doctor} and her team are available till 8 PM. Feel free to call anytime during clinic hours!`;
    }

    response += "\n\n" + getNudge();
    return { response, chips: QUICK_CHIPS };
  }

  // ── Subsequent exchanges ────────────────────────────────────────────────────
  const intentData = INTENTS.get(session.currentIntent || classifyIntent(message));
  if (!intentData) {
    return {
      response: `I'd be happy to help you with that. ${CLINIC.doctor} at Gyne Clinique in ${CLINIC.address} offers comprehensive gynecology services. ${getNudge()}`,
      chips: QUICK_CHIPS,
    };
  }

  // Update intent if the user changed topic
  const newIntent = classifyIntent(message);
  if (newIntent !== session.currentIntent && newIntent !== "general") {
    session.currentIntent = newIntent;
    const newIntentData = INTENTS.get(newIntent);
    let response = newIntentData.greeting;
    const matchedFu = matchFollowUp(message, newIntentData);
    if (matchedFu) {
      response += "\n\n" + matchedFu.response;
    }
    response += "\n\n" + getNudge();
    return { response, chips: QUICK_CHIPS };
  }

  // Match follow-up within current intent
  const matchedFu = matchFollowUp(message, intentData);
  let response;

  if (matchedFu) {
    session.matchedFollowUpIndex = intentData.followUps.indexOf(matchedFu);
    response = matchedFu.response;
  } else {
    // Generic follow-up: use the intent's closing
    response = intentData.closing || intentData.greeting;
  }

  // ── Phone/Location reveal after 2 exchanges ─────────────────────────────────
  if (session.exchangeCount >= 2) {
    response += "\n\n" + getPhoneLocationSnippet();
  }

  response += "\n\n" + getNudge();
  return { response, chips: QUICK_CHIPS };
}

// ─── Reset session ────────────────────────────────────────────────────────────
function resetSession(sessionId) {
  sessions.delete(sessionId);
}

// ─── Exports ──────────────────────────────────────────────────────────────────
module.exports = {
  GREETING,
  QUICK_CHIPS,
  generateResponse,
  resetSession,
  CLINIC,
};