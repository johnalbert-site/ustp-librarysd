/* =========================================
   JAN'S LUCKY - CUSTOMER / ADMIN SESSION
   Frontend demo only. Database authentication later.
   (Moved to the top so everything below can safely use it.)
========================================= */

const LOGIN_USERS_KEY = "jansLuckyLoginUsers";
const LOGIN_SESSION_KEY = "jansLuckyLoginSession";
const ORDERS_KEY = "jansLuckyOrdersDemo";
const RAFFLE_KEY = "jansLuckyRaffleDemo";

/* These credentials are for local demo testing only.
   Never use frontend hard-coded credentials for a public admin account. */
const DEMO_ADMIN_EMAIL = "admin@janslucky.com";
const DEMO_ADMIN_PASSWORD = "ChangeThisAdminPassword123";

function getLoginUsers() {
  try {
    return JSON.parse(localStorage.getItem(LOGIN_USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLoginUsers(users) {
  localStorage.setItem(LOGIN_USERS_KEY, JSON.stringify(users));
}

function getLoginSession() {
  try {
    return JSON.parse(localStorage.getItem(LOGIN_SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

function saveLoginSession(user) {
  const session = {
    name: user.name,
    email: user.email,
    role: user.role,
    loggedAt: new Date().toISOString(),
  };

  localStorage.setItem(LOGIN_SESSION_KEY, JSON.stringify(session));
  updateLoginButton();
  return session;
}

function clearLoginSession() {
  localStorage.removeItem(LOGIN_SESSION_KEY);
  updateLoginButton();
}

/* =========================================
   ROLE-BASED HEADER
   Guest    -> Login
   Customer -> My Orders, Logout (can order + join raffle)
   Admin    -> Dashboard, Shop Manager, Logout (cannot order/join raffle)
========================================= */

function setHidden(id, hidden) {
  const element = document.getElementById(id);

  if (element) element.classList.toggle("hidden", hidden);
}

function updateLoginButton() {
  const session = getLoginSession();
  const role = session ? session.role : null;

  setHidden("navLogin", !!role);
  setHidden("navUser", !role);
  setHidden("myOrdersBtn", role !== "customer");
  setHidden("adminDashLink", role !== "admin");
  setHidden("navLogout", !role);

  /* Shop Manager is for the admin only. */
  setHidden("manageOpen", role !== "admin");

  const user = document.getElementById("navUser");

  if (user && session) {
    user.textContent =
      (role === "admin" ? "🛡️ " : "👤 ") + (session.name || session.email);
  }
}

/* =========================================
   SHOP DATA
========================================= */

const STORE = "jansLuckyV2";

const initial = {
  meals: [
    {
      id: 1,
      name: "Crispy Fried Chicken",
      category: "Fried chicken",
      description: "A comforting Filipino favorite.",
      price: 45,
      image: "images/image2.png",
    },
    {
      id: 2,
      name: "Chicken Adobo",
      category: "Chicken",
      description: "Savory, flavorful, and home-cooked.",
      price: 60,
      image: "images/image3.png",
    },
    {
      id: 3,
      name: "Adobong Baboy",
      category: "Pork",
      description: "A hearty meal for your day.",
      price: 60,
      image: "images/image4.png",
    },
    {
      id: 4,
      name: "Sotanghon",
      category: "Other",
      description: "1 serving of Sotanghon with chicken, vegetables.",
      price: 50,
      image: "images/image5.png",
    },
    {
      id: 5,
      name: "Chopsuey",
      category: "Other",
      description:
        "Fresh mixed vegetables stir-fried with meat in savory sauce.",
      price: 50,
      image: "images/image6.png",
    },
    {
      id: 6,
      name: "Chicken Afritada",
      category: "Chicken",
      description:
        "Tender chicken with potatoes, carrots, and rich tomato sauce.",
      price: 50,
      image: "images/image7.png",
    },
    {
      id: 7,
      name: "Pork Afritada",
      category: "Pork",
      description:
        "Tender pork with potatoes, carrots, and bell peppers in rich tomato sauce.",
      price: 50,
      image: "images/image8.png",
    },
  ],

  raffle: {
    title: "Food Package Surprise",
    description: "A delicious food package selected by Jan's Lucky!",
    fee: "Free raffle entry — no purchase required",
    date: "To be announced",
    rules:
      "Free raffle. No purchase or payment required. Please check the official post for eligibility, draw date, and winner selection.",
    image: "",
  },

  hero: "",
  accent: "#e83b2f",
  announcement: "🍀 Good food, lucky moments — welcome to Jan's Lucky!",
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

// FIX: merge the saved raffle with the default raffle so missing fields don't break
function readShop() {
  const base = clone(initial);

  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "{}");

    return {
      ...base,
      ...saved,
      raffle: { ...base.raffle, ...(saved.raffle || {}) },
    };
  } catch {
    return base;
  }
}

let shop = readShop();

shop.raffle.fee = "Free raffle entry — no purchase required";

let cart = [];
let activeCategory = "All";
let showAllMeals = false;

function saveShop() {
  localStorage.setItem(STORE, JSON.stringify(shop));
}

function readList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function newId(prefix) {
  return (
    prefix +
    "-" +
    Date.now().toString(36).toUpperCase() +
    Math.random().toString(36).slice(2, 5).toUpperCase()
  );
}

function esc(value = "") {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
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

function showToast(message) {
  const toast = document.getElementById("toast");

  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

// FIX: renamed from open/close so they don't overwrite window.open/window.close
function openModal(id) {
  const modal = document.getElementById(id);

  if (!modal) return;

  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal(id) {
  const modal = document.getElementById(id);

  if (!modal) return;

  modal.classList.remove("open");
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => {
    closeModal(button.dataset.close);
  });
});

document.querySelectorAll(".overlay").forEach((overlay) => {
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      closeModal(overlay.id);
    }
  });
});

function imgStyle(source) {
  return source ? `background-image:url("${source}")` : "";
}

function photo(src, txt = "ADD MEAL IMAGE", cls = "meal-photo") {
  return `
    <div class="image-slot ${cls}">
      ${
        src
          ? `<img src="${esc(src)}" alt="Meal photo" onerror="this.style.display='none';this.parentElement.innerHTML='<span>IMAGE NOT FOUND</span>'">`
          : `<span>${txt}</span>`
      }
    </div>
  `;
}

// FOOD MENU
function renderMeals() {
  const searchInput = document.getElementById("mealSearch");

  if (!searchInput) return;

  const query = searchInput.value.trim().toLowerCase();

  let meals = shop.meals.filter((meal) => {
    const categoryMatches =
      activeCategory === "All" || meal.category === activeCategory;

    const searchMatches =
      !query ||
      (meal.name + " " + meal.description + " " + meal.category)
        .toLowerCase()
        .includes(query);

    return categoryMatches && searchMatches;
  });

  if (!showAllMeals) {
    meals = meals.slice(0, 8);
  }

  const mealGrid = document.getElementById("mealGrid");

  if (!mealGrid) return;

  mealGrid.innerHTML = meals.length
    ? meals
        .map(
          (meal) => `
            <article class="meal-card">
              ${photo(meal.image, "ADD MEAL IMAGE")}

              <div class="meal-info">
                <span class="category">
                  ${esc(meal.category)}
                </span>

                <h3>${esc(meal.name)}</h3>

                <p>
                  ${esc(
                    meal.description || "Home-cooked meal, made with care.",
                  )}
                </p>

                <div class="meal-bottom">
                  <span class="price">
                    ${cash(meal.price)}
                  </span>

                  <button
                    class="add"
                    data-add="${meal.id}"
                  >
                    ＋ Add
                  </button>
                </div>
              </div>
            </article>
          `,
        )
        .join("")
    : "<p>No meals found. Try another search or category.</p>";

  const showAllButton = document.getElementById("showAll");

  if (showAllButton) {
    showAllButton.textContent = showAllMeals
      ? "Show less ↑"
      : "View All Meals →";
  }
}

// SHOP BRAND AND RAFFLE
function renderBrand() {
  document.documentElement.style.setProperty(
    "--accent",
    shop.accent || initial.accent,
  );

  const topline = document.querySelector(".topline");

  if (topline) {
    topline.textContent = shop.announcement || initial.announcement;
  }

  const hero = document.querySelector('[data-slot="hero"]');

  if (hero) {
    if (shop.hero) {
      hero.style.backgroundImage = `url("${shop.hero}")`;
      hero.innerHTML = "";
    } else {
      hero.style.backgroundImage = "";
      hero.innerHTML = `
      <img src="images/image1.png" alt="Jan's Lucky Logo">
    `;
    }
  }

  const prizeImage = document.querySelector('[data-slot="prize"]');

  if (prizeImage) {
    prizeImage.style.backgroundImage = shop.raffle.image
      ? `url("${shop.raffle.image}")`
      : "";

    prizeImage.innerHTML = shop.raffle.image
      ? ""
      : "<span>ADD PRIZE<br>PHOTO HERE</span>";
  }

  const prizeTitle = document.getElementById("prizeTitle");
  const prizeDesc = document.getElementById("prizeDesc");
  const prizeFee = document.getElementById("prizeFee");
  const prizeDate = document.getElementById("prizeDate");
  const year = document.getElementById("year");

  if (prizeTitle) prizeTitle.textContent = shop.raffle.title;
  if (prizeDesc) prizeDesc.textContent = shop.raffle.description;
  if (prizeFee) prizeFee.textContent = shop.raffle.fee;
  if (prizeDate) prizeDate.textContent = shop.raffle.date;
  if (year) year.textContent = new Date().getFullYear();
}

function renderAll() {
  renderMeals();
  renderBrand();
  renderCount();
}

// CATEGORY FILTERS
document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    activeCategory = button.dataset.cat;

    renderMeals();
  });
});

document.getElementById("mealSearch").addEventListener("input", renderMeals);

document.getElementById("showAll").addEventListener("click", () => {
  showAllMeals = !showAllMeals;
  renderMeals();
});

// ADD TO CART (guests and customers only - admin accounts cannot order)
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");

  if (!button) return;

  const addSession = getLoginSession();

  if (addSession && addSession.role === "admin") {
    showToast("Admin accounts can't place orders. Use a customer account.");
    return;
  }

  const meal = shop.meals.find((item) => item.id == button.dataset.add);

  if (!meal) return;

  const existing = cart.find((item) => item.id === meal.id);

  if (existing) {
    existing.qty++;
  } else {
    cart.push({
      ...meal,
      qty: 1,
    });
  }

  renderCount();
  showToast(meal.name + " added to cart!");
});

