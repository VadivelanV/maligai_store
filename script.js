
// ===================================
// 1. INITIAL DATA
// ===================================

const starterProducts = [
    {id:1, name:"Rice", category:"Grocery", cost:45, price:60, stock:100, minimum:10},
    {id:2, name:"Sugar", category:"Grocery", cost:35, price:45, stock:50, minimum:10},
    {id:3, name:"Wheat Flour", category:"Grocery", cost:40, price:55, stock:40, minimum:5},
    {id:4, name:"Sunflower Oil", category:"Oil", cost:125, price:150, stock:30, minimum:5},
    {id:5, name:"Milk", category:"Dairy", cost:25, price:30, stock:25, minimum:5},
    {id:6, name:"Soap", category:"Household", cost:30, price:40, stock:60, minimum:10},
    {id:7, name:"Shampoo", category:"Personal Care", cost:90, price:120, stock:20, minimum:5},
    {id:8, name:"Biscuit", category:"Snacks", cost:7, price:10, stock:100, minimum:15}
];

function loadData(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    } catch {
        return fallback;
    }
}

let products = loadData("products", starterProducts);
let purchases = loadData("purchases", []);
let sales = loadData("sales", []);
let cashTransactions = loadData("cashTransactions", []);

let editingId = null;

function saveData() {
    localStorage.setItem("products", JSON.stringify(products));
    localStorage.setItem("purchases", JSON.stringify(purchases));
    localStorage.setItem("sales", JSON.stringify(sales));
    localStorage.setItem("cashTransactions", JSON.stringify(cashTransactions));
}

function money(amount) {
    return "₹" + Number(amount).toFixed(2);
}

function today() {
    const d = new Date();
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
}

function dateTime() {
    return new Date().toLocaleString();
}

function nextId(items) {
    return Math.max(0, ...items.map(item => Number(item.id) || 0)) + 1;
}

// ===================================
// 2. PAGE NAVIGATION
// ===================================

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    document.getElementById(pageId).classList.remove("hidden");

    refreshAll();
}

// ===================================
// 3. PRODUCT MANAGEMENT
// ===================================

const productForm = document.getElementById("productForm");

productForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("pname").value.trim();
    const category = document.getElementById("category").value;
    const cost = Number(document.getElementById("cost").value);
    const price = Number(document.getElementById("price").value);
    const stock = Number(document.getElementById("stock").value);
    const minimum = Number(document.getElementById("minimum").value);

    if (!name || !category || cost <= 0 || price <= 0 ||
        stock < 0 || minimum < 0 ||
        !Number.isInteger(stock) || !Number.isInteger(minimum)) {
        alert("Enter valid product details");
        return;
    }

    if (editingId !== null) {
        const product = products.find(p => p.id === editingId);

        if (!product) return;

        product.name = name;
        product.category = category;
        product.cost = cost;
        product.price = price;
        product.minimum = minimum;

        // Do not overwrite existing stock while editing.
        alert("Product updated successfully!");
    } else {
        products.push({
            id: nextId(products),
            name,
            category,
            cost,
            price,
            stock,
            minimum
        });

        alert("Product added successfully!");
    }

    resetProductForm();
    saveData();
    refreshAll();
});

function resetProductForm() {
    productForm.reset();
    editingId = null;
    document.getElementById("productSubmit").textContent = "Add Product";
}

function renderProducts() {
    const search = document.getElementById("searchProduct").value.toLowerCase();

    let result = products.filter(p =>
        p.name.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search)
    );

    let res = "";

    result.forEach(p => {
        res += `
            <tr>
                <td>${p.id}</td>
                <td>${p.name}</td>
                <td>${p.category}</td>
                <td>${money(p.cost)}</td>
                <td>${money(p.price)}</td>
                <td class="${p.stock <= p.minimum ? "low" : ""}">
                    ${p.stock}
                </td>
                <td>${money(p.stock * p.cost)}</td>
                <td>
                    <button onclick="editProduct(${p.id})">Edit</button>
                    <button onclick="deleteProduct(${p.id})">Delete</button>
                </td>
            </tr>
        `;
    });

    document.getElementById("productTable").innerHTML =
        res || `<tr><td colspan="8">No products found</td></tr>`;
}

function editProduct(id) {
    const p = products.find(item => item.id === id);

    if (!p) return;

    editingId = id;

    document.getElementById("pname").value = p.name;
    document.getElementById("category").value = p.category;
    document.getElementById("cost").value = p.cost;
    document.getElementById("price").value = p.price;
    document.getElementById("stock").value = p.stock;
    document.getElementById("minimum").value = p.minimum;

    document.getElementById("productSubmit").textContent = "Update Product";

    showPage("products");
    document.getElementById("pname").focus();
}

