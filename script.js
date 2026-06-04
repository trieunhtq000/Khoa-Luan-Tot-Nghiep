// ================= HỆ THỐNG LƯU TRỮ VÀ DỮ LIỆU MẪU ================= //

const defaultProducts = [
    { 
        id: 1, name: "iPhone 15 Pro Max", price: 32990000, discount: 10, brand: "apple", 
        desc: "Sức mạnh vượt trội với chip Apple A17 Pro, màn hình Super Retina XDR siêu nét.", 
        colors: [
            { name: "Titan Đen", priceOffset: 0, img: "https://img.tgdd.vn/itgdd/Model/Original/2023/9/12/iphone-15-pro-max-black-600x600.jpg" },
            { name: "Titan Tự Nhiên", priceOffset: 500000, img: "https://img.tgdd.vn/itgdd/Model/Original/2023/9/12/iphone-15-pro-max-white-600x600.jpg" }
        ], 
        storage: [{ name: "256GB", priceOffset: 0 }, { name: "512GB", priceOffset: 2000000 }] 
    },
    { 
        id: 2, name: "Samsung Galaxy S24 Ultra", price: 25990000, discount: 0, brand: "samsung", 
        img: "https://img.tgdd.vn/itgdd/Model/Original/2024/1/17/samsung-galaxy-s24-ultra-grey-600x600.jpg", 
        desc: "Tuyệt tác AI với vi xử lý Snapdragon 8 Gen 3.", 
        colors: [{ name: "Xám Titan", priceOffset: 0, img: "https://img.tgdd.vn/itgdd/Model/Original/2024/1/17/samsung-galaxy-s24-ultra-grey-600x600.jpg" }], 
        storage: [{ name: "256GB", priceOffset: 0 }] 
    }
];

let allProducts = JSON.parse(localStorage.getItem('myAllProducts')) || defaultProducts;
let allCarts = JSON.parse(localStorage.getItem('myAllCarts')) || {}; 
let cart = []; 
let myOrders = JSON.parse(localStorage.getItem('myOrders')) || [];
let purchasedProducts = JSON.parse(localStorage.getItem('myPurchased')) || [];
let reviewsData = JSON.parse(localStorage.getItem('myReviews')) || {};
let usersDB = JSON.parse(localStorage.getItem('myUsersDB')) || { "admin": "admin" };
let userProfiles = JSON.parse(localStorage.getItem('myUserProfiles')) || {};
let currentUser = localStorage.getItem('myCurrentUser') || null;

// ================= HÀM TIỆN ÍCH AN TOÀN ================= //
function safeGetVal(id, defaultVal = "") { let el = document.getElementById(id); return el ? el.value : defaultVal; }
function safeSetVal(id, val) { let el = document.getElementById(id); if (el) el.value = val; }

function sanitizeColors(colors, defaultImg) {
    if (!colors || !Array.isArray(colors) || colors.length === 0) return [{ name: "Mặc định", priceOffset: 0, img: defaultImg }];
    return colors.map(c => {
        if (typeof c === 'string') return { name: c, priceOffset: 0, img: defaultImg };
        return { name: c.name || "Mặc định", priceOffset: c.priceOffset || 0, img: c.img || defaultImg };
    });
}
function sanitizeStorage(storage) {
    if (!storage || !Array.isArray(storage) || storage.length === 0) return [{ name: "Mặc định", priceOffset: 0 }];
    return storage.map(s => {
        if (typeof s === 'string') return { name: s, priceOffset: 0 };
        return { name: s.name || "Mặc định", priceOffset: s.priceOffset || 0 };
    });
}

function saveDataLocally() {
    try {
        if (currentUser && currentUser !== 'admin') { allCarts[currentUser] = cart; }

        localStorage.setItem('myAllProducts', JSON.stringify(allProducts));
        localStorage.setItem('myAllCarts', JSON.stringify(allCarts)); 
        localStorage.setItem('myOrders', JSON.stringify(myOrders));
        localStorage.setItem('myPurchased', JSON.stringify(purchasedProducts));
        localStorage.setItem('myReviews', JSON.stringify(reviewsData));
        localStorage.setItem('myUsersDB', JSON.stringify(usersDB));
        localStorage.setItem('myUserProfiles', JSON.stringify(userProfiles));
        
        if(currentUser) localStorage.setItem('myCurrentUser', currentUser);
        else localStorage.removeItem('myCurrentUser');
        return true;
    } catch (e) {
        alert("LỖI BỘ NHỚ: Trình duyệt bị đầy, vui lòng xóa bớt ảnh!"); return false;
    }
}

window.onload = async function() { 
    if (currentUser && currentUser !== 'admin') { cart = allCarts[currentUser] || []; } else { cart = []; }
    
    // GỌI API LẤY DỮ LIỆU TỪ MYSQL TRƯỚC KHI HIỂN THỊ
    await fetchProductsFromAPI();

    updateCartUI(); checkAdminState(); goHome(); 
};

// Hàm mới thêm để gọi API:
async function fetchProductsFromAPI() {
    try {
        
        let response = await fetch('http://localhost:5218/api/products');
        let dbProducts = await response.json();
        
        allProducts = dbProducts.map(db => ({
            id: db.productId,
            name: db.name,
            price: db.basePrice,
            discount: db.discount,
            brand: db.brand,
            desc: db.description,
            img: db.mainImage,
            colors: db.colors ? db.colors.map(c => ({ name: c.colorName, priceOffset: c.priceOffset, img: c.colorImage })) : [],
            storage: db.storages ? db.storages.map(s => ({ name: s.storageName, priceOffset: s.priceOffset })) : []
        }));

        applyFilters(); 
    } catch (error) {
        alert("KHÔNG THỂ KẾT NỐI VỚI MYSQL!");
        console.error("Chi tiết lỗi kết nối Backend:", error);
        applyFilters(); 
    }
}

function toggleModal(id) {
    const modal = document.getElementById(id);
    if(modal) modal.style.display = (modal.style.display === "flex") ? "none" : "flex";
}
window.onclick = function(event) { if (event.target.className === 'modal') event.target.style.display = "none"; }

// ================= GIAO DIỆN CHUYỂN TRANG ================= //
function hideAllPages() {
    let pages = ['home-hero', 'admin-dashboard-banner', 'home-main', 'product-detail-page', 'page-add-product', 'page-edit-product', 'page-cart-orders', 'page-login', 'page-register', 'page-profile', 'page-manage-users'];
    pages.forEach(id => { let el = document.getElementById(id); if(el) el.style.display = 'none'; });
}