function renderCount() {
  const count = document.getElementById("cartCount");

  if (!count) return;

  count.textContent = cart.reduce((total, item) => total + item.qty, 0);
}

// CART
function renderCart() {
  const cartItems = document.getElementById("cartItems");

  if (!cartItems) return;

  cartItems.innerHTML = cart.length
    ? cart
        .map(
          (item) => `
            <div class="cart-item">
              ${photo(item.image, "🍲", "cart-thumb")}

              <div>
                <b>${esc(item.name)}</b>
                <small>${cash(item.price)} each</small>
              </div>

              <div class="qty">
                <button
                  data-qty="${item.id}"
                  data-d="-1"
                >
                  −
                </button>

                <span>${item.qty}</span>

                <button
                  data-qty="${item.id}"
                  data-d="1"
                >
                  +
                </button>
              </div>
            </div>
          `,
        )
        .join("")
    : '<p class="intro">Your cart is empty. Browse the meals and add your favorites.</p>';

  const cartTotal = document.getElementById("cartTotal");

  if (cartTotal) {
    cartTotal.textContent = cash(
      cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    );
  }
}

document.getElementById("openCart").addEventListener("click", () => {
  renderCart();

  /* Prefill the customer's name from their account. */
  const cartSession = getLoginSession();
  const nameField = document.querySelector('#orderForm [name="name"]');

  if (
    cartSession &&
    cartSession.role === "customer" &&
    nameField &&
    !nameField.value
  ) {
    nameField.value = cartSession.name;
  }

  openModal("cartModal");
});

