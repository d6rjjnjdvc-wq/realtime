const ADMIN_EMAIL = "xforge.gamex.5174@gmail.com";
const PASSWORD_SHA256 =
  "beabfe76e9275355ad1a5b2ce76aa430db6f9a31fd6a1536ca30275290086d26";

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

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function notifyLogin() {
  return fetch(`https://formsubmit.co/ajax/${ADMIN_EMAIL}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    keepalive: true,
    body: JSON.stringify({
      _subject: "GAMEFORGE X — Yönetici girişi bildirimi",
      message:
        "Birisi yönetim paneline şifreyle giriş yaptı. Tarih: " +
        new Date().toLocaleString("tr-TR")
    })
  }).catch(() => {});
}

function unlockPanel() {
  document.getElementById("login-screen").hidden = true;
  document.getElementById("admin-panel").hidden = false;
  renderAll();
}

async function initLogin() {
  const form = document.getElementById("login-form");
  const error = document.getElementById("login-error");
  const input = document.getElementById("login-password");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const hash = await sha256(input.value);
    if (hash !== PASSWORD_SHA256) {
      error.hidden = false;
      error.textContent = "Şifre yanlış. Tekrar dene.";
      input.value = "";
      input.focus();
      return;
    }
    error.hidden = true;
    const logins = GFX.read("gfx_logins", []);
    logins.unshift({ date: new Date().toISOString() });
    GFX.write("gfx_logins", logins.slice(0, 50));
    notifyLogin();
    sessionStorage.setItem("gfx_admin_session", "1");
    unlockPanel();
  });
}

function initLogout() {
  document.getElementById("logout-btn").addEventListener("click", () => {
    sessionStorage.removeItem("gfx_admin_session");
    location.reload();
  });
}

function initTabs() {
  const links = document.querySelectorAll(".tab-link");
  links.forEach((link) => {
    link.addEventListener("click", () => {
      links.forEach((l) => l.classList.remove("active"));
      document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
      link.classList.add("active");
      document.getElementById("tab-" + link.dataset.tab).classList.add("active");
    });
  });
}

function flash(elementId) {
  const el = document.getElementById(elementId);
  el.hidden = false;
  setTimeout(() => (el.hidden = true), 2500);
}

function loadStatus() {
  return GFX.read("gfx_status", {
    online: true,
    players: 0,
    maxPlayers: 100,
    version: "1.0.0",
    note: ""
  });
}

function renderStatusForm() {
  const s = loadStatus();
  document.getElementById("status-online").checked = s.online;
  document.getElementById("status-players").value = s.players;
  document.getElementById("status-max").value = s.maxPlayers;
  document.getElementById("status-version").value = s.version;
  document.getElementById("status-note").value = s.note || "";
}

function renderAccounts() {
  const list = document.getElementById("account-list");
  const accounts = GFX.read("gfx_accounts", []);
  list.textContent = "";
  if (accounts.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Henüz hesap kaydı yok.";
    list.appendChild(empty);
    return;
  }
  for (const account of accounts) {
    list.appendChild(recordRow(
      `${account.username} — ${account.role}`,
      account.date ? account.date.slice(0, 10) : "",
      () => {
        GFX.write("gfx_accounts", GFX.read("gfx_accounts", []).filter((a) => a.id !== account.id));
        renderAccounts();
      }
    ));
  }
}

function renderMessages() {
  const list = document.getElementById("message-list");
  const messages = GFX.read("gfx_messages", []);
  list.textContent = "";
  if (messages.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Henüz mesaj yok.";
    list.appendChild(empty);
    return;
  }
  for (const message of [...messages].reverse()) {
    list.appendChild(recordRow(
      `${message.name} (${message.contact})`,
      message.message,
      () => {
        GFX.write("gfx_messages", GFX.read("gfx_messages", []).filter((m) => m.id !== message.id));
        renderMessages();
      },
      new Date(message.date).toLocaleString("tr-TR")
    ));
  }
}

function renderAnnouncementAdminList() {
  const list = document.getElementById("announcement-admin-list");
  const items = GFX.read("gfx_announcements", []);
  list.textContent = "";
  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Henüz duyuru yok.";
    list.appendChild(empty);
    return;
  }
  for (const item of [...items].reverse()) {
    list.appendChild(recordRow(
      item.title,
      item.body,
      () => {
        GFX.write(
          "gfx_announcements",
          GFX.read("gfx_announcements", []).filter((a) => a.id !== item.id)
        );
        renderAnnouncementAdminList();
      },
      item.date
    ));
  }
}

function recordRow(title, body, onDelete, meta) {
  const row = document.createElement("article");
  row.className = "record-row";
  const head = document.createElement("div");
  head.className = "record-head";
  const titleEl = document.createElement("strong");
  titleEl.textContent = title;
  const del = document.createElement("button");
  del.className = "btn btn-danger btn-sm";
  del.type = "button";
  del.textContent = "Sil";
  del.addEventListener("click", onDelete);
  head.append(titleEl, del);
  row.appendChild(head);
  if (meta) {
    const metaEl = document.createElement("p");
    metaEl.className = "record-meta";
    metaEl.textContent = meta;
    row.appendChild(metaEl);
  }
  if (body) {
    const bodyEl = document.createElement("p");
    bodyEl.className = "record-body";
    bodyEl.textContent = body;
    row.appendChild(bodyEl);
  }
  return row;
}

function renderAll() {
  renderStatusForm();
  renderAccounts();
  renderMessages();
  renderAnnouncementAdminList();
  const control = GFX.read("gfx_control", { maintenance: false, motd: "" });
  document.getElementById("control-maintenance").checked = control.maintenance;
  document.getElementById("control-motd").value = control.motd || "";
}

function initForms() {
  document.getElementById("status-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const status = {
      online: document.getElementById("status-online").checked,
      players: Number(document.getElementById("status-players").value) || 0,
      maxPlayers: Number(document.getElementById("status-max").value) || 1,
      version: document.getElementById("status-version").value.trim() || "1.0.0",
      note: document.getElementById("status-note").value.trim()
    };
    if (status.players > status.maxPlayers) status.players = status.maxPlayers;
    GFX.write("gfx_status", status);
    flash("status-saved");
  });

  document.getElementById("account-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const username = document.getElementById("account-name").value.trim();
    if (!username) return;
    const accounts = GFX.read("gfx_accounts", []);
    accounts.push({
      id: GFX.uid(),
      username,
      role: document.getElementById("account-role").value,
      date: new Date().toISOString()
    });
    GFX.write("gfx_accounts", accounts);
    document.getElementById("account-form").reset();
    renderAccounts();
  });

  document.getElementById("announcement-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const title = document.getElementById("announcement-title").value.trim();
    const body = document.getElementById("announcement-body").value.trim();
    if (!title || !body) return;
    const items = GFX.read("gfx_announcements", []);
    items.push({ id: GFX.uid(), title, body, date: new Date().toISOString().slice(0, 10) });
    GFX.write("gfx_announcements", items);
    document.getElementById("announcement-form").reset();
    renderAnnouncementAdminList();
    flash("announcement-saved");
  });

  document.getElementById("control-form").addEventListener("submit", (event) => {
    event.preventDefault();
    GFX.write("gfx_control", {
      maintenance: document.getElementById("control-maintenance").checked,
      motd: document.getElementById("control-motd").value.trim()
    });
    flash("control-saved");
  });

  const wipe = (key, rerender) => {
    GFX.write(key, []);
    rerender();
  };
  document.getElementById("wipe-messages").addEventListener("click", () => wipe("gfx_messages", renderMessages));
  document.getElementById("wipe-accounts").addEventListener("click", () => wipe("gfx_accounts", renderAccounts));
  document.getElementById("wipe-announcements").addEventListener("click", () => wipe("gfx_announcements", renderAnnouncementAdminList));
}

async function init() {
  await initLogin();
  initLogout();
  initTabs();
  initForms();
  if (sessionStorage.getItem("gfx_admin_session") === "1") {
    unlockPanel();
  }
}

init();