function goHome() {
    hideAllPages();
    let hMain = document.getElementById('home-main');
    if(hMain) hMain.style.display = 'flex';
    
    if (currentUser === 'admin') {
        let dbBanner = document.getElementById('admin-dashboard-banner');
        if(dbBanner) dbBanner.style.display = 'flex';
    } else {
        let hHero = document.getElementById('home-hero');
        if(hHero) hHero.style.display = 'block'; 
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ================= TÀI KHOẢN VÀ QUYỀN ADMIN ================= //

function openLoginPage() { hideAllPages(); let page = document.getElementById('page-login'); if(page) page.style.display = 'block'; window.scrollTo({ top: 0, behavior: 'smooth' }); }
function openRegisterPage() { hideAllPages(); let page = document.getElementById('page-register'); if(page) page.style.display = 'block'; window.scrollTo({ top: 0, behavior: 'smooth' }); }
function openProfilePage() { hideAllPages(); let page = document.getElementById('page-profile'); if(page) page.style.display = 'block'; window.scrollTo({ top: 0, behavior: 'smooth' }); }

function handleUserAuth() {
    if(currentUser) {
        document.getElementById('profile-name').innerText = currentUser;
        let p = userProfiles[currentUser] || {};
        safeSetVal('profile-fullname', p.fullname || "");
        safeSetVal('profile-phone', p.phone || "");
        safeSetVal('profile-address', p.address || "");
        openProfilePage();
    } else { openLoginPage(); }
}

function saveProfile() {
    userProfiles[currentUser] = { fullname: safeGetVal('profile-fullname').trim(), phone: safeGetVal('profile-phone').trim(), address: safeGetVal('profile-address').trim() };
    saveDataLocally(); alert("Cập nhật thông tin thành công!"); 
}

function checkAdminState() {
    let countEl = document.getElementById('admin-order-count');
    if(currentUser === 'admin') {
        document.body.classList.add('admin-mode'); 
        updateAdminStats();
        let pendingCount = myOrders.filter(o => o.status === 'pending').length;
        if(countEl) countEl.innerText = pendingCount;
    } else {
        document.body.classList.remove('admin-mode');
    }
}

function updateAdminStats() {
    let pCount = allProducts.length; let oCount = myOrders.length; let revenue = 0;
    let uCount = Object.keys(usersDB).length - 1; 

    myOrders.forEach(o => {
        if(o.status !== 'cancelled') {
            let num = parseInt(o.total.replace(/\D/g, ''));
            if(!isNaN(num)) revenue += num;
        }
    });

    let elP = document.getElementById('stat-products'), elO = document.getElementById('stat-orders'), elR = document.getElementById('stat-revenue'), elU = document.getElementById('stat-users');
    if(elP) elP.innerText = pCount; if(elO) elO.innerText = oCount; if(elR) elR.innerText = revenue.toLocaleString('vi-VN') + '₫';
    if(elU) elU.innerText = uCount > 0 ? uCount : 0;
}

function login() {
    let u = safeGetVal('login-user').trim(); let p = safeGetVal('login-pass').trim();
    if(usersDB[u] && usersDB[u] === p) { 
        currentUser = u; 
        if (u !== 'admin') { cart = allCarts[u] || []; } else { cart = []; }
        saveDataLocally(); checkAdminState(); updateCartUI(); 
        alert("Đăng nhập thành công!"); 
        safeSetVal('login-user', ''); safeSetVal('login-pass', ''); 
        goHome(); applyFilters();
    } else { alert("Sai tên đăng nhập hoặc mật khẩu!"); }
}

function logout() { 
    if (currentUser && currentUser !== 'admin') { allCarts[currentUser] = cart; }
    currentUser = null; cart = []; 
    saveDataLocally(); checkAdminState(); updateCartUI(); 
    goHome(); applyFilters(); alert("Đã đăng xuất khỏi hệ thống!"); 
}

function register() {
    let u = safeGetVal('reg-user').trim(); let p = safeGetVal('reg-pass').trim(); let r = safeGetVal('reg-repass').trim();
    if(!u || !p) return alert("Vui lòng điền đủ thông tin!"); 
    if(p !== r) return alert("Mật khẩu không khớp!"); 
    if(usersDB[u]) return alert("Tên đăng nhập đã tồn tại!");
    usersDB[u] = p; saveDataLocally(); 
    alert("Đăng ký thành công! Vui lòng đăng nhập."); openLoginPage();
}

function changePassword() {
    let o = safeGetVal('pwd-old').trim(); let n = safeGetVal('pwd-new').trim(); let r = safeGetVal('pwd-renew').trim();
    if(usersDB[currentUser] !== o) return alert("Mật khẩu hiện tại không đúng!"); 
    if(n === "" || n !== r) return alert("Mật khẩu mới không hợp lệ hoặc không khớp!");
    usersDB[currentUser] = n; saveDataLocally(); alert("Đổi mật khẩu thành công!");
    safeSetVal('pwd-old', ''); safeSetVal('pwd-new', ''); safeSetVal('pwd-renew', '');
}

// ================= ai DÙNG DÀNH CHO ADMIN ================= //

function openManageUsersPage() {
    if(currentUser !== 'admin') return alert("CẢNH BÁO BẢO MẬT: Chỉ Admin mới có quyền truy cập!");
    hideAllPages();
    let page = document.getElementById('page-manage-users');
    if(page) page.style.display = 'block';
    renderUsersList();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderUsersList() {
    let tbody = document.getElementById('admin-users-list');
    if(!tbody) return;
    
    let html = "";
    for (let username in usersDB) {
        if (username === 'admin') continue; 
        
        let p = userProfiles[username] || {};
        let fname = p.fullname || "<i style='color:#bdc3c7'>Chưa cập nhật</i>";
        let phone = p.phone || "<i style='color:#bdc3c7'>Chưa cập nhật</i>";
        let address = p.address || "<i style='color:#bdc3c7'>Chưa cập nhật</i>";
        
        html += `
            <tr>
                <td style="font-weight: bold; color: #2980b9;">${username}</td>
                <td>${fname}</td>
                <td>${phone}</td>
                <td>${address}</td>
                <td style="text-align: center;">
                    <button onclick="deleteUserAccount('${username}')" style="background: #e74c3c; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer; font-weight: bold; font-size: 13px;"><i class="fas fa-trash-alt"></i> Xóa</button>
                </td>
            </tr>
        `;
    }
    
    if(html === "") html = "<tr><td colspan='5' style='text-align:center; padding: 30px; color: #888;'>Chưa có khách hàng nào đăng ký hệ thống.</td></tr>";
    tbody.innerHTML = html;
}

function deleteUserAccount(username) {
    if(currentUser !== 'admin') return;
    if(confirm(`CẢNH BÁO: Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản "${username}" không?\nHành động này không thể hoàn tác!`)) {
        delete usersDB[username]; delete userProfiles[username]; delete allCarts[username];
        saveDataLocally(); renderUsersList(); updateAdminStats(); 
        alert(`Đã xóa tài khoản ${username} thành công!`);
    }
}

// ================= LỌC VÀ HIỂN THỊ SP ================= //
function applyFilters() {
    let search = safeGetVal('searchInput').toLowerCase();
    let selectedBrands = Array.from(document.querySelectorAll('.filter-brand:checked')).map(el => el.value);
    let priceRadio = document.querySelector('.filter-price:checked');
    let priceRange = priceRadio ? priceRadio.value : "all";

    let filtered = allProducts.filter(p => {
        let matchName = p.name.toLowerCase().includes(search);
        let matchBrand = selectedBrands.length === 0 || selectedBrands.includes(p.brand);
        let discount = p.discount || 0;
        let finalPrice = p.price * (1 - discount/100);
        let matchPrice = (priceRange === "all") || (priceRange === "under15" && finalPrice < 15000000) || (priceRange === "over15" && finalPrice >= 15000000);
        return matchName && matchBrand && matchPrice;
    });
    renderProducts(filtered.slice().reverse()); 
}

function renderProducts(productsArray) {
    let grid = document.getElementById('productGrid');
    if(!grid) return;
    grid.innerHTML = ""; 

    if(productsArray.length === 0) { grid.innerHTML = "<p style='grid-column: 1/-1; text-align:center;'>Không tìm thấy sản phẩm nào.</p>"; return; }

    productsArray.forEach(p => {
        let discount = p.discount || 0;
        let finalPrice = p.price * (1 - discount/100);
        
        let formattedFinal = finalPrice.toLocaleString('vi-VN') + '₫';
        let formattedOld = discount > 0 ? `<span class="old-price">${p.price.toLocaleString('vi-VN')}₫</span>` : '';
        let badgeHtml = discount > 0 ? `<div class="discount-badge">-${discount}%</div>` : '';

        let adminBtns = currentUser === 'admin' ? `
            <div style="display: flex; gap: 10px; margin-top: 10px;">
                <button onclick="openEditPage('${p.id}'); event.stopPropagation();" style="flex:1; background:#f39c12; color:white; border:none; padding:8px; border-radius:3px; cursor:pointer;">Sửa</button>
                <button onclick="deleteProduct('${p.id}'); event.stopPropagation();" style="flex:1; background:#e74c3c; color:white; border:none; padding:8px; border-radius:3px; cursor:pointer;">Xóa</button>
            </div>
        ` : "";

        let card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            ${badgeHtml}
            <img src="${p.img}" alt="${p.name}">
            <div class="product-info">
                <div class="item-text">
                    <h3>${p.name}</h3>
                    <p class="price">${formattedOld}${formattedFinal}</p>
                </div>
                <button class="btn-detail" onclick="viewDetail('${p.id}')">Xem chi tiết</button>
                ${adminBtns}
            </div>
        `;
        grid.appendChild(card);
    });
}

// ================= ADMIN: THÊM, SỬA TỪNG SP ================= //
function compressImage(file, callback) {
    let reader = new FileReader();
    reader.onload = function(event) {
        let img = new Image();
        img.onload = function() {
            let canvas = document.createElement('canvas'); let ctx = canvas.getContext('2d');
            let MAX_WIDTH = 800; let MAX_HEIGHT = 800; let width = img.width; let height = img.height;
            if (width > height) { if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; } } 
            else { if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; } }
            canvas.width = width; canvas.height = height; ctx.drawImage(img, 0, 0, width, height);
            callback(canvas.toDataURL('image/jpeg', 0.7));
        }
        img.src = event.target.result;
    }
    reader.readAsDataURL(file);
}

function encodeMainImage(input, targetBaseId, targetPreviewId) {
    let file = input.files[0]; if(!file) return;
    compressImage(file, function(compressedData) {
        safeSetVal(targetBaseId, compressedData);
        let preview = document.getElementById(targetPreviewId);
        if(preview) { preview.src = compressedData; preview.style.display = 'block'; }
    });
}

function encodeRowImage(input) {
    let file = input.files[0]; if(!file) return;
    compressImage(file, function(compressedData) {
        let row = input.closest('.dynamic-row');
        if(row) {
            let val = row.querySelector('.row-img-val'); let preview = row.querySelector('.row-img-preview');
            if(val) val.value = compressedData; if(preview) { preview.src = compressedData; preview.style.display = 'block'; }
        }
    });
}

function addColorRow(type, name='', price='', img='') {
    let container = document.getElementById(type + '-color-container'); if(!container) return;
    let row = document.createElement('div'); row.className = `dynamic-row color-row-${type}`;
    row.style.cssText = "display:flex; gap:10px; margin-bottom:10px; background:#f1f2f6; padding:15px; border-radius:8px; align-items:center; border: 1px solid #ddd;";
    
    let safeName = name && name !== 'undefined' ? name : ''; let safePrice = price && price !== 'undefined' ? price : ''; let safeImg = img && img !== 'undefined' ? img : '';

    row.innerHTML = `
        <div style="flex: 2; display: flex; flex-direction: column; gap: 5px;">
            <input type="text" class="c-name admin-input" placeholder="Tên màu (VD: Đen)" value="${safeName}" style="margin:0; padding:8px;">
            <input type="number" class="c-price admin-input" placeholder="Giá cộng thêm (VD: 500000)" value="${safePrice}" style="margin:0; padding:8px;">
        </div>
        <div style="flex: 2; display: flex; flex-direction: column; gap: 5px; text-align: center;">
            <input type="file" accept="image/*" onchange="encodeRowImage(this)" style="font-size: 11px;">
            <input type="hidden" class="row-img-val c-img" value="${safeImg}">
            <img class="row-img-preview" src="${safeImg}" style="height: 50px; width: 50px; object-fit: contain; margin: 0 auto; display: ${safeImg ? 'block' : 'none'}; background: #fff; border: 1px solid #ddd; border-radius: 5px;">
        </div>
        <button type="button" onclick="this.parentElement.remove()" style="background: #e74c3c; color: white; border: none; padding: 10px 15px; border-radius: 5px; cursor: pointer; font-weight:bold;">Xóa</button>
    `;
    container.appendChild(row);
}

function addStorageRow(type, name='', price='') {
    let container = document.getElementById(type + '-storage-container'); if(!container) return;
    let row = document.createElement('div'); row.className = `dynamic-row storage-row-${type}`;
    row.style.cssText = "display:flex; gap:10px; margin-bottom:10px; background:#fef9e7; padding:15px; border-radius:8px; align-items:center; border: 1px solid #f9e79f;";
    let safeName = name && name !== 'undefined' ? name : ''; let safePrice = price && price !== 'undefined' ? price : '';

    row.innerHTML = `
        <input type="text" class="s-name admin-input" placeholder="Dung lượng (VD: 256GB)" value="${safeName}" style="flex: 1; margin:0; padding:8px;">
        <input type="number" class="s-price admin-input" placeholder="Giá cộng thêm" value="${safePrice}" style="flex: 1; margin:0; padding:8px;">
        <button type="button" onclick="this.parentElement.remove()" style="background: #e74c3c; color: white; border: none; padding: 10px 15px; border-radius: 5px; cursor: pointer; font-weight:bold;">Xóa</button>
    `;
    container.appendChild(row);
}

function extractDynamicData(type, mainImg) {
    let colors = [];
    document.querySelectorAll(`.color-row-${type}`).forEach(row => {
        let nEl = row.querySelector('.c-name'); let pEl = row.querySelector('.c-price'); let iEl = row.querySelector('.c-img');
        let n = nEl ? nEl.value.trim() : ""; let p = pEl ? parseInt(pEl.value) : 0; let i = (iEl && iEl.value) ? iEl.value : mainImg;
        if(n) colors.push({ name: n, priceOffset: isNaN(p)?0:p, img: i });
    });
    if(colors.length === 0) colors.push({ name: "Mặc định", priceOffset: 0, img: mainImg });

    let storage = [];
    document.querySelectorAll(`.storage-row-${type}`).forEach(row => {
        let nEl = row.querySelector('.s-name'); let pEl = row.querySelector('.s-price');
        let n = nEl ? nEl.value.trim() : ""; let p = pEl ? parseInt(pEl.value) : 0;
        if(n) storage.push({ name: n, priceOffset: isNaN(p)?0:p });
    });
    if(storage.length === 0) storage.push({ name: "Mặc định", priceOffset: 0 });

    return { colors, storage };
}

function openAddPage() {
    if(currentUser !== 'admin') return alert("CẢNH BÁO BẢO MẬT: Bạn không có quyền quản trị để thực hiện thao tác này!");
    hideAllPages();
    let pAdd = document.getElementById('page-add-product');
    if(pAdd) pAdd.style.display = 'block';

    let c = document.getElementById('new-color-container'); let s = document.getElementById('new-storage-container');
    if(c) c.innerHTML = ''; if(s) s.innerHTML = '';
    addColorRow('new'); addStorageRow('new');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Thay thế toàn bộ hàm addProduct() cũ bằng hàm async này:

async function addProduct() {
    if(currentUser !== 'admin') return alert("LỖI: Quyền truy cập bị từ chối!");
    
    try {
        let name = safeGetVal('new-name').trim();
        let price = parseInt(safeGetVal('new-price'));
        let discount = parseInt(safeGetVal('new-discount')) || 0;
        let img = safeGetVal('new-img-base64');
        let brand = safeGetVal('new-brand', 'apple');
        let desc = safeGetVal('new-desc');

        if(!name || isNaN(price) || !img) { alert("BẮT BUỘC: Bạn phải nhập đủ Tên, Giá gốc và CHỌN ẢNH CHÍNH!"); return; }

        let { colors, storage } = extractDynamicData('new', img);

        // 1. ĐÓNG GÓI DỮ LIỆU ĐÚNG VỚI MODEL C# .NET
        const newProductData = { 
            name: name,
            basePrice: price,
            discount: discount,
            brand: brand,
            description: desc,
            mainImage: img,
            // Đổi tên biến (name -> colorName, priceOffset -> priceOffset) để C# hiểu được
            colors: colors.map(c => ({ colorName: c.name, priceOffset: c.priceOffset, colorImage: c.img })),
            storages: storage.map(s => ({ storageName: s.name, priceOffset: s.priceOffset }))
        };

        // 2. BẮN API LƯU VÀO MYSQL
        let response = await fetch('http://localhost:5218/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newProductData)
        });

        if (response.ok) {
            alert("✅ Thêm sản phẩm vào Cơ sở dữ liệu thành công!");
            
            
            await fetchProductsFromAPI();
            
            safeSetVal('searchInput', ''); document.querySelectorAll('.filter-brand').forEach(cb => cb.checked = false);
            let allPriceRadio = document.querySelector('.filter-price[value="all"]'); if (allPriceRadio) allPriceRadio.checked = true;

            safeSetVal('new-name', ''); safeSetVal('new-price', ''); safeSetVal('new-discount', '0'); safeSetVal('new-desc', '');
            safeSetVal('new-img-file', ''); safeSetVal('new-img-base64', '');
            let preview = document.getElementById('new-img-preview'); if(preview) preview.style.display = 'none';
            
            goHome(); checkAdminState();
        } else {
            alert("🚨 Máy chủ Backend từ chối lưu dữ liệu!");
        }
    } catch (err) { alert("Lỗi kết nối Backend: " + err.message); }
}

function openEditPage(id) {
    if(currentUser !== 'admin') return alert("CẢNH BÁO BẢO MẬT: Chức năng này chỉ dành cho Admin!");
    
    let p = allProducts.find(x => x.id == id);
    if(!p) return;

    hideAllPages();
    let pEdit = document.getElementById('page-edit-product');
    if(pEdit) pEdit.style.display = 'block';

    safeSetVal('edit-id', p.id); safeSetVal('edit-name', p.name); safeSetVal('edit-price', p.price); safeSetVal('edit-discount', p.discount || 0); safeSetVal('edit-brand', p.brand);
    safeSetVal('edit-desc', p.desc || ""); safeSetVal('edit-img-base64', p.img); safeSetVal('edit-img-file', '');
    
    let preview = document.getElementById('edit-img-preview');
    if(preview) { preview.src = image/ip15-xam.jpg; preview.style.display = 'block'; }

    let cContainer = document.getElementById('edit-color-container');
    if(cContainer) cContainer.innerHTML = '';
    let safeColors = sanitizeColors(p.colors, p.img);
    safeColors.forEach(c => addColorRow('edit', c.name, c.priceOffset, c.img));

    let sContainer = document.getElementById('edit-storage-container');
    if(sContainer) sContainer.innerHTML = '';
    let safeStorage = sanitizeStorage(p.storage);
    safeStorage.forEach(s => addStorageRow('edit', s.name, s.priceOffset));

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function saveEditProduct() {
    if(currentUser !== 'admin') return alert("LỖI: Quyền truy cập bị từ chối!");

    try {
        let id = safeGetVal('edit-id');
        let pIndex = allProducts.findIndex(x => x.id == id);
        
        if(pIndex !== -1) {
            let name = safeGetVal('edit-name').trim();
            let price = parseInt(safeGetVal('edit-price'));
            let discount = parseInt(safeGetVal('edit-discount')) || 0;
            let img = safeGetVal('edit-img-base64');

            if(!name || isNaN(price) || !img) { alert("BẮT BUỘC: Bạn phải nhập đủ Tên, Giá gốc và ẢNH ĐẠI DIỆN!"); return; }

            let oldProductData = JSON.parse(JSON.stringify(allProducts[pIndex]));

            allProducts[pIndex].name = name; allProducts[pIndex].price = price; allProducts[pIndex].discount = discount;
            allProducts[pIndex].brand = safeGetVal('edit-brand', 'apple');
            allProducts[pIndex].desc = safeGetVal('edit-desc'); allProducts[pIndex].img = img;

            let { colors, storage } = extractDynamicData('edit', img);
            allProducts[pIndex].colors = colors; allProducts[pIndex].storage = storage;

            if(!saveDataLocally()) { allProducts[pIndex] = oldProductData; return; }

            alert("Cập nhật thông tin thành công!"); goHome(); applyFilters(); checkAdminState();
        }
    } catch (err) { alert("Có lỗi xảy ra: " + err.message); }
}

async function deleteProduct(id) {
    if(currentUser !== 'admin') return alert("LỖI BẢO MẬT: Bạn không thể xóa sản phẩm!");
    
    if(confirm("Xác nhận xóa vĩnh viễn sản phẩm này khỏi hệ thống?")) {
        try {
            // Gửi lệnh DELETE thẳng xuống C#
            let response = await fetch(`http://localhost:5218/api/products/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                alert("Đã xóa sản phẩm khỏi MySQL!");
                // Gọi API tải lại danh sách
                await fetchProductsFromAPI(); 
                checkAdminState();
            } else {
                alert("Từ chối xóa! Vui lòng kiểm tra lại.");
            }
        } catch (error) {
            alert("Lỗi kết nối tới Backend: " + error.message);
        }
    }
}

// ================= TRANG CHI TIẾT SẢN PHẨM ================= //

let currentViewedProduct = { data: null, colorOptions: [], storageOptions: [], priceNum: 0, priceStr: "", cName: "", sName: "", currentImg: "" };

function viewDetail(id) {
    let p = allProducts.find(x => x.id == id);
    if(!p) return;

    hideAllPages();
    let pDetail = document.getElementById('product-detail-page');
    if(pDetail) pDetail.style.display = 'block';

    let tTitle = document.getElementById('page-detail-title'); let tDesc = document.getElementById('page-detail-desc');
    if(tTitle) tTitle.innerText = p.name; if(tDesc) tDesc.innerText = p.desc || "Chưa có mô tả chi tiết.";
    
    currentViewedProduct.data = p;
    currentViewedProduct.colorOptions = sanitizeColors(p.colors, p.img);
    currentViewedProduct.storageOptions = sanitizeStorage(p.storage);

    let cList = document.getElementById('detail-color-list');
    if(cList) cList.innerHTML = currentViewedProduct.colorOptions.map((c, i) => `
        <label class="custom-radio"><input type="radio" name="product-color" value="${i}" ${i===0 ? 'checked' : ''} onchange="updateVariantDetails()"><span>${c.name}</span></label>
    `).join('');

    let sList = document.getElementById('detail-storage-list');
    if(sList) sList.innerHTML = currentViewedProduct.storageOptions.map((s, i) => `
        <label class="custom-radio"><input type="radio" name="product-storage" value="${i}" ${i===0 ? 'checked' : ''} onchange="updateVariantDetails()"><span>${s.name}</span></label>
    `).join('');

    updateVariantDetails(); renderReviews(p.name); renderRelatedProducts(p.id);

    let revCont = document.getElementById('review-form-container'); let revWarn = document.getElementById('review-warning');
    let hasPurchased = false;
    
    if (currentUser && currentUser !== 'admin') {
        hasPurchased = myOrders.some(o => o.user === currentUser && o.status !== 'cancelled' && o.items.some(i => i.baseName === p.name));
    }

    if (hasPurchased) {
        if(revCont) revCont.style.display = 'block'; 
        if(revWarn) revWarn.style.display = 'none';
    } else {
        if(revCont) revCont.style.display = 'none'; 
        if(revWarn) revWarn.style.display = 'block';
        
        if (!currentUser) {
            if(revWarn) revWarn.innerHTML = "<i class='fas fa-info-circle'></i> Vui lòng đăng nhập và mua hàng để được đánh giá.";
        } else if (currentUser === 'admin') {
            if(revWarn) revWarn.innerHTML = "<i class='fas fa-info-circle'></i> Admin không thể đánh giá sản phẩm.";
        } else {
            if(revWarn) revWarn.innerHTML = "<i class='fas fa-info-circle'></i> Bạn cần mua sản phẩm này để có thể viết đánh giá.";
        }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateVariantDetails() {
    let p = currentViewedProduct.data; if(!p) return;
    let colorRadio = document.querySelector('input[name="product-color"]:checked');
    let storageRadio = document.querySelector('input[name="product-storage"]:checked');
    
    let colorIdx = colorRadio ? colorRadio.value : 0; let storageIdx = storageRadio ? storageRadio.value : 0;
    let selectedColor = currentViewedProduct.colorOptions[colorIdx]; let selectedStorage = currentViewedProduct.storageOptions[storageIdx];

    let baseTotal = p.price + selectedColor.priceOffset + selectedStorage.priceOffset;
    let discount = p.discount || 0;
    let newPrice = baseTotal * (1 - discount/100);
    
    let newImg = selectedColor.img || p.img;

    let pImg = document.getElementById('page-detail-img'); let pPrice = document.getElementById('page-detail-price');
    if(pImg) pImg.src = newImg; 
    
    if(pPrice) {
        if(discount > 0) {
            pPrice.innerHTML = `<span style="text-decoration: line-through; color: #95a5a6; font-size: 20px; margin-right: 15px; font-weight: normal;">${baseTotal.toLocaleString('vi-VN')}₫</span>${newPrice.toLocaleString('vi-VN')}₫`;
        } else {
            pPrice.innerText = newPrice.toLocaleString('vi-VN') + '₫';
        }
    }

    currentViewedProduct.cName = selectedColor.name; currentViewedProduct.sName = selectedStorage.name;
    currentViewedProduct.priceNum = newPrice; currentViewedProduct.priceStr = newPrice.toLocaleString('vi-VN') + '₫';
    currentViewedProduct.currentImg = newImg;
}

function renderRelatedProducts(currentId) {
    let relatedGrid = document.getElementById('relatedProductsGrid');
    if(!relatedGrid) return;
    relatedGrid.innerHTML = "";
    
    let related = allProducts.filter(p => p.id != currentId).slice(0, 4);
    if(related.length === 0) { relatedGrid.innerHTML = "<p style='color:#888;'>Không có sản phẩm nào khác.</p>"; return; }
    
    related.forEach(p => {
        let discount = p.discount || 0;
        let finalPrice = p.price * (1 - discount/100);
        let formattedFinal = finalPrice.toLocaleString('vi-VN') + '₫';
        let formattedOld = discount > 0 ? `<span class="old-price">${p.price.toLocaleString('vi-VN')}₫</span>` : '';
        let badgeHtml = discount > 0 ? `<div class="discount-badge">-${discount}%</div>` : '';

        let card = document.createElement('div'); card.className = 'product-card';
        card.innerHTML = `
            ${badgeHtml}
            <img src="${p.img}" alt="${p.name}">
            <div class="product-info">
                <div class="item-text">
                    <h3>${p.name}</h3>
                    <p class="price">${formattedOld}${formattedFinal}</p>
                </div>
                <button class="btn-detail" onclick="viewDetail('${p.id}')">Xem chi tiết</button>
            </div>
        `;
        relatedGrid.appendChild(card);
    });
}

// ================= GIỎ HÀNG VÀ ĐƠN HÀNG================= //

function openCart() {
    if (!currentUser) { alert("Vui lòng đăng nhập!"); openLoginPage(); return; }
    if(currentUser === 'admin') return alert("Admin không có giỏ hàng, hãy vào phần Quản Lý Đơn Hàng!");
    let profile = userProfiles[currentUser];
    if(profile) { safeSetVal('customer-name', profile.fullname || ""); safeSetVal('customer-phone', profile.phone || ""); safeSetVal('customer-address', profile.address || ""); }
    
    hideAllPages();
    let pCart = document.getElementById('page-cart-orders');
    if(pCart) pCart.style.display = 'block';
    
    switchCartTab('cart');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openAdminOrders() {
    if(currentUser !== 'admin') return;
    
    hideAllPages();
    let pCart = document.getElementById('page-cart-orders');
    if(pCart) pCart.style.display = 'block';
    
    document.getElementById('tab-cart').style.display = 'none';
    document.getElementById('tab-orders').style.display = 'block';
    document.getElementById('cart-header').style.display = 'none';
    document.getElementById('admin-order-title').style.display = 'block';
    
    renderOrders(true); 
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchCartTab(tab) {
    document.getElementById('cart-header').style.display = 'flex';
    document.getElementById('admin-order-title').style.display = 'none';

    let tCart = document.getElementById('tab-cart'), tOrders = document.getElementById('tab-orders');
    let btnCart = document.getElementById('btn-tab-cart'), btnOrders = document.getElementById('btn-tab-orders');

    if (tab === 'cart') {
        if(tCart) tCart.style.display = 'block'; if(tOrders) tOrders.style.display = 'none';
        if(btnCart) { btnCart.style.background = '#3498db'; btnCart.style.color = 'white'; }
        if(btnOrders) { btnOrders.style.background = '#f1f1f1'; btnOrders.style.color = '#333'; }
    } else {
        if(tCart) tCart.style.display = 'none'; if(tOrders) tOrders.style.display = 'block';
        if(btnOrders) { btnOrders.style.background = '#3498db'; btnOrders.style.color = 'white'; }
        if(btnCart) { btnCart.style.background = '#f1f1f1'; btnCart.style.color = '#333'; }
        renderOrders(false);
    }
}

function addToCart() {
    if (!currentUser) { alert("Bạn cần đăng nhập để mua hàng!"); openLoginPage(); return; }
    if (currentUser === 'admin') { alert("Admin không được mua hàng!"); return; }
    let variantName = `${currentViewedProduct.data.name} - ${currentViewedProduct.cName} - ${currentViewedProduct.sName}`;
    let exist = cart.find(i => i.variantName === variantName);
    
    if (exist) exist.quantity++; 
    else cart.push({ baseName: currentViewedProduct.data.name, variantName: variantName, priceString: currentViewedProduct.priceStr, priceNum: currentViewedProduct.priceNum, img: currentViewedProduct.currentImg, quantity: 1 });
    
    saveDataLocally(); updateCartUI(); alert(`Đã thêm ${variantName} vào giỏ hàng!`); 
}

function changeQuantity(idx, amount) {
    if (cart[idx]) {
        cart[idx].quantity += amount;
        if (cart[idx].quantity <= 0) cart.splice(idx, 1);
        saveDataLocally(); 
        updateCartUI();
    }
}

function updateCartUI() {
    let countEl = document.getElementById('cart-count');
    if(countEl) countEl.innerText = cart.reduce((s, i) => s + i.quantity, 0);
    let itemsDiv = document.getElementById('cart-items'), totalEl = document.getElementById('cart-total');
    if(!itemsDiv || !totalEl) return;

    if (cart.length === 0) { itemsDiv.innerHTML = "Giỏ hàng trống."; totalEl.innerText = "0₫"; return; }
    
    let html = "", total = 0;
    cart.forEach((i, idx) => {
        total += i.priceNum * i.quantity;
        html += `<div style="display:flex; justify-content:space-between; align-items: center; border-bottom:1px dashed #ccc; padding:15px 0;">
                    <div style="display:flex; gap:15px; align-items:center;">
                        <img src="${i.img}" style="width:60px; height:60px; object-fit:contain; border:1px solid #eee; border-radius:5px;">
                        <div>
                            <h4 style="font-size:16px; margin-bottom:5px;">${i.variantName}</h4>
                            <p style="color:#e74c3c; font-weight:bold;">${i.priceString}</p>
                            <div class="qty-control">
                                <button class="qty-btn" onclick="changeQuantity(${idx}, -1)">-</button>
                                <input type="text" class="qty-input" value="${i.quantity}" readonly>
                                <button class="qty-btn" onclick="changeQuantity(${idx}, 1)">+</button>
                            </div>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <p style="font-weight:bold; color:#2c3e50; margin-bottom:10px;">Thành tiền: ${(i.priceNum * i.quantity).toLocaleString('vi-VN')}₫</p>
                        <button onclick="removeFromCart(${idx})" style="background:#e74c3c; color:white; border:none; padding:5px 10px; border-radius:3px; cursor:pointer;"><i class="fas fa-trash"></i> Xóa</button>
                    </div>
                 </div>`;
    });
    itemsDiv.innerHTML = html; totalEl.innerText = total.toLocaleString('vi-VN') + "₫";
}

function removeFromCart(idx) { cart.splice(idx, 1); saveDataLocally(); updateCartUI(); }

function processPayment() {
    if (!currentUser) return alert("Vui lòng đăng nhập!"); if (cart.length === 0) return alert("Giỏ hàng trống!");
    let name = safeGetVal('customer-name'), add = safeGetVal('customer-address'), phone = safeGetVal('customer-phone');
    if (!name || !add || !phone) return alert("Nhập đủ thông tin giao hàng!");

    myOrders.push({ id: "ORD" + Date.now(), user: currentUser, customerName: name, phone: phone, address: add, items: [...cart], total: document.getElementById('cart-total').innerText, status: "pending", date: new Date().toLocaleString('vi-VN') });
    cart.forEach(i => { if (!purchasedProducts.includes(i.baseName)) purchasedProducts.push(i.baseName); });
    
    alert("ĐẶT HÀNG THÀNH CÔNG! Đơn hàng của bạn đã được ghi nhận.");
    cart = []; saveDataLocally(); updateCartUI(); checkAdminState(); switchCartTab('orders');
}

function renderOrders(isAdmin = false) {
    let list = document.getElementById('orders-list');
    if(!list) return;
    let ordersToShow = isAdmin ? myOrders : myOrders.filter(o => o.user === currentUser);
    if (ordersToShow.length === 0) { list.innerHTML = "<p style='text-align:center; color:#888; margin-top: 20px;'>Chưa có đơn hàng nào.</p>"; return; }

    ordersToShow = ordersToShow.slice().reverse();
    
    list.innerHTML = ordersToShow.map(order => {
        let isPending = order.status === "pending"; let isApproved = order.status === "approved";
        let statusColor = isPending ? "#f39c12" : (isApproved ? "#27ae60" : "#e74c3c");
        let statusText = isPending ? "Đang chờ xử lý" : (isApproved ? "Đã duyệt & Đang giao" : "Đã hủy");
        let itemsHtml = order.items.map(i => `<div style="font-size: 13px; color: #555; margin-bottom:5px; display:flex; align-items:center; gap:5px;"><img src="${i.img}" style="width:25px; height:25px; object-fit:contain;"><span>${i.variantName} (x${i.quantity})</span></div>`).join("");
        
        let actionBtn = "";
        if (isAdmin) {
            let btnDuyet = isPending ? `<button onclick="changeOrderStatus('${order.id}', 'approved')" style="background:#27ae60; color:white; border:none; padding:8px 12px; border-radius:3px; cursor:pointer; font-weight: bold; flex:1;">Duyệt đơn này</button>` : '';
            let btnHuy = isPending ? `<button onclick="changeOrderStatus('${order.id}', 'cancelled')" style="background:#e74c3c; color:white; border:none; padding:8px 12px; border-radius:3px; cursor:pointer; font-weight: bold; flex:1;">Hủy đơn</button>` : '';
            actionBtn = `<div style="display:flex; gap:10px; margin-top:10px;">${btnDuyet}${btnHuy}</div>`;
        } else {
            actionBtn = isPending ? `<button onclick="changeOrderStatus('${order.id}', 'cancelled')" style="background:#e74c3c; color:white; border:none; padding:8px 12px; border-radius:3px; cursor:pointer; font-weight: bold; margin-top: 10px; width: 100%;">Hủy đơn hàng này</button>` : ``;
        }
        let customerInfo = isAdmin ? `<div style="font-size: 12px; color: #34495e; margin-bottom: 10px; background: #ecf0f1; padding: 8px; border-radius: 5px;"><i class="fas fa-user"></i> Khách hàng: <b>${order.customerName || order.user}</b> - SĐT: ${order.phone} <br><i class="fas fa-map-marker-alt"></i> ${order.address}</div>` : "";

        return `
            <div style="border: 1px solid #ddd; padding: 15px; border-radius: 5px; margin-bottom: 15px; background: #fafafa;">
                <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #eee; padding-bottom: 8px; margin-bottom: 8px;">
                    <strong style="color: #2980b9;">Mã ĐH: ${order.id}</strong><span style="color: ${statusColor}; font-weight: bold; font-size: 13px; background: rgba(0,0,0,0.05); padding: 3px 8px; border-radius: 12px;">${statusText}</span>
                </div>
                ${customerInfo}<div style="font-size: 12px; color: #999; margin-bottom: 10px;"><i class="far fa-clock"></i> Ngày đặt: ${order.date}</div>
                <div style="background: white; padding: 10px; border: 1px dashed #ccc; border-radius: 5px;">${itemsHtml}</div>
                <div style="margin-top: 10px; font-size: 16px; font-weight: bold; color: #e74c3c; text-align: right;">Tổng thanh toán: ${order.total}</div>
                ${actionBtn}
            </div>`;
    }).join("");
}

function changeOrderStatus(orderId, newStatus) {
    if(currentUser !== 'admin' && newStatus === 'approved') return alert("Lỗi phân quyền!");
    let msg = newStatus === 'approved' ? "Bạn muốn duyệt đơn hàng này?" : "Bạn chắc chắn muốn hủy đơn hàng này?";
    if(confirm(msg)) {
        let orderIndex = myOrders.findIndex(o => o.id === orderId);
        if(orderIndex !== -1) {
            myOrders[orderIndex].status = newStatus; saveDataLocally(); renderOrders(currentUser === 'admin'); checkAdminState();
        }
    }
}

// ================= ĐÁNH GIÁ SẢN PHẨM & AI VỚI TÍNH NĂNG ADMIN PHẢN HỒI TRỰC TIẾP ================= //

function renderReviews(productName) {
    let list = document.getElementById('reviews-list'); if(!list) return;
    if (!reviewsData[productName] || reviewsData[productName].length === 0) { list.innerHTML = "<p style='color: #888;'>Chưa có đánh giá nào.</p>"; return; }
    
    list.innerHTML = reviewsData[productName].map((rev, index) => {
        let adminBtns = "";
        let inlineReplyForm = "";
        let hasReply = rev.adminReply && rev.adminReply.trim() !== ""; // Kiểm tra xem Admin đã trả lời chưa

        if (currentUser === 'admin') {
            
            let replyBtnText = hasReply ? '<i class="fas fa-edit"></i> Sửa phản hồi' : '<i class="fas fa-reply"></i> Trả lời';
            
            
            let deleteReplyBtn = hasReply ? `<button onclick="deleteAdminReply('${productName}', ${index})" style="background:#f39c12; color:white; border:none; padding:4px 10px; border-radius:3px; cursor:pointer; font-size: 12px; margin-right: 5px;"><i class="fas fa-eraser"></i> Xóa phản hồi</button>` : '';

            // Cụm nút thao tác của Admin
            adminBtns = `
                <div style="float: right; display: flex; align-items: center;">
                    ${deleteReplyBtn}
                    <button onclick="toggleReplyForm(${index})" style="background:#3498db; color:white; border:none; padding:4px 10px; border-radius:3px; cursor:pointer; font-size: 12px; margin-right: 5px;">${replyBtnText}</button>
                    <button onclick="deleteReview('${productName}', ${index})" style="background:#e74c3c; color:white; border:none; padding:4px 10px; border-radius:3px; cursor:pointer; font-size: 12px;"><i class="fas fa-trash"></i> Xóa đánh giá</button>
                </div>
            `;

            
            let currentReply = rev.adminReply || "";
            inlineReplyForm = `
                <div id="reply-form-${index}" style="display: none; margin-top: 15px; padding: 15px; background: #fff; border: 1px solid #ddd; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.05); clear: both;">
                    <div style="font-weight:bold; margin-bottom:8px; color:#2980b9;"><i class="fas fa-pen"></i> Soạn phản hồi của Shop:</div>
                    <textarea id="reply-text-${index}" class="admin-input" rows="3" placeholder="Nhập câu trả lời...">${currentReply}</textarea>
                    <div style="text-align: right; margin-top: 10px;">
                        <button onclick="toggleReplyForm(${index})" style="background: #95a5a6; color: white; border: none; padding: 6px 15px; border-radius: 3px; cursor: pointer; margin-right: 10px; font-weight: bold;">Hủy</button>
                        <button onclick="submitInlineReply('${productName}', ${index})" style="background: #27ae60; color: white; border: none; padding: 6px 15px; border-radius: 3px; cursor: pointer; font-weight: bold;"><i class="fas fa-paper-plane"></i> Gửi phản hồi</button>
                    </div>
                </div>
            `;
        }

        let adminReplyHtml = "";
        if (hasReply) {
            adminReplyHtml = `
                <div style="background: #eaf2f8; border-left: 4px solid #3498db; padding: 12px; margin-top: 12px; border-radius: 4px; clear: both;">
                    <div style="font-weight: bold; color: #2980b9; font-size: 13px; margin-bottom: 5px;"><i class="fas fa-headset"></i> Quản trị viên phản hồi:</div>
                    <div style="font-size: 13px; color: #333; line-height: 1.5;">${rev.adminReply}</div>
                </div>
            `;
        }

        return `
            <div style="background: #f1f2f6; padding: 15px; margin-bottom: 12px; border-radius: 5px; border: 1px solid #e0e0e0; overflow: hidden;">
                ${adminBtns}
                <div style="font-weight: bold; color: #2c3e50; font-size: 15px; margin-bottom: 5px;"><i class="fas fa-user-circle"></i> ${rev.author}</div>
                <div style="margin: 5px 0;">${"⭐".repeat(rev.rating)}</div>
                <div style="color: #444; line-height: 1.4; margin-top: 5px;">${rev.text}</div>
                ${adminReplyHtml}
                ${inlineReplyForm}
            </div>
        `;
    }).join("");
}

function toggleReplyForm(index) {
    let form = document.getElementById('reply-form-' + index);
    if(form) {
        form.style.display = form.style.display === 'none' ? 'block' : 'none';
    }
}

// Lưu phản hồi trực tiếp từ khung nhập liệu
function submitInlineReply(pName, index) {
    let textEl = document.getElementById('reply-text-' + index);
    if(textEl) {
        let newText = textEl.value.trim();
        if (newText === "") return alert("Vui lòng nhập nội dung phản hồi!"); // Ngăn gửi nội dung rỗng
        reviewsData[pName][index].adminReply = newText;
        saveDataLocally();
        renderReviews(pName); 
    }
}

// Hàm XÓA RIÊNG phản hồi của Admin
function deleteAdminReply(pName, index) {
    if (currentUser !== 'admin') return;
    if (confirm("Xác nhận gỡ bỏ phản hồi của Shop?")) {
        reviewsData[pName][index].adminReply = ""; 
        saveDataLocally();
        renderReviews(pName); 
    }
}

function submitReview() {
    if (!currentUser) return alert("Vui lòng đăng nhập để đánh giá!");
    if (currentUser === 'admin') return alert("Admin không thể tham gia đánh giá!");

    let text = safeGetVal('review-text').trim(); if (text === "") return alert("Nhập nội dung đánh giá!");
    let pName = currentViewedProduct.data.name; 
    
    if (!reviewsData[pName]) reviewsData[pName] = [];
    reviewsData[pName].push({ author: (userProfiles[currentUser]?.fullname || currentUser), rating: parseInt(safeGetVal('review-rating')), text: text, adminReply: "" });
    saveDataLocally(); safeSetVal('review-text', ''); renderReviews(pName);
}

function deleteReview(pName, index) { 
    if(currentUser !== 'admin') return; 
    if(confirm("Xác nhận xóa vĩnh viễn đánh giá này?")) { 
        reviewsData[pName].splice(index, 1); saveDataLocally(); renderReviews(pName); 
    } 
}

// ================= AI STATS ================= //
async function openAIStats() {
    if(currentUser !== 'admin') return alert("Lỗi phân quyền!");
    
    let total = 0, p = 0, n = 0, u = 0, negList = [];
    let allReviewsText = []; // Mảng chứa text gửi cho Gemini

    // 1. Dùng logic cũ để đếm % và lấy danh sách khách hàng tiêu cực
    const pW = ['tuyệt', 'tốt', 'ngon', 'đẹp', 'mượt', 'ok', 'nhanh', 'hài lòng', 'xuất sắc', 'đỉnh'];
    const nW = ['tệ', 'chán', 'kém', 'lag', 'lỗi', 'đắt', 'nóng', 'chậm', 'thất vọng', 'hỏng', 'dở', 'pin'];

    for (let pName in reviewsData) {
        reviewsData[pName].forEach(rev => {
            total++; 
            let t = rev.text.toLowerCase();
            let pS = pW.filter(w => t.includes(w)).length; 
            let nS = nW.filter(w => t.includes(w)).length;

            // Tính điểm Tích cực / Tiêu cực / Trung lập
            if (rev.rating >= 4 || (pS > nS && rev.rating >= 3)) p++; 
            else if (rev.rating <= 2 || nS > pS) { 
                n++; 
                negList.push(`<b>${pName}</b> - <i>${rev.author}</i>: "${rev.text}"`); 
            }
            else u++;

            allReviewsText.push(`Sản phẩm ${pName} - Khách ${rev.author} đánh giá ${rev.rating} sao: "${rev.text}"`);
        });
    }

    let db = document.getElementById('ai-dashboard'); if(!db) return;
    
    if (total === 0) { 
        db.innerHTML = "<p style='text-align:center; color:#888;'>Chưa ghi nhận đánh giá nào để phân tích.</p>"; 
        toggleModal('modal-ai-stats');
        return;
    }

    // Tính phần trăm
    let pPct = ((p/total)*100).toFixed(1); 
    let nPct = ((n/total)*100).toFixed(1); 
    let uPct = ((u/total)*100).toFixed(1);

    //VẼ GIAO DIỆN (Hiển thị Khung % và Khung chờ AI)
    db.innerHTML = `
        <div style="display: flex; justify-content: space-between; text-align: center; margin-bottom: 25px;">
            <div style="background: #e8f8f5; padding: 20px 10px; border-radius: 10px; width: 31%; border: 1px solid #a3e4d7;">
                <h3 style="color: #27ae60; font-size: 28px;">${pPct}%</h3>
                <p style="font-size: 14px; color: #27ae60; font-weight:bold;">Tích cực (${p})</p>
            </div>
            <div style="background: #fdedec; padding: 20px 10px; border-radius: 10px; width: 31%; border: 1px solid #f5b7b1;">
                <h3 style="color: #e74c3c; font-size: 28px;">${nPct}%</h3>
                <p style="font-size: 14px; color: #e74c3c; font-weight:bold;">Tiêu cực (${n})</p>
            </div>
            <div style="background: #fef9e7; padding: 20px 10px; border-radius: 10px; width: 31%; border: 1px solid #f9e79f;">
                <h3 style="color: #f39c12; font-size: 28px;">${uPct}%</h3>
                <p style="font-size: 14px; color: #f39c12; font-weight:bold;">Trung lập (${u})</p>
            </div>
        </div>

        <h4 style="color: #8e44ad; margin-bottom: 15px; border-bottom: 2px solid #f4ecf8; padding-bottom: 5px;">
            <i class="fas fa-brain"></i> AI Đề Xuất Chiến Lược Hành Động:
        </h4>
        
        <div id="ai-strategy-content" style="background: #fdfaf6; border: 1px solid #f1c40f; border-left: 5px solid #f39c12; border-radius: 5px; padding: 15px; margin-bottom: 25px;">
            <div style="text-align:center; padding: 15px;">
                <i class="fas fa-spinner fa-spin fa-2x" style="color:#3498db;"></i>
                <p style="margin-top:10px; color:#555; font-size: 14px;">Gemini đang đọc và phân tích dữ liệu... Vui lòng đợi.</p>
            </div>
        </div>

        <h4 style="color: #c0392b; margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 5px;">
            <i class="fas fa-exclamation-triangle"></i> Danh sách Khách hàng cần Hỗ trợ:
        </h4>
        <div style="max-height: 150px; overflow-y: auto; background: #fff; border: 1px solid #ddd; border-radius: 5px; padding: 10px;">
            <ul style="font-size: 13px; color: #444; padding-left: 20px; margin: 0;">
                ${negList.length > 0 ? negList.map(r => `<li style="margin-bottom:8px;">${r}</li>`).join('') : "<li style='list-style: none; color: #27ae60;'><i class='fas fa-check-circle'></i> Tuyệt vời! Không có phản hồi tiêu cực nào.</li>"}
            </ul>
        </div>
    `;

    // Mở popup lên cho người dùng xem % trước
    toggleModal('modal-ai-stats');

    //GỌI GEMINI VÀ ĐIỀN KẾT QUẢ VÀO KHUNG GIỮA
    try {
        let response = await fetch('http://localhost:5218/api/ai/analyze-reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(allReviewsText)
        });

        let strategyDiv = document.getElementById('ai-strategy-content');
        if (response.ok) {
            let aiResult = await response.json();
            
            // Xử lý Markdown: Biến các chữ kẹp giữa dấu ** thành in đậm <b> (Giúp text đẹp hơn)
            let formattedText = aiResult.aiStrategyText.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

            // Đổ text xịn vào khung, xóa mất icon Loading
            if(strategyDiv) {
                strategyDiv.innerHTML = `<div style="white-space: pre-line; line-height: 1.6; color: #333; font-size: 14.5px;">${formattedText}</div>`;
            }
        } else {
            if(strategyDiv) strategyDiv.innerHTML = `<p style="color:red; text-align:center;">🚨 Lỗi: Backend không thể kết nối tới máy chủ AI!</p>`;
        }
    } catch (error) {
        let strategyDiv = document.getElementById('ai-strategy-content');
        if(strategyDiv) strategyDiv.innerHTML = `<p style="color:red; text-align:center;">🚨 Không thể kết nối tới Backend C#.</p>`;
    }
}