// CHANGE CART QUANTITY
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-qty]");

  if (!button) return;

  const item = cart.find((cartItem) => cartItem.id == button.dataset.qty);

  if (item) {
    item.qty += Number(button.dataset.d);

    if (item.qty <= 0) {
      cart = cart.filter((cartItem) => cartItem !== item);
    }

    renderCart();
    renderCount();
  }
});

// DELIVERY OR PICKUP
document.getElementById("fulfillment").addEventListener("change", (event) => {
  const isDelivery = event.target.value === "Delivery";

  document
    .getElementById("deliveryFields")
    .classList.toggle("hidden", !isDelivery);

  document.getElementById("town").required = isDelivery;
  document.getElementById("address").required = isDelivery;
});

// ORDER FORM - customers only
document.getElementById("orderForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const checkoutSession = getLoginSession();

  if (checkoutSession && checkoutSession.role === "admin") {
    showToast("Admin accounts can't place orders. Use a customer account.");
    return;
  }

  if (!checkoutSession || checkoutSession.role !== "customer") {
    showToast("Please login as a customer before checkout.");
    window.location.href = "customer-login.html";
    return;
  }

  if (!cart.length) {
    showToast("Please add meals to your cart first.");
    return;
  }

  const form = new FormData(event.target);
  const isDelivery = form.get("fulfillment") === "Delivery";
  const town = form.get("town");

  if (isDelivery && town !== "Jasaan") {
    showToast(
      "Free delivery is only available in Jasaan, including Luz Banzon. Please choose pickup if you are outside Jasaan.",
    );
    return;
  }

  const order = {
    id: newId("ORD"),
    status: "Pending",
    customerEmail: checkoutSession.email,
    customerAccount: checkoutSession.name,

    name: form.get("name"),
    phone: form.get("phone"),
    fulfillment: form.get("fulfillment"),
    town: isDelivery ? town : "Pickup",
    address: isDelivery ? form.get("address") : "",
    notes: form.get("notes"),

    items: cart.map((item) => ({
      name: item.name,
      qty: item.qty,
      price: item.price,
    })),

    total: cart.reduce((sum, item) => sum + item.price * item.qty, 0),

    date: new Date().toISOString(),
  };

  const orders = readList(ORDERS_KEY);

  orders.push(order);

  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));

  cart = [];

  renderCount();
  renderCart();

  event.target.reset();

  document.getElementById("deliveryFields").classList.remove("hidden");
  document.getElementById("town").required = true;
  document.getElementById("address").required = true;

  closeModal("cartModal");

  showToast(
    "Order request saved in this browser. Please wait for shop confirmation.",
  );
});

