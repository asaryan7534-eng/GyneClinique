# Gyne Clinique — AI Sales Chat Agent

An embeddable AI chat widget for **Dr. Sarita Malik's Gyne Clinique** in Mohali. Handles visitor inquiries 24/7 about PCOS, pregnancy, infertility, menopause, and booking — converting website visitors into calls and appointments.

## Features

- 💬 **Warm, empathetic chat** — Namaste greeting with women's health context
- 🎯 **Quick-tap chips** — PCOS, Pregnancy, Infertility, Menopause, Book Appointment, Clinic Hours
- 📞 **Phone reveal after 2 exchanges** — Shows 088377 32014 + click-to-call button
- 📍 **Location card** — Sector 80, Mohali
- 📱 **Mobile-responsive** — Works on any device
- 🔌 **Single-file embed** — Just add `<script src="widget.js"></script>` to any site

## Setup

```bash
npm install
npm start
```

Server starts at `http://localhost:3000`.

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/greeting` | GET | Returns greeting + quick-tap chips |
| `/api/chat` | POST | Send message, get response (body: `{ message, sessionId }`) |
| `/api/reset` | POST | Reset conversation (body: `{ sessionId }`) |
| `/api/clinic` | GET | Returns clinic info |

## Embed on Any Website

```html
<script src="https://your-server.com/widget.js"></script>
```

Optional: configure API base URL via `data-api-base`:
```html
<script src="https://your-server.com/widget.js" data-api-base="https://your-server.com"></script>
```

## Clinic Info

- **Doctor**: Dr. Sarita Malik (4.9⭐)
- **Phone**: 088377 32014
- **Address**: Sector 80, Mohali (near Chandigarh, Panchkula)
- **Hours**: Open till 8 PM
- **Services**: PCOS, Pregnancy Care, Infertility Treatment, Menopause Support, Hormonal Health

## Demo
git clone https://github.com/asaryan7534-eng/GyneClinique.git
cd GyneClinique
npm install
npm start
# Opens at http://localhost:3000
Open `http://localhost:3000/` in your browser and click the chat bubble at the bottom-right corner.