function deleteProduct(id) {
    const used = purchases.some(p => p.productId === id) ||
                 sales.some(s => s.productId === id);

    if (used) {
        alert("This product has transaction history. You cannot delete it.");
        return;
    }

    if (confirm("Are you sure you want to delete this product?")) {
        products = products.filter(p => p.id !== id);
        saveData();
        refreshAll();
    }
}

// ===================================
// 4. PRODUCT DROPDOWNS
// ===================================

function renderDropdowns() {
    let options = `<option value="">Select Product</option>`;

    products.forEach(p => {
        options += `
            <option value="${p.id}">
                ${p.name} (Available: ${p.stock})
            </option>
        `;
    });

    document.getElementById("purchaseProduct").innerHTML = options;
    document.getElementById("saleProduct").innerHTML = options;
}

// ===================================
// 5. PURCHASE MANAGEMENT
// ===================================

document.getElementById("purchaseForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const productId = Number(document.getElementById("purchaseProduct").value);
    const supplier = document.getElementById("supplier").value.trim();
    const qty = Number(document.getElementById("purchaseQty").value);
    const unitCost = Number(document.getElementById("purchasePrice").value);
    const payment = document.getElementById("purchasePayment").value;

    const product = products.find(p => p.id === productId);

    if (!product || !supplier || !Number.isInteger(qty) ||
        qty <= 0 || !Number.isFinite(unitCost) || unitCost <= 0) {
        alert("Enter valid purchase details");
        return;
    }

    const total = qty * unitCost;

    product.stock += qty;
    product.cost = unitCost;

    purchases.push({
        id: nextId(purchases),
        productId,
        productName: product.name,
        supplier,
        qty,
        unitCost,
        total,
        payment,
        date: dateTime(),
        day: today()
    });

    if (payment === "cash") {
        addCash("out", total, "Purchase: " + product.name);
    }

    saveData();
    this.reset();
    refreshAll();

    alert("Stock purchased successfully!");
});

function renderPurchases() {
    let res = "";

    purchases.slice().reverse().forEach(p => {
        res += `
            <tr>
                <td>${p.date}</td>
                <td>${p.productName}</td>
                <td>${p.supplier}</td>
                <td>${p.qty}</td>
                <td>${money(p.unitCost)}</td>
                <td>${money(p.total)}</td>
                <td>${p.payment}</td>
            </tr>
        `;
    });

    document.getElementById("purchaseTable").innerHTML =
        res || `<tr><td colspan="7">No purchases available</td></tr>`;
}

// ===================================
// 6. SALES AND BILLING
// ===================================

document.getElementById("salesForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const customer = document.getElementById("customer").value.trim();
    const productId = Number(document.getElementById("saleProduct").value);
    const qty = Number(document.getElementById("saleQty").value);
    const payment = document.getElementById("salePayment").value;

    const product = products.find(p => p.id === productId);

    if (!customer || !product || !Number.isInteger(qty) || qty <= 0) {
        alert("Enter valid sales details");
        return;
    }

    if (qty > product.stock) {
        alert("Insufficient stock! Available stock: " + product.stock);
        return;
    }

    const total = qty * product.price;

    product.stock -= qty;

    const sale = {
        id: nextId(sales),
        customer,
        productId,
        productName: product.name,
        qty,
        price: product.price,
        cost: product.cost,
        total,
        payment,
        date: dateTime(),
        day: today()
    };

    sales.push(sale);

    // Only cash sales increase the physical cash balance.
    if (payment === "cash") {
        addCash("in", total, "Sale: " + product.name);
    }

    saveData();
    this.reset();
    refreshAll();

    generateBill(sale.id);
    alert("Sale completed successfully!");
});

function renderSales() {
    let res = "";

    sales.slice().reverse().forEach(s => {
        res += `
            <tr>
                <td>${s.id}</td>
                <td>${s.date}</td>
                <td>${s.customer}</td>
                <td>${s.productName}</td>
                <td>${s.qty}</td>
                <td>${money(s.total)}</td>
                <td>${s.payment}</td>
                <td>
                    <button onclick="generateBill(${s.id})">View Bill</button>
                </td>
            </tr>
        `;
    });

    document.getElementById("salesTable").innerHTML =
        res || `<tr><td colspan="8">No sales available</td></tr>`;
}