// MY ORDERS - customers only
const ORDER_STATUS_CLASS = {
  Pending: "s-pending",
  Confirmed: "s-confirmed",
  Preparing: "s-preparing",
  "Out for delivery": "s-delivery",
  "Ready for pickup": "s-delivery",
  Completed: "s-completed",
  Cancelled: "s-cancelled",
};

function renderMyOrders() {
  const list = document.getElementById("myOrdersList");
  const session = getLoginSession();

  if (!list || !session) return;

  const mine = readList(ORDERS_KEY)
    .filter((order) => order.customerEmail === session.email)
    .reverse();

  list.innerHTML = mine.length
    ? mine
        .map(
          (order) => `
            <article class="my-order">
              <div class="my-order-head">
                <b>${esc(order.id || "Order")}</b>
                <span class="badge ${ORDER_STATUS_CLASS[order.status] || "s-pending"}">
                  ${esc(order.status || "Pending")}
                </span>
              </div>

              <small>${new Date(order.date).toLocaleString("en-PH")}</small>

              <ul>
                ${(order.items || [])
                  .map(
                    (item) =>
                      `<li>${esc(item.qty)} × ${esc(item.name)} — ${cash(item.price * item.qty)}</li>`,
                  )
                  .join("")}
              </ul>

              <p>
                ${esc(order.fulfillment)}
                ${order.fulfillment === "Delivery" ? "• " + esc(order.address) : ""}
              </p>

              <div class="my-order-foot">
                <b>${cash(order.total)}</b>
                ${
                  order.status === "Pending"
                    ? `<button class="cancel-order" data-cancel-order="${esc(order.id)}">Cancel order</button>`
                    : ""
                }
              </div>
            </article>
          `,
        )
        .join("")
    : '<p class="intro">You have no orders yet. Browse the meals and place your first order!</p>';
}

