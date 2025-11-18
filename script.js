/* ================================
   Simulated Server (in-memory + persistence for demo)
   ================================ */
const Server = (function() {
    const products = [
        {id: 201, name: "ASUS ROG Gaming Laptop", brand: "ASUS", category: "electronics", price: 79999, stock: 4, img: "https://images-cdn.ubuy.co.in/635e63e34a541257c0543843-2019-asus-rog-15-6-34-fhd-gaming.jpg", desc: "High-performance gaming laptop with RTX graphics."},
        {id: 202, name: "Apple iPhone 14 (128GB)", brand: "Apple", category: "mobile", price: 63999, stock: 6, img: "https://iplanet.one/cdn/shop/files/iPhone_14_Blue_PDP_Image_Position-1A__WWEN.jpg?v=1691142210", desc: "Sleek design, powerful A-series chipset."},
        {id: 203, name: "Sony WH-1000XM5 Headphones", brand: "Sony", category: "audio", price: 24999, stock: 8, img: "https://conceptkart.com/cdn/shop/products/Concept-Kart-Sony-WH-1000XM5-Noise-Cancelling-Headphone-Black-3-_7_7f344960-f8a7-4642-9d57-4e735cba5762_grande.jpg?v=1669448225", desc: "Industry-leading noise cancellation."},
        {id: 204, name: "Canon EOS 200D DSLR", brand: "Canon", category: "camera", price: 45999, stock: 3, img: "https://in.canon/media/image/2019/04/09/cd7198fe980a4ed48be85ac376aec5d1_EOS+200D+MKII+BK+Front+Slant.png", desc: "Compact DSLR for beginners and enthusiasts."},
        {id: 205, name: "Samsung Galaxy Tab S7", brand: "Samsung", category: "mobile", price: 49999, stock: 5, img: "https://images.samsung.com/is/image/samsung/assets/in/tablet/galaxy-tab-s7-s7plus-spen-mystic-navy-mo-alt2.jpg", desc: "10.4-inch tablet with excellent display."},
        {id: 206, name: "JBL Flip 6 Speaker", brand: "JBL", category: "audio", price: 6999, stock: 10, img: "https://eg.jumia.is/unsafe/fit-in/680x680/filters:fill(white)/product/05/496244/1.jpg?1783", desc: "Portable Bluetooth speaker with punchy bass."},
        {id: 207, name: "Logitech Mechanical Keyboard", brand: "Logitech", category: "electronics", price: 6999, stock: 9, img: "https://resource.logitechg.com/d_transparent.gif/content/dam/gaming/en/products/g413/g413-gallery-1.png", desc: "Tactile mechanical switches, RGB lighting."},
        {id: 208, name: "Mi 20000mAh Power Bank", brand: "Xiaomi", category: "electronics", price: 2499, stock: 20, img: "https://i01.appmifile.com/v1/MI_18455B3E4DA706226CF7535A58E875F0267/pms_1666872404.25699306.png", desc: "High-capacity fast charging power bank."},
        {id: 209, name: "Bose QuietComfort Earbuds", brand: "Bose", category: "audio", price: 19999, stock: 5, img: "https://m.media-amazon.com/images/I/61qIEvCy6+L.jpg", desc: "Comfortable earbuds with superb ANC."},
        {id: 210, name: "Google Pixel 7a", brand: "Google", category: "mobile", price: 34999, stock: 7, img: "https://buy.budli.in/cdn/shop/files/1A.jpg?v=1752743212", desc: "Clean Android experience and great camera."}
    ];

    const LS_ORDERS = 'shopease_orders_v1';
    let orders = JSON.parse(localStorage.getItem(LS_ORDERS) || '[]');
    let nextOrderId = orders.reduce((m, o) => Math.max(m, o.orderId), 1000) + 1;

    function saveOrders() {
        localStorage.setItem(LS_ORDERS, JSON.stringify(orders));
    }

    function getProduct(id) {
        return products.find(p => p.id == id);
    }

    function listProducts() {
        return JSON.parse(JSON.stringify(products));
    }

    function getOrdersFor(email) {
        return orders.filter(o => o.userEmail == email).map(o => JSON.parse(JSON.stringify(o)));
    }

    function getOrderById(id) {
        return JSON.parse(JSON.stringify(orders.find(o => o.orderId == id)));
    }

    function placeOrder(userEmail, items) {
        for (let it of items) {
            const p = getProduct(it.id);
            if (!p) return {error: 'Product not found: ' + it.id};
            if (p.stock < it.qty) return {error: 'Not enough stock for ' + p.name};
        }

        for (let it of items) {
            const p = getProduct(it.id);
            p.stock -= it.qty;
        }

        const total = items.reduce((s, it) => s + getProduct(it.id).price * it.qty, 0);
        const order = {
            orderId: nextOrderId++,
            userEmail,
            items: JSON.parse(JSON.stringify(items)),
            total,
            status: 'Processing',
            createdAt: new Date().toISOString()
        };
        
        orders.push(order);
        saveOrders();
        return JSON.parse(JSON.stringify(order));
    }

    function advanceStatus(orderId) {
        const o = orders.find(x => x.orderId == orderId);
        if (!o) return;
        const states = ['Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
        const idx = states.indexOf(o.status);
        if (idx < states.length - 1) {
            o.status = states[idx + 1];
            saveOrders();
        }
    }

    return {
        listProducts,
        getProduct,
        placeOrder,
        getOrdersFor,
        getOrderById,
        advanceStatus
    };
})();

/* ============================
   App (UI + session handling)
   ============================ */
const App = (function() {
    const LS_USERS = 'shopease_users_v1';
    const LS_SESSION = 'shopease_session_v1';

    function loadUsers() {
        try {
            return JSON.parse(localStorage.getItem(LS_USERS) || '[]');
        } catch(e) {
            return [];
        }
    }

    function saveUsers(u) {
        localStorage.setItem(LS_USERS, JSON.stringify(u));
    }

    function getSession() {
        try {
            return JSON.parse(localStorage.getItem(LS_SESSION) || 'null');
        } catch(e) {
            return null;
        }
    }

    function saveSession(s) {
        localStorage.setItem(LS_SESSION, JSON.stringify(s));
    }

    function clearSession() {
        localStorage.removeItem(LS_SESSION);
    }

    // Ensure demo user exists
    (function ensureDemo() {
        const users = loadUsers();
        if (!users.find(u => u.email == 'demo@shopease.com')) {
            users.push({name: 'Demo User', email: 'demo@shopease.com', password: 'demo123'});
            saveUsers(users);
        }
    })();

    function currentUser() {
        const s = getSession();
        if (!s) return null;
        const u = loadUsers().find(x => x.email == s.email);
        return u || null;
    }

    function updateHeader() {
        const u = currentUser();
        const hello = document.getElementById('navHello');
        const miniName = document.getElementById('miniName');
        const miniEmail = document.getElementById('miniEmail');
        const miniAv = document.getElementById('miniAv');

        if (!u) {
            hello.innerText = 'Hello, Guest';
            miniName.innerText = 'Guest';
            miniEmail.innerText = 'Not logged in';
            miniAv.innerText = 'G';
            return;
        }

        hello.innerText = 'Hi, ' + (u.name.split(' ')[0] || u.name);
        miniName.innerText = u.name;
        miniEmail.innerText = u.email;
        miniAv.innerText = u.name[0].toUpperCase();
        document.getElementById('profileName').innerText = u.name;
        document.getElementById('profileEmail').innerText = u.email;
        document.getElementById('profileAvatar').innerText = u.name[0].toUpperCase();
    }

    function showAuth(mode = 'login', message = '') {
        const el = document.getElementById('authContent');
        
        if (mode === 'login') {
            el.innerHTML = `
                <div class="profile-header">
                    <div class="avatar">U</div>
                    <div>
                        <div class="profile-name">Sign in</div>
                        <div class="small">${message}</div>
                    </div>
                </div>
                <div style="margin-top: 12px;">
                    <label class="small">Email</label>
                    <input id="authEmail" class="input-field" />
                    <label class="small">Password</label>
                    <input id="authPass" type="password" class="input-field" />
                    <div style="display: flex; gap: 8px;">
                        <button class="btn" onclick="App.login()">Sign in</button>
                        <button class="btn alt" onclick="App.showSignup()">Create account</button>
                    </div>
                </div>
            `;
        } else {
            el.innerHTML = `
                <div class="profile-header">
                    <div class="avatar">U</div>
                    <div>
                        <div class="profile-name">Create account</div>
                        <div class="small">Quick demo account</div>
                    </div>
                </div>
                <div style="margin-top: 12px;">
                    <label class="small">Full name</label>
                    <input id="authName" class="input-field" />
                    <label class="small">Email</label>
                    <input id="authEmail" class="input-field" />
                    <label class="small">Password</label>
                    <input id="authPass" type="password" class="input-field" />
                    <div style="display: flex; gap: 8px;">
                        <button class="btn" onclick="App.signup()">Create</button>
                        <button class="btn alt" onclick="App.showLogin()">Back to login</button>
                    </div>
                </div>
            `;
        }
        
        document.getElementById('authOverlay').style.display = 'flex';
    }

    function login() {
        const email = document.getElementById('authEmail').value.trim();
        const pass = document.getElementById('authPass').value;
        const users = loadUsers();
        const u = users.find(x => x.email == email && x.password == pass);
        
        if (!u) return alert('Invalid credentials');
        
        saveSession({email: u.email});
        document.getElementById('authOverlay').style.display = 'none';
        updateHeader();
        showToast('Logged in successfully!');
    }

    function signup() {
        const name = document.getElementById('authName').value.trim();
        const email = document.getElementById('authEmail').value.trim();
        const pass = document.getElementById('authPass').value;
        
        if (!name || !email || !pass) return alert('Fill all fields');
        
        const users = loadUsers();
        if (users.find(x => x.email == email)) return alert('Email already registered');
        
        users.push({name, email, password: pass});
        saveUsers(users);
        saveSession({email});
        document.getElementById('authOverlay').style.display = 'none';
        updateHeader();
        showToast('Account created & logged in!');
    }

    function logout() {
        clearSession();
        updateHeader();
        showToast('Logged out');
        document.getElementById('profileOverlay').style.display = 'none';
        document.getElementById('ordersOverlay').style.display = 'none';
    }

    let currentCategory = 'all';
    let sortMode = 'recommended';

    function setCategory(c) {
        currentCategory = c;
        renderProducts();
    }

    function setSort(s) {
        sortMode = s;
        renderProducts();
    }

    function renderProducts() {
        const q = document.getElementById('searchInput').value.trim().toLowerCase();
        let items = Server.listProducts();
        
        if (currentCategory !== 'all') {
            items = items.filter(p => p.category == currentCategory);
        }
        
        if (q) {
            items = items.filter(p => (p.name + ' ' + p.brand + ' ' + p.desc).toLowerCase().includes(q));
        }
        
        if (sortMode === 'price_asc') items.sort((a, b) => a.price - b.price);
        if (sortMode === 'price_desc') items.sort((a, b) => b.price - a.price);
        if (sortMode === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
        
        const grid = document.getElementById('productGrid');
        grid.innerHTML = items.map(p => `
            <div class="product" data-id="${p.id}">
                <img src="${p.img}" alt="${p.name}" onclick="App.openProduct(${p.id})"/>
                <h3 onclick="App.openProduct(${p.id})">${p.name}</h3>
                <div class="small">${p.brand} • ${p.category}</div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: auto;">
                    <div>
                        <div class="price">₹${p.price.toLocaleString()}</div>
                        <div class="small">Stock: ${p.stock}</div>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 6px;">
                        <button class="btn" onclick="App.openProduct(${p.id})">View</button>
                        <button class="btn alt" onclick="App.quickBuy(${p.id})">Buy</button>
                    </div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('resultTitle').innerText = `${items.length} products`;
        updateOrdersSummary();
    }

    function openProduct(id) {
        const p = Server.getProduct(id);
        if (!p) return alert('Product not found');
        
        document.getElementById('productOverlay').style.display = 'flex';
        document.getElementById('detailImg').innerHTML = `<img src="${p.img}" style="width: 100%; border-radius: 8px; object-fit: contain"/>`;
        document.getElementById('detailTitle').innerText = p.name;
        document.getElementById('detailBrand').innerText = `${p.brand} • ${p.category}`;
        document.getElementById('detailPrice').innerText = '₹' + p.price.toLocaleString();
        document.getElementById('detailStock').innerText = `Stock: ${p.stock}`;
        document.getElementById('detailDesc').innerText = p.desc;
        document.getElementById('buyQty').value = 1;
        document.getElementById('productOverlay').dataset.pid = id;
    }

    function placeDirectOrder() {
        const uid = getCurrentUserEmail();
        if (!uid) {
            showAuth('login', 'Login to place orders');
            return;
        }
        
        const pid = Number(document.getElementById('productOverlay').dataset.pid);
        const qty = Math.max(1, Number(document.getElementById('buyQty').value) || 1);
        const res = Server.placeOrder(uid, [{id: pid, qty}]);
        
        if (res.error) return alert(res.error);
        
        document.getElementById('productOverlay').style.display = 'none';
        showToast('Order placed! Order ID: ' + res.orderId);
        openOrders();
        renderProducts();
    }

    function quickBuy(id) {
        const uid = getCurrentUserEmail();
        if (!uid) {
            showAuth('login', 'Login to place orders');
            return;
        }
        
        const res = Server.placeOrder(uid, [{id, qty: 1}]);
        if (res.error) return alert(res.error);
        
        showToast('Order placed! Order ID: ' + res.orderId);
        openOrders();
        renderProducts();
    }

    function openOrders() {
        const u = currentUser();
        if (!u) {
            showAuth('login', 'Login to view your orders');
            return;
        }
        
        const list = document.getElementById('ordersList');
        const orders = Server.getOrdersFor(u.email);
        
        if (!orders.length) {
            list.innerHTML = '<div class="small center">You have no orders yet</div>';
            document.getElementById('ordersOverlay').style.display = 'flex';
            return;
        }
        
        list.innerHTML = orders.map(renderOrderCard).join('');
        document.getElementById('ordersOverlay').style.display = 'flex';
    }

    function renderOrderCard(o) {
        const itemsHTML = o.items.map(it => {
            const p = Server.getProduct(it.id);
            return `
                <div style="display: flex; gap: 10px; align-items: center; padding: 8px 0; border-bottom: 1px dashed #eee">
                    <img src="${p.img}" style="width: 64px; height: 64px; object-fit: contain; border-radius: 8px"/>
                    <div style="flex: 1">
                        <div style="font-weight: 700">${p.name}</div>
                        <div class="small">Qty: ${it.qty} • ₹${(p.price * it.qty).toLocaleString()}</div>
                    </div>
                </div>
            `;
        }).join('');
        
        const states = ['Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
        const idx = states.indexOf(o.status);
        const timeline = states.map((s, i) => `
            <div class="step">
                <div class="dot ${i <= idx ? 'done' : ''}"></div>
                <div class="label">${s}</div>
            </div>
        `).join('');
        
        return `
            <div class="orderCard">
                <div style="display: flex; justify-content: space-between; align-items: center">
                    <div>
                        <strong>Order #${o.orderId}</strong>
                        <div class="small">Placed: ${new Date(o.createdAt).toLocaleString()}</div>
                    </div>
                    <div><strong>₹${o.total.toLocaleString()}</strong></div>
                </div>
                <div style="margin-top: 10px">${itemsHTML}</div>
                <div class="timeline">${timeline}</div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px">
                    <div class="small">Status: <strong>${o.status}</strong></div>
                    <div style="display: flex; gap: 8px">
                        <button class="btn alt" onclick="App.track(${o.orderId})">Track</button>
                        <button class="btn" onclick="App.simulate(${o.orderId})">Simulate Progress</button>
                    </div>
                </div>
            </div>
        `;
    }

    function track(orderId) {
        Server.advanceStatus(orderId);
        openOrders();
        showToast('Order status updated');
    }

    function simulate(orderId) {
        Server.advanceStatus(orderId);
        openOrders();
        renderProducts();
        showToast('Order state advanced');
    }

    function openProfile() {
        const u = currentUser();
        if (!u) {
            showAuth('login', 'Login to access profile');
            return;
        }
        
        document.getElementById('profileOverlay').style.display = 'flex';
        document.getElementById('editName').value = u.name;
        renderProfileOrders();
    }

    function renderProfileOrders() {
        const u = currentUser();
        if (!u) return;
        
        const orders = Server.getOrdersFor(u.email);
        document.getElementById('profileOrders').innerHTML = orders.length 
            ? orders.map(o => `<div style="margin-top: 10px">${renderOrderCard(o)}</div>`).join('') 
            : '<div class="small center">No orders yet</div>';
        document.getElementById('ordersSummary').innerText = `${orders.length} orders`;
    }

    function saveProfile() {
        const u = currentUser();
        if (!u) return alert('Not logged in');
        
        const newName = document.getElementById('editName').value.trim();
        if (!newName) return alert('Name cannot be empty');
        
        const users = loadUsers();
        const idx = users.findIndex(x => x.email == u.email);
        users[idx].name = newName;
        saveUsers(users);
        updateHeader();
        showToast('Profile saved');
        renderProfileOrders();
    }

    function getCurrentUserEmail() {
        const s = getSession();
        return s ? s.email : null;
    }

    function updateOrdersSummary() {
        const u = currentUser();
        if (!u) {
            document.getElementById('ordersSummary').innerText = '0 orders';
            document.getElementById('orderCount').innerText = '0';
            return;
        }
        
        const orders = Server.getOrdersFor(u.email);
        document.getElementById('ordersSummary').innerText = `${orders.length} orders`;
        document.getElementById('orderCount').innerText = `${orders.length}`;
        document.getElementById('miniName').innerText = u.name;
    }

    function showToast(msg, t = 1600) {
        const d = document.createElement('div');
        d.style.cssText = `position: fixed; right: 18px; bottom: 18px; background: rgba(0, 0, 0, 0.8); color: #fff; padding: 10px 14px; border-radius: 10px; z-index: 200; font-weight: 700;`;
        d.innerText = msg;
        document.body.appendChild(d);
        setTimeout(() => {
            d.style.transition = '200ms';
            d.style.opacity = 0;
            setTimeout(() => d.remove(), 240);
        }, t);
    }

    return {
        init() {
            renderProducts();
            updateHeader();
            updateOrdersSummary();
        },
        openProduct: (id) => openProduct(id),
        quickBuy: (id) => quickBuy(id),
        placeDirectOrder: () => placeDirectOrder(),
        showAuth: (mode, msg) => showAuth(mode, msg),
        login: () => login(),
        signup: () => signup(),
        showSignup: () => showAuth('signup'),
        showLogin: () => showAuth('login'),
        logout: () => logout(),
        openOrders: () => openOrders(),
        track: (orderId) => track(orderId),
        simulate: (orderId) => simulate(orderId),
        openProfile: () => openProfile(),
        saveProfile: () => saveProfile(),
        setCategory: (c) => setCategory(c),
        setSort: (s) => setSort(s)
    };
})();

window.App = App;

function goHome() {
    App.init();
    document.getElementById('productOverlay').style.display = 'none';
    document.getElementById('authOverlay').style.display = 'none';
    document.getElementById('ordersOverlay').style.display = 'none';
    document.getElementById('profileOverlay').style.display = 'none';
    window.scrollTo({top: 0, behavior: 'smooth'});
}

function setCategory(c) { App.setCategory(c); }
function setSort(v) { App.setSort(v); }
function closeOverlay(e) { if (e.target.id === 'productOverlay') document.getElementById('productOverlay').style.display = 'none'; }
function closeAuth(e) { if (e.target.id === 'authOverlay') document.getElementById('authOverlay').style.display = 'none'; }
function closeOrders(e) { if (!e || e.target.id === 'ordersOverlay') document.getElementById('ordersOverlay').style.display = 'none'; }
function closeProfile(e) { if (!e || e.target.id === 'profileOverlay') document.getElementById('profileOverlay').style.display = 'none'; }
function openAuth(mode) { App.showAuth(mode || 'login'); }
function openOrders() { App.openOrders(); }
function openProfile() { App.openProfile(); }
function openCartDisabled() { showToast('Cart feature is disabled. Use direct buy instead!'); }
function saveProfile() { App.saveProfile(); }
function placeDirectOrder() { App.placeDirectOrder(); }
function addToWishlist() { showToast('Added to wishlist (demo)'); }
function renderProducts() { App.init(); }
function showToast(msg, t = 1600) {
    const d = document.createElement('div');
    d.style.cssText = `position: fixed; right: 18px; bottom: 18px; background: rgba(0, 0, 0, 0.8); color: #fff; padding: 10px 14px; border-radius: 10px; z-index: 200; font-weight: 700;`;
    d.innerText = msg;
    document.body.appendChild(d);
    setTimeout(() => { d.style.transition = '200ms'; d.style.opacity = 0; setTimeout(() => d.remove(), 240); }, t);
}

document.addEventListener('DOMContentLoaded', () => { App.init(); });