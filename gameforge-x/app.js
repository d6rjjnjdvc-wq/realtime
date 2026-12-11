const GFX = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
};

const DEFAULT_STATUS = {
  online: true,
  players: 0,
  maxPlayers: 100,
  version: "1.0.0",
  note: ""
};

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: "welcome",
    title: "GAMEFORGE X açıldı!",
    body: "Sunucumuz resmen yayında. Özellik duyurularını bu bölümden takip et.",
    date: new Date().toISOString().slice(0, 10)
  }
];

function loadStatus() {
  return { ...DEFAULT_STATUS, ...GFX.read("gfx_status", {}) };
}

function loadAnnouncements() {
  return GFX.read("gfx_announcements", DEFAULT_ANNOUNCEMENTS);
}

function renderStatus() {
  const s = loadStatus();
  const badge = document.getElementById("status-badge");
  badge.textContent = s.online ? "ÇEVRİMİÇİ" : "KAPALI";
  badge.classList.toggle("badge-online", s.online);
  badge.classList.toggle("badge-offline", !s.online);
  document.getElementById("status-players").textContent =
    `${s.players} / ${s.maxPlayers}`;
  document.getElementById("status-version").textContent = s.version;
  const noteRow = document.getElementById("status-note-row");
  if (s.note) {
    noteRow.hidden = false;
    document.getElementById("status-note").textContent = s.note;
  } else {
    noteRow.hidden = true;
  }
}

function renderAnnouncements() {
  const list = document.getElementById("announcement-list");
  const items = [...loadAnnouncements()].sort((a, b) =>
    (b.date || "").localeCompare(a.date || "")
  );
  list.textContent = "";
  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Şimdilik duyuru yok.";
    list.appendChild(empty);
    return;
  }
  for (const item of items) {
    const card = document.createElement("article");
    card.className = "card announcement-card";
    const meta = document.createElement("p");
    meta.className = "announcement-meta";
    meta.textContent = item.date || "";
    const title = document.createElement("h3");
    title.textContent = item.title;
    const body = document.createElement("p");
    body.textContent = item.body;
    card.append(meta, title, body);
    list.appendChild(card);
  }
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  const result = document.getElementById("contact-result");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const message = {
      id: GFX.uid(),
      name: String(data.get("name") || "").trim(),
      contact: String(data.get("contact") || "").trim(),
      message: String(data.get("message") || "").trim(),
      date: new Date().toISOString(),
      read: false
    };
    if (!message.name || !message.contact || !message.message) return;

    const messages = GFX.read("gfx_messages", []);
    messages.push(message);
    GFX.write("gfx_messages", messages);

    let emailed = false;
    try {
      const response = await fetch(
        "https://formsubmit.co/ajax/xforge.gamex.5174@gmail.com",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: "GAMEFORGE X — Yetkili mesajı",
            name: message.name,
            contact: message.contact,
            message: message.message
          })
        }
      );
      emailed = response.ok;
    } catch {
      emailed = false;
    }

    result.hidden = false;
    result.textContent = emailed
      ? "Mesajın yetkililere iletildi. Teşekkürler!"
      : "Mesajın kaydedildi ve yönetim paneline düştü. Teşekkürler!";
    form.reset();
  });
}

renderStatus();
renderAnnouncements();
initContactForm();