document.getElementById("myOrdersBtn").addEventListener("click", () => {
  const session = getLoginSession();

  if (!session || session.role !== "customer") {
    window.location.href = "customer-login.html";
    return;
  }

  renderMyOrders();
  openModal("ordersModal");
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cancel-order]");

  if (!button) return;

  const session = getLoginSession();

  if (!session || session.role !== "customer") return;

  if (!confirm("Cancel this order request?")) return;

  const orders = readList(ORDERS_KEY);
  const order = orders.find(
    (item) =>
      item.id === button.dataset.cancelOrder &&
      item.customerEmail === session.email,
  );

  /* Customers can only cancel while the order is still Pending. */
  if (order && order.status === "Pending") {
    order.status = "Cancelled";
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    showToast("Order cancelled.");
  } else {
    showToast("This order can no longer be cancelled.");
  }

  renderMyOrders();
});

// RAFFLE REGISTRATION - customers only, one entry per account
document.getElementById("raffleForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const raffleSession = getLoginSession();

  if (!raffleSession || raffleSession.role !== "customer") {
    showToast("Please login as a customer to join the raffle.");
    return;
  }

  const entries = readList(RAFFLE_KEY);

  if (entries.some((item) => item.email === raffleSession.email)) {
    showToast("You already registered for this raffle.");
    closeModal("raffleModal");
    return;
  }

  const entry = Object.fromEntries(new FormData(event.target).entries());

  entry.id = newId("RFL");
  entry.email = raffleSession.email;
  entry.account = raffleSession.name;
  entry.prize = shop.raffle.title;
  entry.created = new Date().toISOString();

  entries.push(entry);

  localStorage.setItem(RAFFLE_KEY, JSON.stringify(entries));

  event.target.reset();

  closeModal("raffleModal");

  showToast("Raffle registration saved in this browser. Shop must verify it.");
});

// SHOP MANAGER - admin only
document.getElementById("manageOpen").addEventListener("click", () => {
  const session = getLoginSession();

  if (!session || session.role !== "admin") {
    showToast("Admin login required to open Shop Manager.");
    window.location.href = "admin-login.html";
    return;
  }

  renderManager();
  openModal("managerModal");
});

function renderManager() {
  const mealEditor = document.getElementById("mealEditor");

  mealEditor.innerHTML = shop.meals
    .map(
      (meal, index) => `
        <div class="editor-item" data-i="${index}">
          <label>
            Meal name
            <input
              data-f="name"
              value="${esc(meal.name)}"
            >
          </label>

          <label>
            Price (₱)
            <input
              data-f="price"
              type="number"
              min="0"
              value="${meal.price}"
            >
          </label>

          <label>
            Category
            <select data-f="category">
              ${["Fried chicken", "Pork", "Chicken", "Beef", "Fish", "Other"]
                .map(
                  (category) => `
                    <option ${meal.category === category ? "selected" : ""}>
                      ${category}
                    </option>
                  `,
                )
                .join("")}
            </select>
          </label>

          <label>
            Description
            <input
              data-f="description"
              value="${esc(meal.description)}"
            >
          </label>

          <label>
            Meal photo
            <input
              type="file"
              data-mealfile="${index}"
              accept="image/*"
            >
          </label>

          <button
            class="remove"
            data-remove="${index}"
          >
            Remove meal
          </button>
        </div>
      `,
    )
    .join("");

  document.getElementById("editPrizeTitle").value = shop.raffle.title;
  document.getElementById("editPrizeDesc").value = shop.raffle.description;
  document.getElementById("editPrizeDate").value = shop.raffle.date;
  document.getElementById("editPrizeRules").value = shop.raffle.rules;
  document.getElementById("editAccent").value = shop.accent;
  document.getElementById("editAnnouncement").value = shop.announcement;
}

