/* =========================================
   JAN'S LUCKY - LOGIN LOGIC (customer + admin pages)
   Uses the SAME keys and session format as app.js.
   Frontend demo only - real authentication needs a database/server later.
========================================= */

const LOGIN_USERS_KEY = "jansLuckyLoginUsers";
const LOGIN_SESSION_KEY = "jansLuckyLoginSession";

/* Must match the values in app.js. Change BOTH files together. */
const DEMO_ADMIN_EMAIL = "admin@janslucky.com";
const DEMO_ADMIN_PASSWORD = "ChangeThisAdminPassword123";

const PAGE_ROLE = document.body.dataset.role; // "customer" or "admin"

const $ = (id) => document.getElementById(id);

/* ---------- storage helpers ---------- */

function getUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(LOGIN_USERS_KEY) || "[]");
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(LOGIN_USERS_KEY, JSON.stringify(users));
}

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(LOGIN_SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

function saveSession(user) {
  localStorage.setItem(
    LOGIN_SESSION_KEY,
    JSON.stringify({
      name: user.name,
      email: user.email,
      role: user.role,
      loggedAt: new Date().toISOString(),
    }),
  );
}

function clearSession() {
  localStorage.removeItem(LOGIN_SESSION_KEY);
}

/* ---------- utilities ---------- */

function normalizeEmail(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/* Customer passwords are stored as a SHA-256 hash, not plain text. */
async function hashPassword(email, password) {
  if (!window.crypto || !crypto.subtle) {
    throw new Error("secure-context");
  }

  const data = new TextEncoder().encode(`jansLucky:${email}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function setFeedback(message, type = "error") {
  const box = $("feedback");
  box.textContent = message;
  box.classList.toggle("success", type === "success");
}

function showPanel(name) {
  ["loginPanel", "signupPanel", "accountPanel"].forEach((id) => {
    const panel = $(id);
    if (panel) panel.classList.toggle("hidden", id !== name);
  });
  setFeedback("");
}

function initials(name) {
  const parts = String(name || "JL")
    .trim()
    .split(/\s+/);
  return ((parts[0]?.[0] || "J") + (parts[1]?.[0] || "")).toUpperCase();
}

function goToShop() {
  /* Admin goes to the dashboard; customers go back to the shop. */
  window.location.href =
    PAGE_ROLE === "admin" ? "admin-dashboard.html" : "index.html";
}

function showAccount(session) {
  $("accountName").textContent = session.name;
  $("accountEmail").textContent = session.email;
  $("accountAvatar").textContent = initials(session.name);
  showPanel("accountPanel");
}

function handleError(error) {
  if (error && error.message === "secure-context") {
    setFeedback(
      "Your browser blocked secure password handling. Open the site through localhost or https.",
    );
  } else {
    setFeedback("Something went wrong. Please try again.");
  }
}

/* ---------- show / hide password ---------- */

document.querySelectorAll(".pw-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    const show = input.type === "password";

    input.type = show ? "text" : "password";
    button.textContent = show ? "HIDE" : "SHOW";
  });
});

/* ---------- login ---------- */

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = new FormData(event.target);
  const email = normalizeEmail(form.get("email"));
  const password = String(form.get("password") || "");

  if (!isValidEmail(email) || !password) {
    setFeedback("Please enter a valid email and your password.");
    return;
  }

  try {
    if (PAGE_ROLE === "admin") {
      if (email === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASSWORD) {
        saveSession({ name: "Administrator", email, role: "admin" });
        setFeedback("Login successful. Redirecting...", "success");
        setTimeout(goToShop, 700);
      } else {
        setFeedback("Incorrect admin email or password.");
      }
      return;
    }

    /* customer */
    const user = getUsers().find((item) => item.email === email);
    const hash = await hashPassword(email, password);

    if (!user || user.passwordHash !== hash) {
      setFeedback("Incorrect email or password.");
      return;
    }

    saveSession({ name: user.name, email: user.email, role: "customer" });
    setFeedback("Login successful. Redirecting...", "success");
    setTimeout(goToShop, 700);
  } catch (error) {
    handleError(error);
  }
});

/* ---------- customer sign up (customer page only) ---------- */

if (PAGE_ROLE === "customer") {
  $("showSignup").addEventListener("click", () => showPanel("signupPanel"));
  $("showLogin").addEventListener("click", () => showPanel("loginPanel"));

  $("signupForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const form = new FormData(event.target);
    const name = String(form.get("name") || "").trim();
    const email = normalizeEmail(form.get("email"));
    const password = String(form.get("password") || "");
    const confirm = String(form.get("confirm") || "");

    if (name.length < 2) {
      setFeedback("Please enter your full name.");
      return;
    }

    if (!isValidEmail(email)) {
      setFeedback("Please enter a valid email address.");
      return;
    }

    if (email === DEMO_ADMIN_EMAIL) {
      setFeedback("This email cannot be used for a customer account.");
      return;
    }

    if (password.length < 6) {
      setFeedback("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirm) {
      setFeedback("Passwords do not match.");
      return;
    }

    const users = getUsers();

    if (users.some((item) => item.email === email)) {
      setFeedback("An account with this email already exists. Please login.");
      return;
    }

    try {
      const passwordHash = await hashPassword(email, password);

      users.push({
        name,
        email,
        passwordHash,
        role: "customer",
        created: new Date().toISOString(),
      });
      saveUsers(users);

      saveSession({ name, email, role: "customer" });
      setFeedback("Account created! Redirecting...", "success");
      setTimeout(goToShop, 800);
    } catch (error) {
      handleError(error);
    }
  });
}

/* ---------- account panel buttons ---------- */

$("accountContinue").addEventListener("click", goToShop);

$("accountLogout").addEventListener("click", () => {
  clearSession();
  showPanel("loginPanel");
  setFeedback("You have been logged out.", "success");
});

/* ---------- on page load ---------- */

$("year").textContent = new Date().getFullYear();

const existing = getSession();

if (existing && existing.role === PAGE_ROLE) {
  showAccount(existing);
}
