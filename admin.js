/* =========================================
   JAN'S LUCKY - ADMIN DASHBOARD
   Frontend demo only. The admin check below is NOT real security:
   anyone can edit localStorage. Use server-side auth before going live.
========================================= */

const LOGIN_USERS_KEY = "jansLuckyLoginUsers";
const LOGIN_SESSION_KEY = "jansLuckyLoginSession";
const ORDERS_KEY = "jansLuckyOrdersDemo";
const RAFFLE_KEY = "jansLuckyRaffleDemo";
const WINNERS_KEY = "jansLuckyRaffleWinners";

const STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Out for delivery",
  "Ready for pickup",
  "Completed",
  "Cancelled",
];

const STATUS_CLASS = {
  Pending: "s-pending",
  Confirmed: "s-confirmed",
  Preparing: "s-preparing",
  "Out for delivery": "s-delivery",
  "Ready for pickup": "s-delivery",
  Completed: "s-completed",
  Cancelled: "s-cancelled",
};

const $ = (id) => document.getElementById(id);

/* ---------- guard: admin only ---------- */

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(LOGIN_SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

const session = getSession();

if (!session || session.role !== "admin") {
  window.location.replace("admin-login.html");
  throw new Error("Admin login required");
}

$("whoAmI").textContent = "🛡️ " + (session.name || session.email);

/* ---------- helpers ---------- */

function readList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeList(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}

function esc(value = "") {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}

function cash(value) {
  return (
    "₱" +
    Number(value || 0).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function fmtDate(value) {
  const date = new Date(value);

  return isNaN(date) ? "" : date.toLocaleString("en-PH");
}

function toast(message) {
  const box = $("toast");

  box.textContent = message;
  box.classList.add("show");

  setTimeout(() => box.classList.remove("show"), 2400);
}

function newId(prefix) {
  return (
    prefix +
    "-" +
    Date.now().toString(36).toUpperCase() +
    Math.random().toString(36).slice(2, 5).toUpperCase()
  );
}

/* Orders/entries made before roles existed have no id or status. Fix once. */
function loadOrders() {
  const orders = readList(ORDERS_KEY);
  let changed = false;

  orders.forEach((order) => {
    if (!order.id) {
      order.id = newId("ORD");
      changed = true;
    }

    if (!order.status) {
      order.status = "Pending";
      changed = true;
    }
  });

  if (changed) writeList(ORDERS_KEY, orders);

  return orders;
}

function loadEntries() {
  const entries = readList(RAFFLE_KEY);
  let changed = false;

  entries.forEach((entry) => {
    if (!entry.id) {
      entry.id = newId("RFL");
      changed = true;
    }
  });

  if (changed) writeList(RAFFLE_KEY, entries);

  return entries;
}

/* CSV export. Cells starting with = + - @ get a leading ' so spreadsheet
   apps don't run them as formulas. */
function csvCell(value) {
  let text = String(value ?? "");

  if (/^[=+\-@]/.test(text)) text = "'" + text;

  return '"' + text.replace(/"/g, '""') + '"';
}

function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* ---------- stats ---------- */

function renderStats() {
  const orders = loadOrders();

  $("statOrders").textContent = orders.length;
  $("statPending").textContent = orders.filter(
    (order) => order.status === "Pending",
  ).length;
  $("statRevenue").textContent = cash(
    orders
      .filter((order) => order.status === "Completed")
      .reduce((sum, order) => sum + Number(order.total || 0), 0),
  );
  $("statRaffle").textContent = loadEntries().length;
  $("statCustomers").textContent = readList(LOGIN_USERS_KEY).length;
}

/* ---------- orders ---------- */

STATUSES.forEach((status) => {
  const option = document.createElement("option");

  option.value = status;
  option.textContent = status;
  $("orderFilter").appendChild(option);
});

function renderOrders() {
  const query = $("orderSearch").value.trim().toLowerCase();
  const filter = $("orderFilter").value;

  const orders = loadOrders()
    .filter((order) => filter === "All" || order.status === filter)
    .filter(
      (order) =>
        !query ||
        [order.id, order.name, order.phone, order.customerEmail, order.address]
          .join(" ")
          .toLowerCase()
          .includes(query),
    )
    .reverse();

  $("ordersList").innerHTML = orders.length
    ? orders
        .map(
          (order) => `
            <article class="row-card">
              <div class="rc-head">
                <b>${esc(order.id)}</b>
                <span class="badge ${STATUS_CLASS[order.status] || "s-pending"}">
                  ${esc(order.status)}
                </span>
                <small>${esc(fmtDate(order.date))}</small>
              </div>

              <div class="rc-grid">
                <div><span>Customer:</span> ${esc(order.name)}</div>
                <div><span>Contact:</span> ${esc(order.phone)}</div>
                <div><span>Account:</span> ${esc(order.customerEmail || "—")}</div>
                <div><span>Receive:</span> ${esc(order.fulfillment)}${
                  order.fulfillment === "Delivery"
                    ? " — " + esc(order.town)
                    : ""
                }</div>
                ${
                  order.address
                    ? `<div style="grid-column:1/-1"><span>Address:</span> ${esc(order.address)}</div>`
                    : ""
                }
              </div>

              <ul class="rc-items">
                ${(order.items || [])
                  .map(
                    (item) =>
                      `<li>${esc(item.qty)} × ${esc(item.name)} — ${cash(item.price * item.qty)}</li>`,
                  )
                  .join("")}
              </ul>

              ${order.notes ? `<div class="rc-note">📝 ${esc(order.notes)}</div>` : ""}

              <div class="rc-foot">
                <span class="total">${cash(order.total)}</span>

                <select data-status="${esc(order.id)}" aria-label="Order status">
                  ${STATUSES.map(
                    (status) =>
                      `<option ${status === order.status ? "selected" : ""}>${status}</option>`,
                  ).join("")}
                </select>

                <button class="btn danger" data-del-order="${esc(order.id)}">
                  Delete
                </button>
              </div>
            </article>
          `,
        )
        .join("")
    : '<div class="empty">No orders found.</div>';
}

$("ordersList").addEventListener("change", (event) => {
  const select = event.target.closest("[data-status]");

  if (!select) return;

  const orders = loadOrders();
  const order = orders.find((item) => item.id === select.dataset.status);

  if (!order) return;

  order.status = select.value;
  writeList(ORDERS_KEY, orders);

  toast("Order " + order.id + " → " + order.status);
  renderStats();
  renderOrders();
});

$("ordersList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-del-order]");

  if (!button) return;

  if (!confirm("Delete this order permanently?")) return;

  writeList(
    ORDERS_KEY,
    loadOrders().filter((item) => item.id !== button.dataset.delOrder),
  );

  toast("Order deleted.");
  renderStats();
  renderOrders();
});

$("orderSearch").addEventListener("input", renderOrders);
$("orderFilter").addEventListener("change", renderOrders);

$("exportOrders").addEventListener("click", () => {
  const orders = loadOrders();

  if (!orders.length) {
    toast("No orders to export.");
    return;
  }

  downloadCsv("janslucky-orders.csv", [
    [
      "Order ID",
      "Date",
      "Status",
      "Name",
      "Contact",
      "Account email",
      "Receive",
      "Area",
      "Address",
      "Items",
      "Total",
      "Notes",
    ],
    ...orders.map((order) => [
      order.id,
      fmtDate(order.date),
      order.status,
      order.name,
      order.phone,
      order.customerEmail || "",
      order.fulfillment,
      order.town,
      order.address,
      (order.items || []).map((item) => `${item.qty}x ${item.name}`).join("; "),
      order.total,
      order.notes,
    ]),
  ]);
});

/* ---------- raffle ---------- */

function renderRaffle() {
  const query = $("raffleSearch").value.trim().toLowerCase();

  const entries = loadEntries()
    .filter(
      (entry) =>
        !query ||
        [
          entry.name,
          entry.location,
          entry.zone,
          entry.phone,
          entry.facebook,
          entry.email,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
    )
    .reverse();

  $("raffleList").innerHTML = entries.length
    ? entries
        .map(
          (entry) => `
            <article class="row-card">
              <div class="rc-head">
                <b>${esc(entry.name)}</b>
                <small>${esc(fmtDate(entry.created))}</small>
              </div>

              <div class="rc-grid">
                <div><span>From:</span> ${esc(entry.location)}</div>
                <div><span>Zone / Purok:</span> ${esc(entry.zone)}</div>
                <div><span>Contact:</span> ${esc(entry.phone)}</div>
                <div><span>Facebook:</span> ${esc(entry.facebook)}</div>
                <div><span>Account:</span> ${esc(entry.email || "—")}</div>
                <div><span>Prize:</span> ${esc(entry.prize || "—")}</div>
              </div>

              <div class="rc-foot">
                <span class="total"></span>
                <button class="btn danger" data-del-entry="${esc(entry.id)}">
                  Remove entry
                </button>
              </div>
            </article>
          `,
        )
        .join("")
    : '<div class="empty">No raffle entries yet.</div>';

  renderWinnerHistory();
}

function renderWinnerHistory() {
  const winners = readList(WINNERS_KEY);

  $("winnerHistory").innerHTML = winners.length
    ? "<b>Past draws:</b><br>" +
      winners
        .slice()
        .reverse()
        .map(
          (winner) =>
            `🏆 ${esc(winner.name)} — ${esc(winner.prize || "Prize")} (${esc(fmtDate(winner.date))})`,
        )
        .join("<br>")
    : "";
}

$("raffleList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-del-entry]");

  if (!button) return;

  if (!confirm("Remove this raffle entry?")) return;

  writeList(
    RAFFLE_KEY,
    loadEntries().filter((item) => item.id !== button.dataset.delEntry),
  );

  toast("Entry removed.");
  renderStats();
  renderRaffle();
});

$("drawWinner").addEventListener("click", () => {
  const entries = loadEntries();

  if (!entries.length) {
    toast("No raffle entries to draw from.");
    return;
  }

  /* Fair random pick using the browser's secure random generator. */
  const random = new Uint32Array(1);
  crypto.getRandomValues(random);

  const winner = entries[random[0] % entries.length];

  const winners = readList(WINNERS_KEY);

  winners.push({
    entryId: winner.id,
    name: winner.name,
    prize: winner.prize || "",
    date: new Date().toISOString(),
  });

  writeList(WINNERS_KEY, winners);

  $("winnerBox").innerHTML = `
    <div class="winner">
      <span class="eyebrow">🎉 RAFFLE WINNER 🎉</span>
      <h2>${esc(winner.name)}</h2>
      <p>${esc(winner.location)} • ${esc(winner.zone)}</p>
      <p>📞 ${esc(winner.phone)}</p>
      <p>Facebook: ${esc(winner.facebook)}</p>
      <p>Prize: ${esc(winner.prize || "—")}</p>
    </div>
  `;

  renderWinnerHistory();
});

$("clearRaffle").addEventListener("click", () => {
  if (!loadEntries().length) {
    toast("There are no entries to clear.");
    return;
  }

  if (
    !confirm(
      "Clear ALL raffle entries? Do this only when starting a new raffle. This cannot be undone.",
    )
  ) {
    return;
  }

  writeList(RAFFLE_KEY, []);
  $("winnerBox").innerHTML = "";

  toast("All raffle entries cleared.");
  renderStats();
  renderRaffle();
});

$("raffleSearch").addEventListener("input", renderRaffle);

$("exportRaffle").addEventListener("click", () => {
  const entries = loadEntries();

  if (!entries.length) {
    toast("No entries to export.");
    return;
  }

  downloadCsv("janslucky-raffle-entries.csv", [
    [
      "Entry ID",
      "Date",
      "Name",
      "Barangay",
      "Zone / Purok",
      "Contact",
      "Facebook",
      "Account email",
      "Prize",
    ],
    ...entries.map((entry) => [
      entry.id,
      fmtDate(entry.created),
      entry.name,
      entry.location,
      entry.zone,
      entry.phone,
      entry.facebook,
      entry.email || "",
      entry.prize || "",
    ]),
  ]);
});

/* ---------- customers ---------- */

function renderCustomers() {
  const query = $("customerSearch").value.trim().toLowerCase();
  const orders = loadOrders();

  const users = readList(LOGIN_USERS_KEY).filter(
    (user) =>
      !query || (user.name + " " + user.email).toLowerCase().includes(query),
  );

  $("customersList").innerHTML = users.length
    ? users
        .map((user) => {
          const count = orders.filter(
            (order) => order.customerEmail === user.email,
          ).length;

          return `
            <article class="row-card">
              <div class="rc-head">
                <b>${esc(user.name)}</b>
                <small>Joined ${esc(fmtDate(user.created))}</small>
              </div>

              <div class="rc-grid">
                <div><span>Email:</span> ${esc(user.email)}</div>
                <div><span>Orders:</span> ${count}</div>
              </div>

              <div class="rc-foot">
                <span class="total"></span>
                <button class="btn danger" data-del-user="${esc(user.email)}">
                  Remove account
                </button>
              </div>
            </article>
          `;
        })
        .join("")
    : '<div class="empty">No customer accounts yet.</div>';
}

$("customersList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-del-user]");

  if (!button) return;

  if (
    !confirm(
      "Remove this customer account? They will need to sign up again. Their past orders stay in the Orders list.",
    )
  ) {
    return;
  }

  writeList(
    LOGIN_USERS_KEY,
    readList(LOGIN_USERS_KEY).filter(
      (user) => user.email !== button.dataset.delUser,
    ),
  );

  toast("Account removed.");
  renderStats();
  renderCustomers();
});

$("customerSearch").addEventListener("input", renderCustomers);

/* ---------- tabs + logout ---------- */

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    document
      .querySelectorAll(".tab")
      .forEach((item) => item.classList.remove("active"));

    button.classList.add("active");

    ["orders", "raffle", "customers"].forEach((name) => {
      $(name + "Panel").classList.toggle("hidden", name !== button.dataset.tab);
    });

    if (button.dataset.tab === "orders") renderOrders();
    if (button.dataset.tab === "raffle") renderRaffle();
    if (button.dataset.tab === "customers") renderCustomers();
  });
});

$("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(LOGIN_SESSION_KEY);
  window.location.href = "admin-login.html";
});

/* ---------- start ---------- */

renderStats();
renderOrders();