// MANAGER TABS
document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.add("hidden");
    });

    document
      .getElementById(button.dataset.tab + "Panel")
      .classList.remove("hidden");
  });
});

// ADD NEW MEAL
document.getElementById("addMeal").addEventListener("click", () => {
  shop.meals.push({
    id: Date.now(),
    name: "New Meal",
    category: "Other",
    description: "",
    price: 0,
    image: "",
  });

  renderManager();
});

// REMOVE MEAL
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");

  if (!button) return;

  shop.meals.splice(Number(button.dataset.remove), 1);

  renderManager();
});

// IMAGE UPLOAD
function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;

    reader.readAsDataURL(file);
  });
}

// SAVE MANAGER CHANGES
document.getElementById("saveManager").addEventListener("click", async () => {
  document.querySelectorAll(".editor-item").forEach((row) => {
    const meal = shop.meals[Number(row.dataset.i)];

    row.querySelectorAll("[data-f]").forEach((input) => {
      meal[input.dataset.f] =
        input.dataset.f === "price" ? Number(input.value) : input.value;
    });
  });

  for (const input of document.querySelectorAll("[data-mealfile]")) {
    if (input.files[0]) {
      shop.meals[Number(input.dataset.mealfile)].image = await readImage(
        input.files[0],
      );
    }
  }

  shop.raffle.title = document.getElementById("editPrizeTitle").value;

  shop.raffle.description = document.getElementById("editPrizeDesc").value;

  shop.raffle.fee = "Free raffle entry — no purchase required";

  shop.raffle.date = document.getElementById("editPrizeDate").value;

  shop.raffle.rules = document.getElementById("editPrizeRules").value;

  shop.accent = document.getElementById("editAccent").value;

  shop.announcement = document.getElementById("editAnnouncement").value;

  for (const [id, key] of [
    ["editPrizeImage", "image"],
    ["editHero", "hero"],
  ]) {
    const file = document.getElementById(id).files[0];

    if (file) {
      const image = await readImage(file);

      if (key === "image") {
        shop.raffle.image = image;
      } else {
        shop.hero = image;
      }
    }
  }

  saveShop();
  renderAll();
  renderManager();

  showToast("Changes saved in this browser!");
});

// RESET SHOP
document.getElementById("resetShop").addEventListener("click", () => {
  if (confirm("Reset the sample menu and raffle content?")) {
    shop = clone(initial);

    saveShop();
    renderAll();
    renderManager();

    showToast("Sample content restored");
  }
});

// BEGINNER TOUR
const tour = [
  {
    emoji: "👋",
    title: "Welcome to Jan's Lucky!",
    text: "A friendly place to order home-cooked meals and discover our food raffle. Let's show you around.",
  },
  {
    emoji: "🍛",
    title: "1. Choose your meal",
    text: "Browse the meal menu, search by name, or choose a food category. Tap Add to put a meal in your cart.",
  },
  {
    emoji: "🛒",
    title: "2. Check your cart",
    text: "Open your cart to adjust quantities and review your order subtotal before sending your request.",
  },
  {
    emoji: "🛵",
    title: "3. Delivery or pickup",
    text: "Free delivery is available in Jasaan, including Luz Banzon. If you are outside Jasaan, choose pickup. Enter your contact and address details.",
  },
  {
    emoji: "🎟️",
    title: "4. Join the raffle",
    text: "Visit the raffle section to see the current prize and registration information. Follow the official raffle rules and entry instructions.",
  },
];

let tourIndex = 0;

function tourShow(index) {
  tourIndex = index;

  const item = tour[index];

  document.getElementById("guideEmoji").textContent = item.emoji;
  document.getElementById("guideTitle").textContent = item.title;
  document.getElementById("guideText").textContent = item.text;

  document.getElementById("guideProgress").style.width =
    ((index + 1) / tour.length) * 100 + "%";

  document.getElementById("guideNext").textContent =
    index === tour.length - 1 ? "Finish ✓" : "Next →";

  document.getElementById("guideSkip").textContent =
    index === tour.length - 1 ? "Close" : "Skip guide";
}

