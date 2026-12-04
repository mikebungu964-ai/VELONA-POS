
const products = [
    {id:1, name:"Premium Coffee Beans", category:"Beverages", price:14.50, stock:24, emoji:"☕"},
    {id:2, name:"Ceramic Travel Mug", category:"Accessories", price:18, stock:15, emoji:"🥤"},
    {id:3, name:"Classic Notebook", category:"Stationery", price:6.75, stock:42, emoji:"📓"},
    {id:4, name:"Wireless Headphones", category:"Electronics", price:49.99, stock:8, emoji:"🎧"},
    {id:5, name:"Desk Plant", category:"Lifestyle", price:12, stock:19, emoji:"🪴"},
    {id:6, name:"Canvas Tote Bag", category:"Accessories", price:9.50, stock:31, emoji:"👜"},
    {id:7, name:"Dark Chocolate", category:"Grocery", price:4.25, stock:55, emoji:"🍫"},
    {id:8, name:"Sparkling Water", category:"Beverages", price:2.50, stock:60, emoji:"🫧"},
    {id:9, name:"Bluetooth Speaker", category:"Electronics", price:32, stock:11, emoji:"🔊"},
    {id:10, name:"Weekly Planner", category:"Stationery", price:8.25, stock:28, emoji:"🗓️"},
    {id:11, name:"Scented Candle", category:"Lifestyle", price:16, stock:13, emoji:"🕯️"},
    {id:12, name:"Green Tea", category:"Grocery", price:5.80, stock:37, emoji:"🍵"}
];

let cart = {};

let orders = JSON.parse(localStorage.getItem("velora_orders") || "[]");

let selectedCategory = "All";

const $ = id => document.getElementById(id);

const money = value => "$" + value.toFixed(2);


/* INITIALISATION */

function init() {
    const now = new Date();

    $("currentDate").textContent =
        now.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric"
        });

    $("searchInput").addEventListener("input", renderProducts);

    $("clearCart").addEventListener("click", clearCart);

    $("checkoutBtn").addEventListener("click", openPayment);

    $("cancelPayment").addEventListener("click", closePayment);

    $("confirmPayment").addEventListener("click", confirmPayment);

    document.querySelectorAll(".nav-link").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });

    renderCategories();
    renderProducts();
    renderCart();
    updateStats();
}


/* CATEGORIES */

function renderCategories() {
    const categories = [
        "All",
        ...new Set(products.map(product => product.category))
    ];

    $("categories").innerHTML = categories.map(category => `
        <button class="category-btn ${
            selectedCategory === category ? "active" : ""
        }" data-category="${category}">
            ${category}
        </button>
    `).join("");

    document.querySelectorAll(".category-btn").forEach(button => {
        button.addEventListener("click", () => {
            selectedCategory = button.dataset.category;

            renderCategories();
            renderProducts();
        });
    });
}


/* PRODUCT DISPLAY */

function renderProducts() {
    const search = $("searchInput").value.toLowerCase();

    const filteredProducts = products.filter(product => {
        const matchesCategory =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        const matchesSearch =
            product.name.toLowerCase().includes(search);

        return matchesCategory && matchesSearch;
    });

    $("productsGrid").innerHTML = filteredProducts.length
        ? filteredProducts.map(product => `
            <div class="product-card">

                <div class="product-image">
                    ${product.emoji}
                </div>

                <h3>${product.name}</h3>

                <div class="product-info">
                    <span class="product-price">
                        ${money(product.price)}
                    </span>

                    <span class="stock">
                        ${product.stock} in stock
                    </span>
                </div>

                <button
                    class="add-btn"
                    data-id="${product.id}"
                    ${product.stock === 0 ? "disabled" : ""}
                >
                    ${product.stock === 0 ? "Out of Stock" : "+ Add to Order"}
                </button>

            </div>
        `).join("")
        : "<p>No products found.</p>";

    document.querySelectorAll(".add-btn").forEach(button => {
        button.addEventListener("click", () => {
            addToCart(Number(button.dataset.id));
        });
    });
}


/* SHOPPING CART */