function generateBill(id) {
    const s = sales.find(item => item.id === id);

    if (!s) return;

    document.getElementById("bill").innerHTML = `
        <div class="card" style="padding:20px; border:1px solid #333">
            <h2>Maligai Store</h2>
            <h3>Customer Bill</h3>
            <p>Bill No: ${s.id}</p>
            <p>Date: ${s.date}</p>
            <p>Customer: ${s.customer}</p>
            <hr>
            <p>Product: ${s.productName}</p>
            <p>Quantity: ${s.qty}</p>
            <p>Rate: ${money(s.price)}</p>
            <h3>Total: ${money(s.total)}</h3>
            <p>Payment: ${s.payment}</p>
            <button onclick="window.print()">Print Bill</button>
        </div>
    `;
}

// ===================================
// 7. CASH MANAGEMENT
// ===================================

function addCash(type, amount, reason) {
    cashTransactions.push({
        id: nextId(cashTransactions),
        type,
        amount,
        reason,
        date: dateTime(),
        day: today()
    });
}

document.getElementById("cashForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const type = document.getElementById("cashType").value;
    const amount = Number(document.getElementById("cashAmount").value);
    const reason = document.getElementById("cashReason").value.trim();

    if (!reason || !Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid amount and reason");
        return;
    }

    if (type === "out" && amount > getCashBalance()) {
        alert("Insufficient cash balance!");
        return;
    }

    addCash(type, amount, reason);

    saveData();
    this.reset();
    refreshAll();

    alert("Cash transaction saved!");
});

function getCashBalance() {
    return cashTransactions.reduce((balance, item) => {
        return balance + (item.type === "in" ? item.amount : -item.amount);
    }, 0);
}

function renderCash() {
    let res = "";

    cashTransactions.slice().reverse().forEach(c => {
        res += `
            <tr>
                <td>${c.date}</td>
                <td>${c.type.toUpperCase()}</td>
                <td>${c.reason}</td>
                <td>${money(c.amount)}</td>
            </tr>
        `;
    });

    document.getElementById("cashTable").innerHTML =
        res || `<tr><td colspan="4">No transactions available</td></tr>`;

    document.getElementById("cashDisplay").textContent =
        money(getCashBalance());
}

// ===================================
// 8. DASHBOARD
// ===================================

function renderDashboard() {
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);

    const stockValue = products.reduce((sum, p) => {
        return sum + (p.stock * p.cost);
    }, 0);

    const todayTotal = sales
        .filter(s => s.day === today())
        .reduce((sum, s) => sum + s.total, 0);

    const low = products.filter(p => p.stock <= p.minimum);

    document.getElementById("totalProducts").textContent = products.length;
    document.getElementById("totalStock").textContent = totalStock;
    document.getElementById("todaySales").textContent = money(todayTotal);
    document.getElementById("cashBalance").textContent = money(getCashBalance());
    document.getElementById("lowStock").textContent = low.length;
    document.getElementById("stockValue").textContent = money(stockValue);

    document.getElementById("alerts").innerHTML =
        low.length
        ? low.map(p => `<p>⚠️ ${p.name} - Only ${p.stock} remaining</p>`).join("")
        : "<p>All products have sufficient stock.</p>";
}

// ===================================
// 9. REPORT MANAGEMENT
// ===================================

function renderReports() {
    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);

    const totalPurchase = purchases.reduce((sum, p) => sum + p.total, 0);

    const grossProfit = sales.reduce((sum, s) => {
        return sum + (s.price - s.cost) * s.qty;
    }, 0);

    const credit = sales
        .filter(s => s.payment === "credit")
        .reduce((sum, s) => sum + s.total, 0);

    document.getElementById("reportSales").textContent = money(totalSales);
    document.getElementById("reportPurchase").textContent = money(totalPurchase);
    document.getElementById("reportProfit").textContent = money(grossProfit);
    document.getElementById("reportCredit").textContent = money(credit);
}

// ===================================
// 10. DOWNLOAD BACKUP
// ===================================

function exportData() {
    const backup = {
        products,
        purchases,
        sales,
        cashTransactions
    };

    const file = new Blob(
        [JSON.stringify(backup, null, 2)],
        {type: "application/json"}
    );

    const url = URL.createObjectURL(file);
    const a = document.createElement("a");

    a.href = url;
    a.download = "maligai-store-backup.json";
    a.click();

    URL.revokeObjectURL(url);
}

// ===================================
// 11. REFRESH ALL DATA
// ===================================

function refreshAll() {
    renderProducts();
    renderDropdowns();
    renderPurchases();
    renderSales();
    renderCash();
    renderDashboard();
    renderReports();
}

refreshAll();
showPage("dashboard");