function startTour() {
  tourShow(0);
  openModal("guideModal");
}

document.getElementById("guideAgain").addEventListener("click", startTour);
document.getElementById("startGuide").addEventListener("click", startTour);

document.getElementById("guideBack").addEventListener("click", () => {
  if (tourIndex > 0) {
    tourShow(tourIndex - 1);
  }
});

document.getElementById("guideSkip").addEventListener("click", () => {
  localStorage.setItem("jansLuckyTourDone", "1");
  closeModal("guideModal");
});

document.getElementById("guideNext").addEventListener("click", () => {
  if (tourIndex === tour.length - 1) {
    localStorage.setItem("jansLuckyTourDone", "1");
    closeModal("guideModal");
  } else {
    tourShow(tourIndex + 1);
  }
});

// INITIAL RENDER
renderAll();

/* Opened from the admin dashboard via index.html?manager=1 */
const openManagerFromDashboard =
  new URLSearchParams(window.location.search).get("manager") === "1";

if (!localStorage.getItem("jansLuckyTourDone") && !openManagerFromDashboard) {
  setTimeout(startTour, 600);
}

// LOCATION FINDER
const locateButton = document.getElementById("locateBtn");
const locationResult = document.getElementById("locationResult");
const mapLink = document.getElementById("mapLink");

if (locateButton && locationResult && mapLink) {
  locateButton.addEventListener("click", () => {
    if (!navigator.geolocation) {
      locationResult.textContent =
        "Your browser does not support location access.";
      return;
    }

    locationResult.textContent = "Getting your location...";
    mapLink.style.display = "none";

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const accuracy = Math.round(position.coords.accuracy);

        locationResult.textContent =
          `Latitude: ${latitude.toFixed(6)}, ` +
          `Longitude: ${longitude.toFixed(6)} ` +
          `(accuracy about ${accuracy} meters)`;

        mapLink.href = `https://www.google.com/maps?q=${latitude},${longitude}`;

        mapLink.style.display = "inline";
      },

      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          locationResult.textContent =
            "Location permission was denied. Please allow it in browser settings.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          locationResult.textContent =
            "Your location is currently unavailable.";
        } else {
          locationResult.textContent =
            "Location request timed out. Please try again.";
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  });
}

/* =========================================
   RAFFLE ACCESS + LOGOUT
========================================= */

/* Customer-only access to the raffle. */
const joinRaffleButton = document.getElementById("joinRaffle");

if (joinRaffleButton) {
  joinRaffleButton.addEventListener("click", () => {
    const session = getLoginSession();

    if (session && session.role === "admin") {
      showToast("Admin accounts can't join the raffle.");
      return;
    }

    if (!session || session.role !== "customer") {
      showToast("Please login as a customer to join the raffle.");
      window.location.href = "customer-login.html";
      return;
    }

    if (readList(RAFFLE_KEY).some((item) => item.email === session.email)) {
      showToast("You already registered for this raffle.");
      return;
    }

    const nameField = document.querySelector('#raffleForm [name="name"]');

    if (nameField && !nameField.value) nameField.value = session.name;

    openModal("raffleModal");
  });
}

const logoutButton = document.getElementById("navLogout");

if (logoutButton) {
  logoutButton.addEventListener("click", () => {
    clearLoginSession();
    cart = [];
    renderCount();
    renderCart();
    closeModal("managerModal");
    showToast("You have been logged out.");
  });
}

/* Refresh the header for the current role on page load. */
updateLoginButton();

/* Admin opened the Shop Manager from the dashboard. */
if (openManagerFromDashboard) {
  const managerSession = getLoginSession();

  if (managerSession && managerSession.role === "admin") {
    renderManager();
    openModal("managerModal");
  } else {
    window.location.href = "admin-login.html";
  }
}
