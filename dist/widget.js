/**
 * Gyne Clinique Chat Widget — Self-contained embeddable widget
 *
 * Injected as a floating chat bubble (bottom-right) that opens into a
 * full chat panel. Connects to the Gyne Clinique backend API.
 *
 * Usage:
 *   <script src="https://your-server.com/widget.js"></script>
 *
 * Configuration via data attributes on the script tag:
 *   data-api-base="https://..."  — Backend API base URL (default: auto-detected from script src)
 */

(function () {
  "use strict";

  // ─── Configuration ──────────────────────────────────────────────────────────
  const SCRIPT = document.currentScript;
  const API_BASE = SCRIPT.getAttribute("data-api-base") || "";

  // ─── Inject Styles ──────────────────────────────────────────────────────────
  function injectStyles() {
    if (document.getElementById("gyne-chat-widget-styles")) return;

    const link = document.createElement("link");
    link.id = "gyne-chat-widget-styles";
    link.rel = "stylesheet";
    link.href = API_BASE + "/widget.css";
    document.head.appendChild(link);
  }

  // ─── SVG Icons ──────────────────────────────────────────────────────────────
  const ICONS = {
    chat: '<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/><path d="M7 9h10v2H7zm0-3h10v2H7zm0 6h7v2H7z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>',
    call: '<svg viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>',
    location: '<svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>',
  };

  // ─── State ──────────────────────────────────────────────────────────────────
  let sessionId = "gyne-session-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  let exchangeCount = 0;
  let isOpen = false;
  let isTyping = false;

  // ─── DOM References ─────────────────────────────────────────────────────────
  let bubbleEl, panelEl, messagesEl, chipsEl, inputEl, sendEl;

  // ─── API Helpers ────────────────────────────────────────────────────────────
  function apiGreeting() {
    return fetch(API_BASE + "/api/greeting", {
      headers: { "X-Session-Id": sessionId },
    }).then(function (r) { return r.json(); });
  }

  function apiChat(message) {
    return fetch(API_BASE + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: message, sessionId: sessionId }),
    }).then(function (r) { return r.json(); });
  }

  // ─── Widget Build ───────────────────────────────────────────────────────────
  function buildWidget() {
    // Bubble
    bubbleEl = document.createElement("button");
    bubbleEl.className = "gyne-chat-bubble";
    bubbleEl.setAttribute("aria-label", "Open Gyne Clinique chat");
    bubbleEl.innerHTML = ICONS.chat;
    bubbleEl.addEventListener("click", togglePanel);
    document.body.appendChild(bubbleEl);

    // Panel
    panelEl = document.createElement("div");
    panelEl.className = "gyne-chat-panel gyne-hidden";
    panelEl.innerHTML =
      '<div class="gyne-chat-header">' +
        '<div class="gyne-chat-header-icon">👩‍⚕️</div>' +
        '<div class="gyne-chat-header-text">' +
          '<div class="gyne-chat-header-title">Gyne Clinique</div>' +
          '<div class="gyne-chat-header-subtitle">Dr. Sarita Malik</div>' +
        '</div>' +
        '<button class="gyne-chat-header-close" aria-label="Close chat">' + ICONS.close + '</button>' +
      '</div>' +
      '<div class="gyne-chat-messages"></div>' +
      '<div class="gyne-chat-chips"></div>' +
      '<div class="gyne-chat-input-area">' +
        '<input class="gyne-chat-input" type="text" placeholder="Type your message..." />' +
        '<button class="gyne-chat-send-btn" aria-label="Send">' + ICONS.send + '</button>' +
      '</div>';

    document.body.appendChild(panelEl);

    // Header close
    panelEl.querySelector(".gyne-chat-header-close").addEventListener("click", togglePanel);

    // Messages area
    messagesEl = panelEl.querySelector(".gyne-chat-messages");
    chipsEl = panelEl.querySelector(".gyne-chat-chips");
    inputEl = panelEl.querySelector(".gyne-chat-input");
    sendEl = panelEl.querySelector(".gyne-chat-send-btn");

    // Send handlers
    function handleSend() {
      var msg = inputEl.value.trim();
      if (!msg || isTyping) return;
      inputEl.value = "";
      sendMessage(msg);
    }

    sendEl.addEventListener("click", handleSend);
    inputEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") handleSend();
    });
  }

  // ─── Toggle ─────────────────────────────────────────────────────────────────
  function togglePanel() {
    isOpen = !isOpen;
    panelEl.classList.toggle("gyne-hidden", !isOpen);

    if (isOpen) {
      bubbleEl.style.display = "none";
      if (messagesEl.children.length === 0) {
        showGreeting();
      }
      inputEl.focus();
    } else {
      bubbleEl.style.display = "flex";
    }
  }

  // ─── Show Greeting ──────────────────────────────────────────────────────────
  function showGreeting() {
    addMessage("Namaste! I'm Gyne Clinique's assistant. How can I help you today?", "bot");
    apiGreeting().then(function (data) {
      if (data.chips) renderChips(data.chips);
    });
  }

  // ─── Add Message ────────────────────────────────────────────────────────────
  function addMessage(text, role) {
    var div = document.createElement("div");
    div.className = "gyne-chat-message gyne-chat-message-" + role;
    div.textContent = text;
    messagesEl.appendChild(div);
    scrollToBottom();
  }

  // ─── Add Card ───────────────────────────────────────────────────────────────
  function addCard(phone, address) {
    var existing = messagesEl.querySelector(".gyne-chat-card");
    if (existing) return;

    var card = document.createElement("div");
    card.className = "gyne-chat-card";
    card.innerHTML =
      '<div class="gyne-chat-card-title">📞 Contact & Location</div>' +
      '<div class="gyne-chat-card-item">' + ICONS.call + ' <strong>' + phone + '</strong></div>' +
      '<div class="gyne-chat-card-item">' + ICONS.location + ' ' + address + '</div>' +
      '<a class="gyne-chat-card-call-btn" href="tel:' + phone.replace(/\s/g, "") + '">' + ICONS.call + ' Call Now</a>';
    messagesEl.appendChild(card);
    scrollToBottom();
  }

  // ─── Typing Indicator ───────────────────────────────────────────────────────
  function showTyping() {
    if (isTyping) return;
    isTyping = true;

    var typing = document.createElement("div");
    typing.className = "gyne-chat-typing";
    typing.id = "gyne-typing-indicator";
    typing.innerHTML = "<span></span><span></span><span></span>";
    messagesEl.appendChild(typing);
    scrollToBottom();
  }

  function hideTyping() {
    isTyping = false;
    var el = document.getElementById("gyne-typing-indicator");
    if (el) el.remove();
  }

  // ─── Render Chips ───────────────────────────────────────────────────────────
  function renderChips(chips) {
    chipsEl.innerHTML = "";
    if (!chips || chips.length === 0) return;

    chips.forEach(function (chip) {
      var btn = document.createElement("button");
      btn.className = "gyne-chat-chip";
      btn.textContent = chip;
      btn.addEventListener("click", function () {
        chipsEl.innerHTML = "";
        sendMessage(chip);
      });
      chipsEl.appendChild(btn);
    });
  }

  // ─── Scroll to Bottom ───────────────────────────────────────────────────────
  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // ─── Send Message ───────────────────────────────────────────────────────────
  function sendMessage(text) {
    addMessage(text, "user");
    exchangeCount++;
    chipsEl.innerHTML = "";
    showTyping();

    apiChat(text).then(function (data) {
      hideTyping();
      if (data.response) {
        addMessage(data.response, "bot");

        // Check if exchange count >= 2 (phone/location reveal)
        // The backend injects this info into the response, but also show a card
        if (exchangeCount >= 2) {
          addCard("088377 32014", "Sector 80, Mohali");
        }
      }
      if (data.chips) renderChips(data.chips);
    }).catch(function (err) {
      hideTyping();
      addMessage("I'm sorry, I'm having trouble connecting. Please call us directly at 088377 32014.", "bot");
    });
  }

  // ─── Init ───────────────────────────────────────────────────────────────────
  function init() {
    injectStyles();
    // Delay slightly to ensure page is ready
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", buildWidget);
    } else {
      buildWidget();
    }
  }

  init();
})();