function addToCart(id) {
    const product = products.find(item => item.id === id);

    const quantity = cart[id]?.quantity || 0;

    if (quantity >= product.stock) {
        showToast("Stock limit reached");
        return;
    }

    if (!cart[id]) {
        cart[id] = {
            product: product,
            quantity: 0
        };
    }

    cart[id].quantity++;

    renderCart();
}

function changeQuantity(id, amount) {
    if (!cart[id]) return;

    const newQuantity = cart[id].quantity + amount;

    if (newQuantity <= 0) {
        delete cart[id];
    } else if (newQuantity <= cart[id].product.stock) {
        cart[id].quantity = newQuantity;
    } else {
        showToast("Not enough stock available");
    }

    renderCart();
}

function clearCart() {
    cart = {};
    renderCart();
}

function calculateTotals() {
    const subtotal = Object.values(cart).reduce((total, item) => {
        return total + item.product.price * item.quantity;
    }, 0);

    const tax = 0;

    return {
        subtotal,
        tax,
        total: subtotal + tax
    };
}


/* CART DISPLAY */

function renderCart() {
    const items = Object.entries(cart);

    const count = items.reduce((total, [, item]) => {
        return total + item.quantity;
    }, 0);

    $("cartCount").textContent =
        count + (count === 1 ? " item" : " items");

    if (items.length === 0) {
        $("cartItems").innerHTML = `
            <div class="empty-cart">
                <span>🛍️</span>
                <p>Your basket is empty</p>
                <small>Add products to get started</small>
            </div>
        `;
    } else {
        $("cartItems").innerHTML = items.map(([id, item]) => `
            <div class="cart-item">

                <div class="cart-emoji">
                    ${item.product.emoji}
                </div>

                <div>
                    <h4>${item.product.name}</h4>

                    <small>
                        ${money(item.product.price)} each
                    </small>

                    <div class="quantity">

                        <button data-id="${id}" data-change="-1">
                            −
                        </button>

                        <span>${item.quantity}</span>

                        <button data-id="${id}" data-change="1">
                            +
                        </button>

                    </div>
                </div>

                <button class="remove-btn" data-remove="${id}">
                    ×
                </button>

            </div>
        `).join("");

        document.querySelectorAll("[data-change]").forEach(button => {
            button.addEventListener("click", () => {
                changeQuantity(
                    Number(button.dataset.id),
                    Number(button.dataset.change)
                );
            });
        });

        document.querySelectorAll("[data-remove]").forEach(button => {
            button.addEventListener("click", () => {
                delete cart[button.dataset.remove];
                renderCart();
            });
        });
    }

    const totals = calculateTotals();

    $("subtotal").textContent = money(totals.subtotal);
    $("tax").textContent = money(totals.tax);
    $("total").textContent = money(totals.total);

    $("checkoutBtn").disabled = count === 0;
}


/* PAYMENT */

function openPayment() {
    if (Object.keys(cart).length === 0) return;

    const totals = calculateTotals();

    $("modalTotal").textContent = money(totals.total);

    $("amountTendered").value = totals.total.toFixed(2);

    $("receipt").classList.remove("show");

    $("confirmPayment").textContent = "Confirm Payment";

    $("paymentModal").classList.add("open");
}

function closePayment() {
    $("paymentModal").classList.remove("open");
}

function confirmPayment() {
    const totals = calculateTotals();

    const amountPaid = Number($("amountTendered").value);

    if (amountPaid < totals.total) {
        showToast("Insufficient payment amount");
        return;
    }

    const method = $("paymentMethod").value;

    const order = {
        id: "VL-" + Date.now().toString().slice(-7),
        date: new Date().toISOString(),
        method: method,
        total: totals.total,

        items: Object.values(cart).map(item => ({
            name: item.product.name,
            quantity: item.quantity,
            price: item.product.price
        }))
    };

    orders.push(order);

    order.items.forEach(item => {
        const product = products.find(p => p.name === item.name);

        if (product) {
            product.stock -= item.quantity;
        }
    });

    localStorage.setItem(
        "velora_orders",
        JSON.stringify(orders)
    );

    const change = amountPaid - totals.total;

    $("receipt").innerHTML = `
        <strong>Payment Successful</strong><br>
        Receipt: ${order.id}<br>
        Payment: ${method}<br>
        Total: ${money(totals.total)}<br>
        Received: ${money(amountPaid)}<br>
        Change: ${money(change)}<br><br>
        Transaction saved successfully.
    `;

    $("receipt").classList.add("show");

    cart = {};

    renderCart();
    renderProducts();
    updateStats();

    $("confirmPayment").textContent = "Done";

    $("confirmPayment").onclick = () => {
        closePayment();

        $("confirmPayment").onclick = confirmPayment;

        $("confirmPayment").textContent = "Confirm Payment";

        showPage("pos");
    };
}


/* DASHBOARD STATISTICS */

function updateStats() {
    const today = new Date().toDateString();

    const todaysOrders = orders.filter(order => {
        return new Date(order.date).toDateString() === today;
    });

    const sales = todaysOrders.reduce((total, order) => {
        return total + order.total;
    }, 0);

    $("salesStat").textContent = money(sales);

    $("ordersStat").textContent = todaysOrders.length;

    $("productsStat").textContent = products.length;
}


/* NAVIGATION */

function showPage(page) {
    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    $("posPage").style.display =
        page === "pos" ? "block" : "none";

    $("otherPage").style.display =
        page === "pos" ? "none" : "block";

    const titles = {
        pos: "Point of Sale",
        orders: "Orders",
        products: "Products",
        reports: "Reports"
    };

    $("pageTitle").textContent = titles[page];

    if (page === "orders") {
        renderOrders();
    }

    if (page === "products") {
        renderProductList();
    }

    if (page === "reports") {
        renderReports();
    }
}


/* ORDER HISTORY */

function renderOrders() {
    if (orders.length === 0) {
        $("otherPage").innerHTML =
            "<p>No completed orders yet.</p>";
        return;
    }

    $("otherPage").innerHTML = `
        <h2 style="margin:25px 0 15px">Recent Transactions</h2>

        <div style="overflow-x:auto">
        <table>
            <thead>
                <tr>
                    <th>Receipt</th>
                    <th>Date</th>
                    <th>Payment</th>
                    <th>Total</th>
                </tr>
            </thead>

            <tbody>
                ${orders.slice().reverse().map(order => `
                    <tr>
                        <td>${order.id}</td>
                        <td>${new Date(order.date).toLocaleString()}</td>
                        <td>${order.method}</td>
                        <td>${money(order.total)}</td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
        </div>
    `;
}


/* PRODUCT PAGE */

function renderProductList() {
    $("otherPage").innerHTML = `
        <h2 style="margin:25px 0 15px">Product Catalogue</h2>

        ${products.map(product => `
            <div style="
                background:white;
                padding:15px;
                margin:10px 0;
                border-radius:10px;
                display:flex;
                justify-content:space-between;
                font-size:12px;
            ">
                <strong>${product.emoji} ${product.name}</strong>

                <span>
                    ${money(product.price)} |
                    ${product.stock} units
                </span>
            </div>
        `).join("")}
    `;
}


/* REPORTS */

function renderReports() {
    const revenue = orders.reduce((total, order) => {
        return total + order.total;
    }, 0);

    const transactionCount = orders.length;

    const unitsSold = orders.reduce((total, order) => {
        return total + order.items.reduce((sum, item) => {
            return sum + item.quantity;
        }, 0);
    }, 0);

    $("otherPage").innerHTML = `
        <h2 style="margin:25px 0">Sales Reports</h2>

        <div class="stats">

            <div class="stat-card">
                <span>Total Revenue</span>
                <h2>${money(revenue)}</h2>
            </div>

            <div class="stat-card">
                <span>Transactions</span>
                <h2>${transactionCount}</h2>
            </div>

            <div class="stat-card">
                <span>Units Sold</span>
                <h2>${unitsSold}</h2>
            </div>

        </div>
    `;
}


/* NOTIFICATIONS */

function showToast(message) {
    const toast = $("toast");

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}


/* START APPLICATION */

init();
