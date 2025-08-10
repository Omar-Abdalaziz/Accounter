// متغيرات عامة
let db = null;
let currentUser = null;

// تهيئة قاعدة البيانات
async function initDatabase() {
    try {
        console.log('بدء تهيئة قاعدة البيانات...');
        
        const SQL = await initSqlJs({
            locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
        });
        
        const savedDb = localStorage.getItem('accountingDB');
        if (savedDb) {
            const uInt8Array = new Uint8Array(JSON.parse(savedDb));
            db = new SQL.Database(uInt8Array);
            console.log('تم تحميل قاعدة البيانات المحفوظة');
        } else {
            db = new SQL.Database();
            createTables();
            insertDefaultData();
            saveDatabase();
            console.log('تم إنشاء قاعدة بيانات جديدة');
        }
        
        console.log('تم تهيئة قاعدة البيانات بنجاح');
        return true;
    } catch (error) {
        console.error('خطأ في تهيئة قاعدة البيانات:', error);
        return false;
    }
}

// إنشاء الجداول
function createTables() {
    db.run(`CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'employee',
        full_name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        category_id INTEGER,
        purchase_price DECIMAL(10,2) NOT NULL,
        selling_price DECIMAL(10,2) NOT NULL,
        quantity INTEGER DEFAULT 0,
        min_quantity INTEGER DEFAULT 5,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        address TEXT,
        balance DECIMAL(10,2) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE suppliers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        address TEXT,
        balance DECIMAL(10,2) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE sales_invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT UNIQUE NOT NULL,
        customer_id INTEGER,
        total_amount DECIMAL(10,2) NOT NULL,
        paid_amount DECIMAL(10,2) DEFAULT 0,
        payment_type TEXT DEFAULT 'cash',
        discount DECIMAL(10,2) DEFAULT 0,
        notes TEXT,
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE sales_invoice_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        total_price DECIMAL(10,2) NOT NULL
    )`);

    // إنشاء جداول فواتير الشراء
    db.run(`CREATE TABLE purchase_invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT UNIQUE NOT NULL,
        supplier_id INTEGER,
        total_amount DECIMAL(10,2) NOT NULL,
        paid_amount DECIMAL(10,2) DEFAULT 0,
        payment_type TEXT DEFAULT 'cash',
        discount DECIMAL(10,2) DEFAULT 0,
        notes TEXT,
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE purchase_invoice_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        total_price DECIMAL(10,2) NOT NULL
    )`);
}

// إدراج البيانات الافتراضية
function insertDefaultData() {
    db.run(`INSERT INTO users (username, password, role, full_name)
            VALUES ('admin', 'admin123', 'admin', 'المدير العام')`);

    const categories = ['إلكترونيات', 'ملابس', 'أغذية', 'مستلزمات منزلية'];
    categories.forEach(category => {
        db.run(`INSERT INTO categories (name) VALUES (?)`, [category]);
    });

    // إضافة بعض المنتجات التجريبية
    const sampleProducts = [
        ['P001', 'جهاز كمبيوتر محمول', 1, 2500.00, 3200.00, 5, 2],
        ['P002', 'هاتف ذكي', 1, 800.00, 1200.00, 15, 5],
        ['P003', 'قميص قطني', 2, 45.00, 85.00, 25, 10],
        ['P004', 'أرز بسمتي 5 كيلو', 3, 25.00, 35.00, 50, 20],
        ['P005', 'مكنسة كهربائية', 4, 150.00, 250.00, 8, 3],
        ['P006', 'ماوس لاسلكي', 1, 35.00, 65.00, 2, 5], // منتج قارب على النفاد
        ['P007', 'سماعات بلوتوث', 1, 120.00, 180.00, 0, 3] // منتج نفد
    ];

    sampleProducts.forEach(product => {
        db.run(`INSERT INTO products (code, name, category_id, purchase_price, selling_price, quantity, min_quantity)
                VALUES (?, ?, ?, ?, ?, ?, ?)`, product);
    });

    // إضافة بعض العملاء التجريبيين
    const sampleCustomers = [
        ['أحمد محمد علي', '0501234567', 'ahmed@email.com', 'الرياض - حي النخيل'],
        ['فاطمة سعد الدين', '0509876543', 'fatima@email.com', 'جدة - حي الصفا'],
        ['محمد عبدالله', '0551122334', 'mohammed@email.com', 'الدمام - حي الفيصلية'],
        ['نورا أحمد', '0544556677', 'nora@email.com', 'الرياض - حي العليا']
    ];

    sampleCustomers.forEach(customer => {
        db.run(`INSERT INTO customers (name, phone, email, address)
                VALUES (?, ?, ?, ?)`, customer);
    });

    // إضافة بعض الموردين التجريبيين
    const sampleSuppliers = [
        ['شركة التقنية المتقدمة', '0112345678', 'info@techadvanced.com', 'الرياض - حي الملك فهد'],
        ['مؤسسة الأزياء العصرية', '0123456789', 'sales@modernfashion.com', 'جدة - حي الروضة'],
        ['شركة المواد الغذائية الطازجة', '0134567890', 'orders@freshfood.com', 'الدمام - حي الشاطئ'],
        ['مؤسسة الأدوات المنزلية', '0145678901', 'contact@hometools.com', 'الرياض - حي النرجس']
    ];

    sampleSuppliers.forEach(supplier => {
        db.run(`INSERT INTO suppliers (name, phone, email, address)
                VALUES (?, ?, ?, ?)`, supplier);
    });

    // إضافة بعض فواتير الشراء التجريبية
    db.run(`INSERT INTO purchase_invoices (invoice_number, supplier_id, total_amount, paid_amount, payment_type, user_id)
            VALUES ('PUR-0001', 1, 5000.00, 3000.00, 'credit', 1)`);

    db.run(`INSERT INTO purchase_invoices (invoice_number, supplier_id, total_amount, paid_amount, payment_type, user_id)
            VALUES ('PUR-0002', 2, 2500.00, 2500.00, 'cash', 1)`);

    // إضافة بعض فواتير البيع التجريبية
    const yesterday = new Date(Date.now() - 24*60*60*1000).toISOString().split('T')[0];

    // فاتورة اليوم
    db.run(`INSERT INTO sales_invoices (invoice_number, customer_id, total_amount, paid_amount, payment_type, user_id)
            VALUES ('INV-001', 1, 1200.00, 1200.00, 'cash', 1)`);

    // فاتورة أمس
    db.run(`INSERT INTO sales_invoices (invoice_number, customer_id, total_amount, paid_amount, payment_type, user_id, created_at)
            VALUES ('INV-002', 2, 850.00, 500.00, 'credit', 1, '${yesterday}')`);
}

// حفظ قاعدة البيانات
function saveDatabase() {
    if (db) {
        const data = db.export();
        const buffer = Array.from(data);
        localStorage.setItem('accountingDB', JSON.stringify(buffer));
    }
}

// تسجيل الدخول
function login() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    
    if (!username || !password) {
        showAlert('يرجى إدخال اسم المستخدم وكلمة المرور', 'error');
        return;
    }
    
    try {
        const stmt = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?');
        stmt.bind([username, password]);
        
        if (stmt.step()) {
            currentUser = stmt.getAsObject();
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showMainApp();
            showAlert(`مرحباً ${currentUser.full_name}`, 'success');
        } else {
            showAlert('اسم المستخدم أو كلمة المرور غير صحيحة', 'error');
        }
        
        stmt.free();
    } catch (error) {
        console.error('خطأ في تسجيل الدخول:', error);
        showAlert('حدث خطأ أثناء تسجيل الدخول', 'error');
    }
}

// تسجيل الخروج
function logout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        currentUser = null;
        localStorage.removeItem('currentUser');
        showLoginScreen();
    }
}

// عرض شاشة تسجيل الدخول
function showLoginScreen() {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('mainApp').style.display = 'none';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('username').focus();
}

// عرض التطبيق الرئيسي
function showMainApp() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('mainApp').style.display = 'grid';
    
    if (currentUser) {
        document.getElementById('currentUser').textContent = `مرحباً، ${currentUser.full_name}`;
    }
    
    updateDashboard();
}

// تحديث لوحة التحكم
function updateDashboard() {
    try {
        // إجمالي المبيعات اليوم
        const today = new Date().toISOString().split('T')[0];
        const todaySales = db.exec(`
            SELECT COALESCE(SUM(total_amount), 0) as total
            FROM sales_invoices 
            WHERE DATE(created_at) = ?
        `, [today]);
        const totalSales = todaySales[0]?.values[0][0] || 0;
        const totalSalesElement = document.getElementById('totalSales');
        if (totalSalesElement) {
            totalSalesElement.textContent = `${parseFloat(totalSales).toFixed(2)} ريال`;
        }
        
        // إجمالي المنتجات
        const products = db.exec('SELECT COUNT(*) as count FROM products');
        const totalProducts = products[0]?.values[0][0] || 0;
        const totalProductsElement = document.getElementById('totalProducts');
        if (totalProductsElement) {
            totalProductsElement.textContent = totalProducts;
        }
        
        // إجمالي العملاء
        const customers = db.exec('SELECT COUNT(*) as count FROM customers');
        const totalCustomers = customers[0]?.values[0][0] || 0;
        const totalCustomersElement = document.getElementById('totalCustomers');
        if (totalCustomersElement) {
            totalCustomersElement.textContent = totalCustomers;
        }

        // إجمالي الموردين
        const suppliers = db.exec('SELECT COUNT(*) as count FROM suppliers');
        const totalSuppliers = suppliers[0]?.values[0][0] || 0;
        const totalSuppliersElement = document.getElementById('totalSuppliers');
        if (totalSuppliersElement) {
            totalSuppliersElement.textContent = totalSuppliers;
        }

        // المنتجات قاربت على النفاد
        const lowStock = db.exec('SELECT COUNT(*) as count FROM products WHERE quantity <= min_quantity');
        const lowStockCount = lowStock[0]?.values[0][0] || 0;
        const lowStockElement = document.getElementById('lowStockItems');
        if (lowStockElement) {
            lowStockElement.textContent = lowStockCount;
        }
        
        console.log('تم تحديث لوحة التحكم');
    } catch (error) {
        console.error('خطأ في تحديث لوحة التحكم:', error);
    }
}

// عرض رسالة تنبيه
function showAlert(message, type = 'info') {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
        <button class="alert-close">&times;</button>
    `;
    
    alert.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#d4edda' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
        color: ${type === 'success' ? '#155724' : type === 'error' ? '#721c24' : '#0c5460'};
        border: 1px solid ${type === 'success' ? '#c3e6cb' : type === 'error' ? '#f5c6cb' : '#bee5eb'};
        border-radius: 8px;
        padding: 15px 20px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 300px;
    `;
    
    document.body.appendChild(alert);
    
    alert.querySelector('.alert-close').addEventListener('click', () => {
        alert.remove();
    });
    
    setTimeout(() => {
        if (alert.parentNode) {
            alert.remove();
        }
    }, 5000);
}

// تبديل الأقسام
function showSection(sectionName) {
    console.log('عرض القسم:', sectionName);

    // حفظ القسم الحالي في التخزين المحلي
    localStorage.setItem('currentSection', sectionName);

    // إخفاء جميع الأقسام
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });

    // إزالة التفعيل من جميع عناصر القائمة
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });

    // عرض القسم المطلوب
    const targetSection = document.getElementById(sectionName);
    const targetMenuItem = document.querySelector(`[data-section="${sectionName}"]`);

    if (targetSection && targetMenuItem) {
        targetSection.classList.add('active');
        targetMenuItem.classList.add('active');
        console.log('تم عرض القسم:', sectionName);

        // تحديث البيانات حسب القسم
        updateSectionData(sectionName);
    }
}

// تحديث بيانات القسم
function updateSectionData(sectionName) {
    switch (sectionName) {
        case 'dashboard':
            updateDashboard();
            break;
        case 'inventory':
            if (typeof loadProducts === 'function') loadProducts();
            break;
        case 'customers':
            if (typeof loadCustomers === 'function') loadCustomers();
            break;
        case 'suppliers':
            if (typeof loadSuppliers === 'function') loadSuppliers();
            break;
        case 'sales':
            if (typeof initSalesSystem === 'function') initSalesSystem();
            break;
    }
}

// تهيئة النظام
async function initSystem() {
    console.log('بدء تهيئة النظام...');
    
    // تهيئة قاعدة البيانات
    const dbReady = await initDatabase();
    if (!dbReady) {
        showAlert('فشل في تهيئة قاعدة البيانات', 'error');
        return;
    }
    
    // التحقق من وجود جلسة مفتوحة
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showMainApp();
    } else {
        showLoginScreen();
    }
    
    // ربط الأحداث
    bindEvents();

    // تهيئة نظام البيع
    initSalesSystem();

    // استعادة القسم المحفوظ أو عرض لوحة التحكم
    restoreLastSection();

    console.log('تم تهيئة النظام بنجاح');
}

// استعادة القسم الأخير المحفوظ
function restoreLastSection() {
    const savedSection = localStorage.getItem('currentSection');

    // قائمة الأقسام المتاحة
    const availableSections = ['dashboard', 'inventory', 'customers', 'suppliers', 'sales', 'reports', 'settings'];

    // التحقق من صحة القسم المحفوظ
    if (savedSection && availableSections.includes(savedSection)) {
        console.log('استعادة القسم المحفوظ:', savedSection);
        showSection(savedSection);
    } else {
        console.log('عرض لوحة التحكم الافتراضية');
        showSection('dashboard');
    }
}

// مسح القسم المحفوظ (للاستخدام عند تسجيل الخروج)
function clearSavedSection() {
    localStorage.removeItem('currentSection');
}

// ربط الأحداث
function bindEvents() {
    // تسجيل الدخول
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        login();
    });
    
    // تسجيل الخروج
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // القائمة الجانبية
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.dataset.section;
            showSection(section);
        });
    });
    
    console.log('تم ربط جميع الأحداث');
}

// ===== وظائف إدارة المخزون =====

// تحميل المنتجات
function loadProducts() {
    try {
        const products = db.exec(`
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.name
        `);

        const tbody = document.getElementById('productsTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (products[0]?.values) {
            products[0].values.forEach(product => {
                const [id, code, name, category_id, purchase_price, selling_price, quantity, min_quantity, created_at, category_name] = product;

                const isLowStock = quantity <= min_quantity;
                const stockStatus = quantity === 0 ? 'نفد' : isLowStock ? 'قارب على النفاد' : 'متوفر';
                const stockClass = quantity === 0 ? 'text-danger' : isLowStock ? 'text-warning' : 'text-success';

                const row = `
                    <tr ${isLowStock ? 'class="low-stock-row"' : ''}>
                        <td>${code}</td>
                        <td>${name}</td>
                        <td>${category_name || 'غير محدد'}</td>
                        <td>${parseFloat(purchase_price).toFixed(2)} ريال</td>
                        <td>${parseFloat(selling_price).toFixed(2)} ريال</td>
                        <td class="${stockClass}">${quantity}</td>
                        <td>${min_quantity}</td>
                        <td class="${stockClass}">${stockStatus}</td>
                        <td>
                            <button class="btn-edit" onclick="editProduct(${id})" title="تعديل">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-stock" onclick="adjustStock(${id})" title="تعديل المخزون">
                                <i class="fas fa-boxes"></i>
                            </button>
                            <button class="btn-delete" onclick="deleteProduct(${id})" title="حذف">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align: center;">لا توجد منتجات</td></tr>';
        }

        loadCategories();
        console.log('تم تحميل المنتجات بنجاح');
    } catch (error) {
        console.error('خطأ في تحميل المنتجات:', error);
        showAlert('خطأ في تحميل المنتجات', 'error');
    }
}

// تحميل الفئات
function loadCategories() {
    try {
        const categories = db.exec('SELECT * FROM categories ORDER BY name');
        const categoryFilter = document.getElementById('categoryFilter');

        if (categoryFilter && categories[0]?.values) {
            categoryFilter.innerHTML = '<option value="">جميع الفئات</option>';
            categories[0].values.forEach(category => {
                const [id, name] = category;
                categoryFilter.innerHTML += `<option value="${id}">${name}</option>`;
            });
        }
    } catch (error) {
        console.error('خطأ في تحميل الفئات:', error);
    }
}

// تصفية المنتجات
function filterProducts() {
    const searchText = document.getElementById('productSearch').value.toLowerCase();
    const categoryId = document.getElementById('categoryFilter').value;
    const rows = document.querySelectorAll('#productsTableBody tr');

    rows.forEach(row => {
        if (row.cells.length < 9) return;

        const code = row.cells[0].textContent.toLowerCase();
        const name = row.cells[1].textContent.toLowerCase();
        const category = row.cells[2].textContent;

        const matchesSearch = code.includes(searchText) || name.includes(searchText);
        const matchesCategory = !categoryId || category !== 'غير محدد';

        row.style.display = matchesSearch && matchesCategory ? '' : 'none';
    });
}

// عرض نافذة إضافة منتج
function showAddProductModal() {
    showProductModal();
}

// عرض نافذة المنتج (إضافة أو تعديل)
function showProductModal(productId = null) {
    let product = null;

    if (productId) {
        const result = db.exec('SELECT * FROM products WHERE id = ?', [productId]);
        if (result[0]?.values[0]) {
            const [id, code, name, category_id, purchase_price, selling_price, quantity, min_quantity] = result[0].values[0];
            product = { id, code, name, category_id, purchase_price, selling_price, quantity, min_quantity };
        }
    }

    const categories = db.exec('SELECT * FROM categories ORDER BY name');

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${product ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <form id="productForm" class="modal-body">
                <div class="form-group">
                    <label for="productCode">كود المنتج *</label>
                    <input type="text" id="productCode" required value="${product?.code || ''}">
                </div>
                <div class="form-group">
                    <label for="productName">اسم المنتج *</label>
                    <input type="text" id="productName" required value="${product?.name || ''}">
                </div>
                <div class="form-group">
                    <label for="productCategory">الفئة</label>
                    <select id="productCategory">
                        <option value="">اختر الفئة</option>
                        ${categories[0]?.values ? categories[0].values.map(cat => {
                            const [id, name] = cat;
                            return `<option value="${id}" ${product?.category_id == id ? 'selected' : ''}>${name}</option>`;
                        }).join('') : ''}
                    </select>
                </div>
                <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div class="form-group">
                        <label for="purchasePrice">سعر الشراء *</label>
                        <input type="number" id="purchasePrice" step="0.01" required value="${product?.purchase_price || ''}">
                    </div>
                    <div class="form-group">
                        <label for="sellingPrice">سعر البيع *</label>
                        <input type="number" id="sellingPrice" step="0.01" required value="${product?.selling_price || ''}">
                    </div>
                </div>
                <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div class="form-group">
                        <label for="productQuantity">الكمية الحالية</label>
                        <input type="number" id="productQuantity" min="0" value="${product?.quantity || 0}">
                    </div>
                    <div class="form-group">
                        <label for="minQuantity">الحد الأدنى</label>
                        <input type="number" id="minQuantity" min="1" value="${product?.min_quantity || 5}">
                    </div>
                </div>
            </form>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                <button type="submit" form="productForm" class="btn-primary">${product ? 'تحديث' : 'إضافة'}</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('productForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveProduct(product?.id);
    });

    setTimeout(() => {
        document.getElementById('productCode').focus();
    }, 100);
}

// حفظ المنتج
function saveProduct(productId = null) {
    const formData = {
        code: document.getElementById('productCode').value.trim(),
        name: document.getElementById('productName').value.trim(),
        category_id: document.getElementById('productCategory').value || null,
        purchase_price: parseFloat(document.getElementById('purchasePrice').value),
        selling_price: parseFloat(document.getElementById('sellingPrice').value),
        quantity: parseInt(document.getElementById('productQuantity').value) || 0,
        min_quantity: parseInt(document.getElementById('minQuantity').value) || 5
    };

    if (!formData.code || !formData.name || !formData.purchase_price || !formData.selling_price) {
        showAlert('يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }

    if (formData.selling_price <= formData.purchase_price) {
        showAlert('سعر البيع يجب أن يكون أكبر من سعر الشراء', 'error');
        return;
    }

    try {
        if (productId) {
            db.exec(`
                UPDATE products SET code = ?, name = ?, category_id = ?,
                purchase_price = ?, selling_price = ?, quantity = ?, min_quantity = ?
                WHERE id = ?
            `, [formData.code, formData.name, formData.category_id, formData.purchase_price,
                formData.selling_price, formData.quantity, formData.min_quantity, productId]);

            showAlert('تم تحديث المنتج بنجاح', 'success');
        } else {
            // التحقق من عدم تكرار الكود
            const existing = db.exec('SELECT id FROM products WHERE code = ?', [formData.code]);
            if (existing[0]?.values?.length > 0) {
                showAlert('كود المنتج موجود مسبقاً', 'error');
                return;
            }

            db.exec(`
                INSERT INTO products (code, name, category_id, purchase_price, selling_price, quantity, min_quantity)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [formData.code, formData.name, formData.category_id, formData.purchase_price,
                formData.selling_price, formData.quantity, formData.min_quantity]);

            showAlert('تم إضافة المنتج بنجاح', 'success');
        }

        saveDatabase();
        document.querySelector('.modal').remove();
        loadProducts();
        updateDashboard();

    } catch (error) {
        console.error('خطأ في حفظ المنتج:', error);
        showAlert('حدث خطأ أثناء حفظ المنتج', 'error');
    }
}

// تعديل المنتج
function editProduct(productId) {
    showProductModal(productId);
}

// حذف المنتج
function deleteProduct(productId) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
        return;
    }

    try {
        db.exec('DELETE FROM products WHERE id = ?', [productId]);
        saveDatabase();
        showAlert('تم حذف المنتج بنجاح', 'success');
        loadProducts();
        updateDashboard();

    } catch (error) {
        console.error('خطأ في حذف المنتج:', error);
        showAlert('حدث خطأ أثناء حذف المنتج', 'error');
    }
}

// تعديل المخزون
function adjustStock(productId) {
    const productResult = db.exec('SELECT * FROM products WHERE id = ?', [productId]);
    if (!productResult[0]?.values[0]) {
        showAlert('المنتج غير موجود', 'error');
        return;
    }

    const [, , name, , , , quantity] = productResult[0].values[0];

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>تعديل مخزون: ${name}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <form id="stockForm" class="modal-body">
                <div class="form-group">
                    <label>الكمية الحالية: <strong>${quantity}</strong></label>
                </div>
                <div class="form-group">
                    <label for="stockAction">نوع العملية</label>
                    <select id="stockAction" onchange="toggleStockInput()">
                        <option value="add">إضافة كمية</option>
                        <option value="subtract">خصم كمية</option>
                        <option value="set">تعيين كمية جديدة</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="stockQuantity" id="stockLabel">الكمية المراد إضافتها</label>
                    <input type="number" id="stockQuantity" min="1" required>
                </div>
                <div class="form-group">
                    <label for="stockNotes">ملاحظات</label>
                    <textarea id="stockNotes" rows="3" placeholder="سبب التعديل..."></textarea>
                </div>
            </form>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                <button type="submit" form="stockForm" class="btn-primary">تطبيق</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    window.toggleStockInput = function() {
        const action = document.getElementById('stockAction').value;
        const label = document.getElementById('stockLabel');
        const input = document.getElementById('stockQuantity');

        switch(action) {
            case 'add':
                label.textContent = 'الكمية المراد إضافتها';
                input.min = '1';
                break;
            case 'subtract':
                label.textContent = 'الكمية المراد خصمها';
                input.min = '1';
                input.max = quantity;
                break;
            case 'set':
                label.textContent = 'الكمية الجديدة';
                input.min = '0';
                input.removeAttribute('max');
                break;
        }
    };

    document.getElementById('stockForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveStockAdjustment(productId, quantity);
    });
}

// حفظ تعديل المخزون
function saveStockAdjustment(productId, currentQuantity) {
    const action = document.getElementById('stockAction').value;
    const inputQuantity = parseInt(document.getElementById('stockQuantity').value);
    const notes = document.getElementById('stockNotes').value.trim();

    if (!inputQuantity || inputQuantity < 0) {
        showAlert('يرجى إدخال كمية صحيحة', 'error');
        return;
    }

    let newQuantity;

    switch(action) {
        case 'add':
            newQuantity = currentQuantity + inputQuantity;
            break;
        case 'subtract':
            if (inputQuantity > currentQuantity) {
                showAlert('الكمية المراد خصمها أكبر من الكمية المتاحة', 'error');
                return;
            }
            newQuantity = currentQuantity - inputQuantity;
            break;
        case 'set':
            newQuantity = inputQuantity;
            break;
        default:
            showAlert('نوع العملية غير صحيح', 'error');
            return;
    }

    try {
        db.exec('UPDATE products SET quantity = ? WHERE id = ?', [newQuantity, productId]);
        saveDatabase();
        showAlert('تم تعديل المخزون بنجاح', 'success');
        document.querySelector('.modal').remove();
        loadProducts();
        updateDashboard();

    } catch (error) {
        console.error('خطأ في تعديل المخزون:', error);
        showAlert('حدث خطأ أثناء تعديل المخزون', 'error');
    }
}

// ===== وظائف إدارة العملاء =====

// تحميل العملاء
function loadCustomers() {
    try {
        // استعلام بسيط ومباشر
        const customers = db.exec('SELECT * FROM customers ORDER BY name');

        const tbody = document.getElementById('customersTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (customers[0]?.values && customers[0].values.length > 0) {
            customers[0].values.forEach(customer => {
                const [id, name, phone, email, address, balance, created_at] = customer;

                // حساب الرصيد المستحق بشكل منفصل
                let outstanding_balance = 0;
                try {
                    const balanceResult = db.exec(`
                        SELECT COALESCE(SUM(total_amount - paid_amount), 0) as outstanding
                        FROM sales_invoices
                        WHERE customer_id = ?
                    `, [id]);
                    outstanding_balance = balanceResult[0]?.values[0][0] || 0;
                } catch (e) {
                    outstanding_balance = 0;
                }

                const row = `
                    <tr ${outstanding_balance > 0 ? 'class="has-debt"' : ''}>
                        <td>${name || '-'}</td>
                        <td>${phone || '-'}</td>
                        <td>${email || '-'}</td>
                        <td>${address || '-'}</td>
                        <td class="${outstanding_balance > 0 ? 'text-danger' : 'text-success'}">
                            ${parseFloat(outstanding_balance).toFixed(2)} ريال
                        </td>
                        <td>${created_at ? new Date(created_at).toLocaleDateString('ar-SA') : '-'}</td>
                        <td>
                            <button class="btn-edit" onclick="editCustomer(${id})" title="تعديل">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-view" onclick="viewCustomerDetails(${id})" title="التفاصيل">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn-warning" onclick="recordCustomerPayment(${id})" title="تسجيل دفعة">
                                <i class="fas fa-money-bill"></i>
                            </button>
                            <button class="btn-delete" onclick="deleteCustomer(${id})" title="حذف">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 20px; color: #7f8c8d;">لا توجد عملاء</td></tr>';
        }

    } catch (error) {
        console.error('خطأ في تحميل العملاء:', error);
        const tbody = document.getElementById('customersTableBody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 20px; color: #dc3545;">خطأ في تحميل البيانات</td></tr>';
        }
    }
}



// تصفية العملاء
function filterCustomers() {
    const searchText = document.getElementById('customerSearch').value.toLowerCase();
    const rows = document.querySelectorAll('#customersTableBody tr');

    rows.forEach(row => {
        if (row.cells.length < 7) return;

        const name = row.cells[0].textContent.toLowerCase();
        const phone = row.cells[1].textContent.toLowerCase();
        const email = row.cells[2].textContent.toLowerCase();

        const matches = name.includes(searchText) ||
                       phone.includes(searchText) ||
                       email.includes(searchText);

        row.style.display = matches ? '' : 'none';
    });
}

// عرض نافذة إضافة عميل
function showAddCustomerModal() {
    showCustomerModal();
}

// عرض نافذة العميل (إضافة أو تعديل)
function showCustomerModal(customerId = null) {
    let customer = null;

    if (customerId) {
        const result = db.exec('SELECT id, name, phone, email, address FROM customers WHERE id = ?', [customerId]);
        if (result[0]?.values[0]) {
            const [id, name, phone, email, address] = result[0].values[0];
            customer = { id, name, phone, email, address };
        }
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${customer ? 'تعديل العميل' : 'إضافة عميل جديد'}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <form id="customerForm" class="modal-body">
                <div class="form-group">
                    <label for="customerName">اسم العميل *</label>
                    <input type="text" id="customerName" required value="${customer?.name || ''}">
                </div>
                <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div class="form-group">
                        <label for="customerPhone">رقم الهاتف *</label>
                        <input type="tel" id="customerPhone" required value="${customer?.phone || ''}">
                    </div>
                    <div class="form-group">
                        <label for="customerEmail">البريد الإلكتروني</label>
                        <input type="email" id="customerEmail" value="${customer?.email || ''}">
                    </div>
                </div>
                <div class="form-group">
                    <label for="customerAddress">العنوان</label>
                    <textarea id="customerAddress" rows="3">${customer?.address || ''}</textarea>
                </div>
            </form>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                <button type="submit" form="customerForm" class="btn-primary">${customer ? 'تحديث' : 'إضافة'}</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('customerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveCustomer(customer?.id);
    });

    setTimeout(() => {
        const nameField = document.getElementById('customerName');
        if (nameField) {
            nameField.focus();
        }
    }, 100);
}

// حفظ العميل
function saveCustomer(customerId = null) {
    // الحصول على القيم بطرق متعددة للتأكد
    const name = document.querySelector('#customerName')?.value?.trim() ||
                 document.getElementById('customerName')?.value?.trim() || '';

    const phone = document.querySelector('#customerPhone')?.value?.trim() ||
                  document.getElementById('customerPhone')?.value?.trim() ||
                  document.querySelector('input[type="tel"]')?.value?.trim() || '';

    const email = document.querySelector('#customerEmail')?.value?.trim() ||
                  document.getElementById('customerEmail')?.value?.trim() || '';

    const address = document.querySelector('#customerAddress')?.value?.trim() ||
                    document.getElementById('customerAddress')?.value?.trim() || '';

    console.log('البيانات المستلمة:', { name, phone, email, address });

    // تشخيص إضافي
    const allInputs = document.querySelectorAll('#customerForm input, #customerForm textarea');
    console.log('جميع حقول النموذج:');
    allInputs.forEach(input => {
        console.log(`${input.id || input.type}: "${input.value}"`);
    });

    if (!name) {
        showAlert('يرجى إدخال اسم العميل', 'error');
        return;
    }

    if (!phone) {
        showAlert('يرجى إدخال رقم الهاتف', 'error');
        return;
    }

    if (email && !isValidEmail(email)) {
        showAlert('يرجى إدخال بريد إلكتروني صحيح', 'error');
        return;
    }

    try {
        if (customerId) {
            db.exec(`
                UPDATE customers SET name = ?, phone = ?, email = ?, address = ?
                WHERE id = ?
            `, [name, phone, email, address, customerId]);

            showAlert('تم تحديث العميل بنجاح', 'success');
        } else {
            db.exec(`
                INSERT INTO customers (name, phone, email, address)
                VALUES (?, ?, ?, ?)
            `, [name, phone, email, address]);

            console.log('تم إدراج العميل بالبيانات:', [name, phone, email, address]);
            showAlert('تم إضافة العميل بنجاح', 'success');
        }

        saveDatabase();
        document.querySelector('.modal').remove();
        loadCustomers();
        updateDashboard();

    } catch (error) {
        console.error('خطأ في حفظ العميل:', error);
        showAlert('حدث خطأ أثناء حفظ العميل', 'error');
    }
}

// تعديل العميل
function editCustomer(customerId) {
    showCustomerModal(customerId);
}

// حذف العميل
function deleteCustomer(customerId) {
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) {
        return;
    }

    try {
        const invoices = db.exec('SELECT COUNT(*) as count FROM sales_invoices WHERE customer_id = ?', [customerId]);
        const invoiceCount = invoices[0]?.values[0][0] || 0;

        if (invoiceCount > 0) {
            if (!confirm(`يوجد ${invoiceCount} فاتورة مرتبطة بهذا العميل. هل تريد المتابعة؟`)) {
                return;
            }
        }

        db.exec('DELETE FROM customers WHERE id = ?', [customerId]);
        saveDatabase();
        showAlert('تم حذف العميل بنجاح', 'success');
        loadCustomers();
        updateDashboard();

    } catch (error) {
        console.error('خطأ في حذف العميل:', error);
        showAlert('حدث خطأ أثناء حذف العميل', 'error');
    }
}

// عرض تفاصيل العميل
function viewCustomerDetails(customerId) {
    try {
        // جلب بيانات العميل
        const customerResult = db.exec('SELECT id, name, phone, email, address, balance, created_at FROM customers WHERE id = ?', [customerId]);
        if (!customerResult[0]?.values[0]) {
            showAlert('العميل غير موجود', 'error');
            return;
        }

        const [id, name, phone, email, address, balance, created_at] = customerResult[0].values[0];

        // جلب فواتير العميل
        const invoicesResult = db.exec(`
            SELECT invoice_number, total_amount, paid_amount, payment_type, created_at,
                   (total_amount - paid_amount) as remaining
            FROM sales_invoices
            WHERE customer_id = ?
            ORDER BY created_at DESC
        `, [customerId]);

        // حساب الإحصائيات
        const statsResult = db.exec(`
            SELECT
                COUNT(*) as total_invoices,
                COALESCE(SUM(total_amount), 0) as total_purchases,
                COALESCE(SUM(paid_amount), 0) as total_paid,
                COALESCE(SUM(total_amount - paid_amount), 0) as total_outstanding
            FROM sales_invoices
            WHERE customer_id = ?
        `, [customerId]);

        const [totalInvoices, totalPurchases, totalPaid, totalOutstanding] = statsResult[0]?.values[0] || [0, 0, 0, 0];

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 900px;">
                <div class="modal-header">
                    <h3>تفاصيل العميل: ${name}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <!-- معلومات العميل -->
                    <div class="customer-info" style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                            <div>
                                <strong>الاسم:</strong> ${name}<br>
                                <strong>الهاتف:</strong> ${phone || 'غير محدد'}<br>
                                <strong>البريد:</strong> ${email || 'غير محدد'}
                            </div>
                            <div>
                                <strong>العنوان:</strong> ${address || 'غير محدد'}<br>
                                <strong>تاريخ التسجيل:</strong> ${new Date(created_at).toLocaleDateString('ar-SA')}
                            </div>
                        </div>
                    </div>

                    <!-- الإحصائيات -->
                    <div class="customer-stats" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
                        <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: #1976d2;">إجمالي الفواتير</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: #1976d2;">${totalInvoices}</div>
                        </div>
                        <div style="background: #f3e5f5; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: #7b1fa2;">إجمالي المشتريات</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: #7b1fa2;">${parseFloat(totalPurchases).toFixed(2)} ريال</div>
                        </div>
                        <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: #388e3c;">المبلغ المدفوع</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: #388e3c;">${parseFloat(totalPaid).toFixed(2)} ريال</div>
                        </div>
                        <div style="background: ${totalOutstanding > 0 ? '#ffebee' : '#e8f5e8'}; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: ${totalOutstanding > 0 ? '#d32f2f' : '#388e3c'};">الرصيد المستحق</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: ${totalOutstanding > 0 ? '#d32f2f' : '#388e3c'};">${parseFloat(totalOutstanding).toFixed(2)} ريال</div>
                        </div>
                    </div>

                    <!-- قائمة الفواتير -->
                    <div class="customer-invoices">
                        <h4 style="margin: 0 0 15px 0; color: #2c3e50;">سجل الفواتير</h4>
                        ${invoicesResult[0]?.values?.length > 0 ? `
                            <div style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                                <table style="width: 100%; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background: #f8f9fa;">
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">رقم الفاتورة</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">المبلغ الإجمالي</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">المبلغ المدفوع</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">المتبقي</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">طريقة الدفع</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">التاريخ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${invoicesResult[0].values.map(invoice => {
                                            const [invoiceNumber, totalAmount, paidAmount, paymentType, invoiceDate, remaining] = invoice;
                                            return `
                                                <tr style="border-bottom: 1px solid #f1f3f4;">
                                                    <td style="padding: 10px;">${invoiceNumber}</td>
                                                    <td style="padding: 10px;">${parseFloat(totalAmount).toFixed(2)} ريال</td>
                                                    <td style="padding: 10px;">${parseFloat(paidAmount).toFixed(2)} ريال</td>
                                                    <td style="padding: 10px; color: ${remaining > 0 ? '#dc3545' : '#28a745'}; font-weight: bold;">
                                                        ${parseFloat(remaining).toFixed(2)} ريال
                                                    </td>
                                                    <td style="padding: 10px;">
                                                        <span style="padding: 4px 8px; border-radius: 4px; font-size: 0.8rem;
                                                              background: ${paymentType === 'cash' ? '#d4edda' : paymentType === 'credit' ? '#fff3cd' : '#cce5ff'};
                                                              color: ${paymentType === 'cash' ? '#155724' : paymentType === 'credit' ? '#856404' : '#004085'};">
                                                            ${paymentType === 'cash' ? 'نقدي' : paymentType === 'credit' ? 'آجل' : 'بطاقة'}
                                                        </span>
                                                    </td>
                                                    <td style="padding: 10px;">${new Date(invoiceDate).toLocaleDateString('ar-SA')}</td>
                                                </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            </div>
                        ` : '<p style="text-align: center; color: #7f8c8d; padding: 20px;">لا توجد فواتير لهذا العميل</p>'}
                    </div>
                </div>
                <div class="modal-footer">
                    ${totalOutstanding > 0 ? `
                        <button type="button" class="btn-warning" onclick="recordCustomerPayment(${customerId})">
                            <i class="fas fa-money-bill"></i> تسجيل دفعة
                        </button>
                    ` : ''}
                    <button type="button" class="btn-primary" onclick="editCustomer(${customerId})">
                        <i class="fas fa-edit"></i> تعديل البيانات
                    </button>
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

    } catch (error) {
        console.error('خطأ في عرض تفاصيل العميل:', error);
        showAlert('حدث خطأ أثناء عرض تفاصيل العميل', 'error');
    }
}

// تسجيل دفعة للعميل
function recordCustomerPayment(customerId) {
    try {
        // جلب بيانات العميل والرصيد المستحق
        const customerResult = db.exec(`
            SELECT c.name, COALESCE(SUM(si.total_amount - si.paid_amount), 0) as outstanding
            FROM customers c
            LEFT JOIN sales_invoices si ON c.id = si.customer_id
            WHERE c.id = ?
            GROUP BY c.id
        `, [customerId]);

        if (!customerResult[0]?.values[0]) {
            showAlert('العميل غير موجود', 'error');
            return;
        }

        const [customerName, outstandingBalance] = customerResult[0].values[0];

        if (outstandingBalance <= 0) {
            showAlert('لا يوجد رصيد مستحق على هذا العميل', 'info');
            return;
        }

        // جلب الفواتير غير المدفوعة
        const unpaidInvoicesResult = db.exec(`
            SELECT id, invoice_number, total_amount, paid_amount, (total_amount - paid_amount) as remaining
            FROM sales_invoices
            WHERE customer_id = ? AND (total_amount - paid_amount) > 0
            ORDER BY created_at ASC
        `, [customerId]);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3>تسجيل دفعة للعميل: ${customerName}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <form id="paymentForm" class="modal-body">
                    <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;">
                        <h4 style="margin: 0; color: #856404;">إجمالي الرصيد المستحق: ${parseFloat(outstandingBalance).toFixed(2)} ريال</h4>
                    </div>

                    <div class="form-group">
                        <label for="paymentAmount">مبلغ الدفعة *</label>
                        <input type="number" id="paymentAmount" step="0.01" min="0.01" max="${outstandingBalance}" required>
                        <small style="color: #7f8c8d;">الحد الأقصى: ${parseFloat(outstandingBalance).toFixed(2)} ريال</small>
                    </div>

                    <div class="form-group">
                        <label for="paymentMethod">طريقة الدفع</label>
                        <select id="paymentMethod">
                            <option value="cash">نقدي</option>
                            <option value="card">بطاقة</option>
                            <option value="transfer">تحويل بنكي</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label for="paymentNotes">ملاحظات</label>
                        <textarea id="paymentNotes" rows="3" placeholder="ملاحظات إضافية..."></textarea>
                    </div>

                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="autoDistribute" checked>
                            توزيع المبلغ تلقائياً على الفواتير (الأقدم أولاً)
                        </label>
                    </div>

                    ${unpaidInvoicesResult[0]?.values?.length > 0 ? `
                        <div class="unpaid-invoices" style="margin-top: 20px;">
                            <h5 style="color: #2c3e50; margin-bottom: 10px;">الفواتير غير المدفوعة:</h5>
                            <div style="max-height: 200px; overflow-y: auto; border: 1px solid #e1e8ed; border-radius: 8px;">
                                <table style="width: 100%; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background: #f8f9fa; position: sticky; top: 0;">
                                            <th style="padding: 8px; text-align: right; border-bottom: 1px solid #e1e8ed;">الفاتورة</th>
                                            <th style="padding: 8px; text-align: right; border-bottom: 1px solid #e1e8ed;">المتبقي</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${unpaidInvoicesResult[0].values.map(invoice => {
                                            const [invoiceId, invoiceNumber, totalAmount, paidAmount, remaining] = invoice;
                                            return `
                                                <tr>
                                                    <td style="padding: 8px; border-bottom: 1px solid #f1f3f4;">${invoiceNumber}</td>
                                                    <td style="padding: 8px; border-bottom: 1px solid #f1f3f4; color: #dc3545; font-weight: bold;">
                                                        ${parseFloat(remaining).toFixed(2)} ريال
                                                    </td>
                                                </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ` : ''}
                </form>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                    <button type="submit" form="paymentForm" class="btn-success">
                        <i class="fas fa-check"></i> تسجيل الدفعة
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('paymentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            processCustomerPayment(customerId, unpaidInvoicesResult[0]?.values || []);
        });

        setTimeout(() => {
            document.getElementById('paymentAmount').focus();
        }, 100);

    } catch (error) {
        console.error('خطأ في تسجيل دفعة العميل:', error);
        showAlert('حدث خطأ أثناء تسجيل دفعة العميل', 'error');
    }
}

// معالجة دفعة العميل
function processCustomerPayment(customerId, unpaidInvoices) {
    const paymentAmount = parseFloat(document.getElementById('paymentAmount').value);
    const paymentMethod = document.getElementById('paymentMethod').value;
    const paymentNotes = document.getElementById('paymentNotes').value.trim();
    const autoDistribute = document.getElementById('autoDistribute').checked;

    if (!paymentAmount || paymentAmount <= 0) {
        showAlert('يرجى إدخال مبلغ صحيح', 'error');
        return;
    }

    try {
        let remainingPayment = paymentAmount;

        if (autoDistribute && unpaidInvoices.length > 0) {
            // توزيع المبلغ تلقائياً على الفواتير
            for (const invoice of unpaidInvoices) {
                if (remainingPayment <= 0) break;

                const [invoiceId, , , currentPaid, remaining] = invoice;
                const invoiceRemaining = parseFloat(remaining);
                const paymentForThisInvoice = Math.min(remainingPayment, invoiceRemaining);
                const newPaidAmount = parseFloat(currentPaid) + paymentForThisInvoice;

                // تحديث الفاتورة
                db.exec('UPDATE sales_invoices SET paid_amount = ? WHERE id = ?', [newPaidAmount, invoiceId]);

                remainingPayment -= paymentForThisInvoice;
            }
        }

        // تسجيل الدفعة في جدول منفصل (يمكن إضافته لاحقاً)
        // db.exec('INSERT INTO customer_payments (customer_id, amount, method, notes, created_at) VALUES (?, ?, ?, ?, ?)',
        //         [customerId, paymentAmount, paymentMethod, paymentNotes, new Date().toISOString()]);

        saveDatabase();
        showAlert(`تم تسجيل دفعة بمبلغ ${paymentAmount.toFixed(2)} ريال بنجاح`, 'success');

        document.querySelector('.modal').remove();
        loadCustomers();
        updateDashboard();

    } catch (error) {
        console.error('خطأ في معالجة دفعة العميل:', error);
        showAlert('حدث خطأ أثناء معالجة الدفعة', 'error');
    }
}

// التحقق من صحة البريد الإلكتروني
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// ===== وظائف إدارة الموردين =====

// تحميل الموردين
function loadSuppliers() {
    try {
        let suppliers;
        try {
            suppliers = db.exec(`
                SELECT s.id, s.name, s.phone, s.address, s.email, s.balance, s.created_at,
                       COALESCE(SUM(pi.total_amount - pi.paid_amount), 0) as outstanding_balance
                FROM suppliers s
                LEFT JOIN purchase_invoices pi ON s.id = pi.supplier_id
                GROUP BY s.id
                ORDER BY s.name
            `);
        } catch (joinError) {
            // في حالة عدم وجود جدول فواتير الشراء، نحمل الموردين فقط
            console.warn('تحميل الموردين بدون فواتير الشراء:', joinError);
            suppliers = db.exec(`
                SELECT id, name, phone, address, email, balance, created_at, 0 as outstanding_balance
                FROM suppliers
                ORDER BY name
            `);
        }

        const tbody = document.getElementById('suppliersTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (suppliers[0]?.values) {
            suppliers[0].values.forEach(supplier => {
                // ترتيب الأعمدة المصحح: id, name, phone, address, email, balance, created_at, outstanding_balance
                const [id, name, phone, address, email, balance, created_at, outstanding_balance] = supplier;

                console.log('بيانات المورد:', { id, name, phone, email, address }); // للتشخيص

                const row = `
                    <tr ${outstanding_balance > 0 ? 'class="has-debt"' : ''}>
                        <td>${name}</td>
                        <td>${phone || '-'}</td>
                        <td>${email || '-'}</td>
                        <td>${address || '-'}</td>
                        <td class="${outstanding_balance > 0 ? 'text-danger' : 'text-success'}">
                            ${parseFloat(outstanding_balance).toFixed(2)} ريال
                        </td>
                        <td>${new Date(created_at).toLocaleDateString('ar-SA')}</td>
                        <td>
                            <button class="btn-edit" onclick="editSupplier(${id})" title="تعديل">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-view" onclick="viewSupplierDetails(${id})" title="التفاصيل">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn-success" onclick="createPurchaseInvoice(${id})" title="فاتورة شراء">
                                <i class="fas fa-shopping-cart"></i>
                            </button>
                            <button class="btn-warning" onclick="recordSupplierPayment(${id})" title="تسجيل دفعة">
                                <i class="fas fa-money-bill"></i>
                            </button>
                            <button class="btn-delete" onclick="deleteSupplier(${id})" title="حذف">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">لا توجد موردين</td></tr>';
        }

        console.log('تم تحميل الموردين بنجاح');
    } catch (error) {
        console.error('خطأ في تحميل الموردين:', error);
        showAlert('خطأ في تحميل الموردين', 'error');
    }
}

// تصفية الموردين
function filterSuppliers() {
    const searchText = document.getElementById('supplierSearch').value.toLowerCase();
    const rows = document.querySelectorAll('#suppliersTableBody tr');

    rows.forEach(row => {
        if (row.cells.length < 7) return;

        const name = row.cells[0].textContent.toLowerCase();
        const phone = row.cells[1].textContent.toLowerCase();
        const email = row.cells[2].textContent.toLowerCase();

        const matches = name.includes(searchText) ||
                       phone.includes(searchText) ||
                       email.includes(searchText);

        row.style.display = matches ? '' : 'none';
    });
}

// عرض نافذة إضافة مورد
function showAddSupplierModal() {
    showSupplierModal();
}

// عرض نافذة المورد (إضافة أو تعديل)
function showSupplierModal(supplierId = null) {
    let supplier = null;

    if (supplierId) {
        const result = db.exec('SELECT id, name, phone, address, email FROM suppliers WHERE id = ?', [supplierId]);
        if (result[0]?.values[0]) {
            const [id, name, phone, address, email] = result[0].values[0];
            supplier = { id, name, phone, email, address };
        }
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${supplier ? 'تعديل المورد' : 'إضافة مورد جديد'}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <form id="supplierForm" class="modal-body">
                <div class="form-group">
                    <label for="supplierName">اسم المورد *</label>
                    <input type="text" id="supplierName" required value="${supplier?.name || ''}">
                </div>
                <div class="form-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div class="form-group">
                        <label for="supplierPhone">رقم الهاتف</label>
                        <input type="tel" id="supplierPhone" value="${supplier?.phone || ''}">
                    </div>
                    <div class="form-group">
                        <label for="supplierEmail">البريد الإلكتروني</label>
                        <input type="email" id="supplierEmail" value="${supplier?.email || ''}">
                    </div>
                </div>
                <div class="form-group">
                    <label for="supplierAddress">العنوان</label>
                    <textarea id="supplierAddress" rows="3">${supplier?.address || ''}</textarea>
                </div>
            </form>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                <button type="submit" form="supplierForm" class="btn-primary">${supplier ? 'تحديث' : 'إضافة'}</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('supplierForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveSupplier(supplier?.id);
    });

    setTimeout(() => {
        document.getElementById('supplierName').focus();
    }, 100);
}

// حفظ المورد
function saveSupplier(supplierId = null) {
    const formData = {
        name: document.getElementById('supplierName').value.trim(),
        phone: document.getElementById('supplierPhone').value.trim(),
        email: document.getElementById('supplierEmail').value.trim(),
        address: document.getElementById('supplierAddress').value.trim()
    };

    if (!formData.name) {
        showAlert('يرجى إدخال اسم المورد', 'error');
        return;
    }

    if (formData.email && !isValidEmail(formData.email)) {
        showAlert('يرجى إدخال بريد إلكتروني صحيح', 'error');
        return;
    }

    try {
        if (supplierId) {
            db.exec(`
                UPDATE suppliers SET name = ?, phone = ?, email = ?, address = ?
                WHERE id = ?
            `, [formData.name, formData.phone, formData.email, formData.address, supplierId]);

            showAlert('تم تحديث المورد بنجاح', 'success');
        } else {
            db.exec(`
                INSERT INTO suppliers (name, phone, email, address)
                VALUES (?, ?, ?, ?)
            `, [formData.name, formData.phone, formData.email, formData.address]);

            showAlert('تم إضافة المورد بنجاح', 'success');
        }

        saveDatabase();
        document.querySelector('.modal').remove();
        loadSuppliers();

    } catch (error) {
        console.error('خطأ في حفظ المورد:', error);
        showAlert('حدث خطأ أثناء حفظ المورد', 'error');
    }
}

// تعديل المورد
function editSupplier(supplierId) {
    showSupplierModal(supplierId);
}

// حذف المورد
function deleteSupplier(supplierId) {
    if (!confirm('هل أنت متأكد من حذف هذا المورد؟')) {
        return;
    }

    try {
        // التحقق من وجود فواتير شراء
        const invoices = db.exec('SELECT COUNT(*) as count FROM purchase_invoices WHERE supplier_id = ?', [supplierId]);
        const invoiceCount = invoices[0]?.values[0][0] || 0;

        if (invoiceCount > 0) {
            if (!confirm(`يوجد ${invoiceCount} فاتورة شراء مرتبطة بهذا المورد. هل تريد المتابعة؟`)) {
                return;
            }
        }

        db.exec('DELETE FROM suppliers WHERE id = ?', [supplierId]);
        saveDatabase();
        showAlert('تم حذف المورد بنجاح', 'success');
        loadSuppliers();

    } catch (error) {
        console.error('خطأ في حذف المورد:', error);
        showAlert('حدث خطأ أثناء حذف المورد', 'error');
    }
}

// عرض تفاصيل المورد
function viewSupplierDetails(supplierId) {
    try {
        // جلب بيانات المورد
        const supplierResult = db.exec('SELECT * FROM suppliers WHERE id = ?', [supplierId]);
        if (!supplierResult[0]?.values[0]) {
            showAlert('المورد غير موجود', 'error');
            return;
        }

        const [id, name, phone, address, email, balance, created_at] = supplierResult[0].values[0];

        // جلب فواتير الشراء للمورد
        let invoicesResult;
        try {
            invoicesResult = db.exec(`
                SELECT invoice_number, total_amount, paid_amount, payment_type, created_at,
                       (total_amount - paid_amount) as remaining
                FROM purchase_invoices
                WHERE supplier_id = ?
                ORDER BY created_at DESC
            `, [supplierId]);
        } catch (invoiceError) {
            console.warn('لا توجد فواتير شراء للمورد:', invoiceError);
            invoicesResult = [{ values: [] }];
        }

        // حساب الإحصائيات
        let statsResult;
        try {
            statsResult = db.exec(`
                SELECT
                    COUNT(*) as total_invoices,
                    COALESCE(SUM(total_amount), 0) as total_purchases,
                    COALESCE(SUM(paid_amount), 0) as total_paid,
                    COALESCE(SUM(total_amount - paid_amount), 0) as total_outstanding
                FROM purchase_invoices
                WHERE supplier_id = ?
            `, [supplierId]);
        } catch (statsError) {
            console.warn('خطأ في حساب إحصائيات المورد:', statsError);
            statsResult = [{ values: [[0, 0, 0, 0]] }];
        }

        const [totalInvoices, totalPurchases, totalPaid, totalOutstanding] = statsResult[0]?.values[0] || [0, 0, 0, 0];

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 900px;">
                <div class="modal-header">
                    <h3>تفاصيل المورد: ${name}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <!-- معلومات المورد -->
                    <div class="supplier-info" style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                            <div>
                                <strong>الاسم:</strong> ${name}<br>
                                <strong>الهاتف:</strong> ${phone || 'غير محدد'}<br>
                                <strong>البريد:</strong> ${email || 'غير محدد'}
                            </div>
                            <div>
                                <strong>العنوان:</strong> ${address || 'غير محدد'}<br>
                                <strong>تاريخ التسجيل:</strong> ${new Date(created_at).toLocaleDateString('ar-SA')}
                            </div>
                        </div>
                    </div>

                    <!-- الإحصائيات -->
                    <div class="supplier-stats" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
                        <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: #1976d2;">إجمالي فواتير الشراء</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: #1976d2;">${totalInvoices}</div>
                        </div>
                        <div style="background: #f3e5f5; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: #7b1fa2;">إجمالي المشتريات</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: #7b1fa2;">${parseFloat(totalPurchases).toFixed(2)} ريال</div>
                        </div>
                        <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: #388e3c;">المبلغ المدفوع</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: #388e3c;">${parseFloat(totalPaid).toFixed(2)} ريال</div>
                        </div>
                        <div style="background: ${totalOutstanding > 0 ? '#ffebee' : '#e8f5e8'}; padding: 15px; border-radius: 8px; text-align: center;">
                            <h4 style="margin: 0 0 10px 0; color: ${totalOutstanding > 0 ? '#d32f2f' : '#388e3c'};">الرصيد المستحق</h4>
                            <div style="font-size: 1.5rem; font-weight: bold; color: ${totalOutstanding > 0 ? '#d32f2f' : '#388e3c'};">${parseFloat(totalOutstanding).toFixed(2)} ريال</div>
                        </div>
                    </div>

                    <!-- قائمة فواتير الشراء -->
                    <div class="supplier-invoices">
                        <h4 style="margin: 0 0 15px 0; color: #2c3e50;">سجل فواتير الشراء</h4>
                        ${invoicesResult[0]?.values?.length > 0 ? `
                            <div style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                                <table style="width: 100%; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background: #f8f9fa;">
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">رقم الفاتورة</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">المبلغ الإجمالي</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">المبلغ المدفوع</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">المتبقي</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">طريقة الدفع</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">التاريخ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${invoicesResult[0].values.map(invoice => {
                                            const [invoiceNumber, totalAmount, paidAmount, paymentType, invoiceDate, remaining] = invoice;
                                            return `
                                                <tr style="border-bottom: 1px solid #f1f3f4;">
                                                    <td style="padding: 10px;">${invoiceNumber}</td>
                                                    <td style="padding: 10px;">${parseFloat(totalAmount).toFixed(2)} ريال</td>
                                                    <td style="padding: 10px;">${parseFloat(paidAmount).toFixed(2)} ريال</td>
                                                    <td style="padding: 10px; color: ${remaining > 0 ? '#dc3545' : '#28a745'}; font-weight: bold;">
                                                        ${parseFloat(remaining).toFixed(2)} ريال
                                                    </td>
                                                    <td style="padding: 10px;">
                                                        <span style="padding: 4px 8px; border-radius: 4px; font-size: 0.8rem;
                                                              background: ${paymentType === 'cash' ? '#d4edda' : paymentType === 'credit' ? '#fff3cd' : '#cce5ff'};
                                                              color: ${paymentType === 'cash' ? '#155724' : paymentType === 'credit' ? '#856404' : '#004085'};">
                                                            ${paymentType === 'cash' ? 'نقدي' : paymentType === 'credit' ? 'آجل' : 'بطاقة'}
                                                        </span>
                                                    </td>
                                                    <td style="padding: 10px;">${new Date(invoiceDate).toLocaleDateString('ar-SA')}</td>
                                                </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            </div>
                        ` : '<p style="text-align: center; color: #7f8c8d; padding: 20px;">لا توجد فواتير شراء لهذا المورد</p>'}
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-success" onclick="createPurchaseInvoice(${supplierId})">
                        <i class="fas fa-shopping-cart"></i> فاتورة شراء جديدة
                    </button>
                    ${totalOutstanding > 0 ? `
                        <button type="button" class="btn-warning" onclick="recordSupplierPayment(${supplierId})">
                            <i class="fas fa-money-bill"></i> تسجيل دفعة
                        </button>
                    ` : ''}
                    <button type="button" class="btn-primary" onclick="editSupplier(${supplierId})">
                        <i class="fas fa-edit"></i> تعديل البيانات
                    </button>
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

    } catch (error) {
        console.error('خطأ في عرض تفاصيل المورد:', error);
        showAlert('حدث خطأ أثناء عرض تفاصيل المورد', 'error');
    }
}

// إنشاء فاتورة شراء
function createPurchaseInvoice(supplierId) {
    try {
        // جلب بيانات المورد
        const supplierResult = db.exec('SELECT name FROM suppliers WHERE id = ?', [supplierId]);
        if (!supplierResult[0]?.values[0]) {
            showAlert('المورد غير موجود', 'error');
            return;
        }

        const supplierName = supplierResult[0].values[0][0];

        // جلب المنتجات المتاحة
        const productsResult = db.exec(`
            SELECT id, code, name, purchase_price, quantity
            FROM products
            ORDER BY name
        `);

        // إنشاء رقم فاتورة جديد
        const invoiceNumber = generatePurchaseInvoiceNumber();

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px; max-height: 90vh;">
                <div class="modal-header">
                    <h3>فاتورة شراء جديدة - ${supplierName}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body" style="max-height: 70vh; overflow-y: auto;">
                    <form id="purchaseInvoiceForm">
                        <!-- معلومات الفاتورة -->
                        <div class="invoice-header" style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                                <div class="form-group">
                                    <label for="purchaseInvoiceNumber">رقم الفاتورة</label>
                                    <input type="text" id="purchaseInvoiceNumber" value="${invoiceNumber}" readonly>
                                </div>
                                <div class="form-group">
                                    <label for="purchaseInvoiceDate">تاريخ الفاتورة</label>
                                    <input type="date" id="purchaseInvoiceDate" value="${new Date().toISOString().split('T')[0]}" required>
                                </div>
                                <div class="form-group">
                                    <label for="purchasePaymentType">طريقة الدفع</label>
                                    <select id="purchasePaymentType">
                                        <option value="cash">نقدي</option>
                                        <option value="credit">آجل</option>
                                        <option value="card">بطاقة</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <!-- إضافة منتجات -->
                        <div class="add-product-section" style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                            <h5 style="margin: 0 0 15px 0; color: #1976d2;">إضافة منتج للفاتورة</h5>
                            <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr auto; gap: 10px; align-items: end;">
                                <div class="form-group" style="margin-bottom: 0;">
                                    <label for="productSelect">المنتج</label>
                                    <select id="productSelect">
                                        <option value="">اختر المنتج</option>
                                        ${productsResult[0]?.values ? productsResult[0].values.map(product => {
                                            const [id, code, name, purchasePrice] = product;
                                            return `<option value="${id}" data-code="${code}" data-price="${purchasePrice}">${name} (${code})</option>`;
                                        }).join('') : ''}
                                    </select>
                                </div>
                                <div class="form-group" style="margin-bottom: 0;">
                                    <label for="productQuantity">الكمية</label>
                                    <input type="number" id="productQuantity" min="1" value="1">
                                </div>
                                <div class="form-group" style="margin-bottom: 0;">
                                    <label for="productPrice">سعر الوحدة</label>
                                    <input type="number" id="productPrice" step="0.01" min="0">
                                </div>
                                <div class="form-group" style="margin-bottom: 0;">
                                    <label>الإجمالي</label>
                                    <input type="text" id="productTotal" readonly style="background: #f8f9fa;">
                                </div>
                                <div>
                                    <button type="button" class="btn-success" onclick="addProductToPurchaseInvoice()" style="margin-top: 5px;">
                                        <i class="fas fa-plus"></i>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- جدول المنتجات -->
                        <div class="invoice-items" style="margin-bottom: 20px;">
                            <h5 style="margin: 0 0 15px 0; color: #2c3e50;">منتجات الفاتورة</h5>
                            <div style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                                <table id="purchaseInvoiceItemsTable" style="width: 100%; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background: #f8f9fa;">
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">المنتج</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">الكود</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">الكمية</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">سعر الوحدة</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">الإجمالي</th>
                                            <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">إجراء</th>
                                        </tr>
                                    </thead>
                                    <tbody id="purchaseInvoiceItemsBody">
                                        <tr>
                                            <td colspan="6" style="padding: 20px; text-align: center; color: #7f8c8d;">لم يتم إضافة منتجات بعد</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- إجماليات الفاتورة -->
                        <div class="invoice-totals" style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
                            <div style="display: grid; grid-template-columns: 1fr auto; gap: 20px; align-items: center;">
                                <div class="form-group">
                                    <label for="purchaseNotes">ملاحظات</label>
                                    <textarea id="purchaseNotes" rows="3" placeholder="ملاحظات إضافية..."></textarea>
                                </div>
                                <div style="text-align: left;">
                                    <div style="margin-bottom: 10px;">
                                        <label style="display: inline-block; width: 120px;">المجموع الفرعي:</label>
                                        <span id="purchaseSubtotal" style="font-weight: bold; font-size: 1.1rem;">0.00 ريال</span>
                                    </div>
                                    <div style="margin-bottom: 10px;">
                                        <label style="display: inline-block; width: 120px;">الخصم:</label>
                                        <input type="number" id="purchaseDiscount" value="0" step="0.01" min="0"
                                               style="width: 100px; margin-left: 10px;" onchange="updatePurchaseTotals()">
                                        <span>ريال</span>
                                    </div>
                                    <div style="border-top: 2px solid #667eea; padding-top: 10px;">
                                        <label style="display: inline-block; width: 120px; font-weight: bold;">الإجمالي النهائي:</label>
                                        <span id="purchaseFinalTotal" style="font-weight: bold; font-size: 1.3rem; color: #667eea;">0.00 ريال</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                    <button type="button" class="btn-primary" onclick="savePurchaseInvoice(${supplierId})">
                        <i class="fas fa-save"></i> حفظ الفاتورة
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // ربط الأحداث
        bindPurchaseInvoiceEvents();

    } catch (error) {
        console.error('خطأ في إنشاء فاتورة الشراء:', error);
        showAlert('حدث خطأ أثناء إنشاء فاتورة الشراء', 'error');
    }
}

// توليد رقم فاتورة شراء جديد
function generatePurchaseInvoiceNumber() {
    try {
        const result = db.exec('SELECT COUNT(*) as count FROM purchase_invoices');
        const count = result[0]?.values[0][0] || 0;
        return `PUR-${String(count + 1).padStart(4, '0')}`;
    } catch (error) {
        return `PUR-${Date.now()}`;
    }
}

// ربط أحداث فاتورة الشراء
function bindPurchaseInvoiceEvents() {
    // تحديث السعر عند اختيار المنتج
    document.getElementById('productSelect').addEventListener('change', function() {
        const selectedOption = this.options[this.selectedIndex];
        const price = selectedOption.getAttribute('data-price');
        document.getElementById('productPrice').value = price || '';
        updateProductTotal();
    });

    // تحديث الإجمالي عند تغيير الكمية أو السعر
    document.getElementById('productQuantity').addEventListener('input', updateProductTotal);
    document.getElementById('productPrice').addEventListener('input', updateProductTotal);
}

// تحديث إجمالي المنتج
function updateProductTotal() {
    const quantity = parseFloat(document.getElementById('productQuantity').value) || 0;
    const price = parseFloat(document.getElementById('productPrice').value) || 0;
    const total = quantity * price;
    document.getElementById('productTotal').value = total.toFixed(2) + ' ريال';
}

// إضافة منتج لفاتورة الشراء
function addProductToPurchaseInvoice() {
    const productSelect = document.getElementById('productSelect');
    const quantity = parseFloat(document.getElementById('productQuantity').value);
    const price = parseFloat(document.getElementById('productPrice').value);

    if (!productSelect.value) {
        showAlert('يرجى اختيار منتج', 'error');
        return;
    }

    if (!quantity || quantity <= 0) {
        showAlert('يرجى إدخال كمية صحيحة', 'error');
        return;
    }

    if (!price || price <= 0) {
        showAlert('يرجى إدخال سعر صحيح', 'error');
        return;
    }

    const selectedOption = productSelect.options[productSelect.selectedIndex];
    const productId = productSelect.value;
    const productName = selectedOption.text.split(' (')[0];
    const productCode = selectedOption.getAttribute('data-code');
    const total = quantity * price;

    // التحقق من عدم تكرار المنتج
    const existingRows = document.querySelectorAll('#purchaseInvoiceItemsBody tr[data-product-id]');
    for (const row of existingRows) {
        if (row.getAttribute('data-product-id') === productId) {
            showAlert('هذا المنتج موجود بالفعل في الفاتورة', 'error');
            return;
        }
    }

    // إضافة المنتج للجدول
    const tbody = document.getElementById('purchaseInvoiceItemsBody');

    // إزالة رسالة "لم يتم إضافة منتجات"
    if (tbody.children.length === 1 && !tbody.children[0].hasAttribute('data-product-id')) {
        tbody.innerHTML = '';
    }

    const row = document.createElement('tr');
    row.setAttribute('data-product-id', productId);
    row.innerHTML = `
        <td style="padding: 10px; border-bottom: 1px solid #f1f3f4;">${productName}</td>
        <td style="padding: 10px; border-bottom: 1px solid #f1f3f4;">${productCode}</td>
        <td style="padding: 10px; border-bottom: 1px solid #f1f3f4;">${quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #f1f3f4;">${price.toFixed(2)} ريال</td>
        <td style="padding: 10px; border-bottom: 1px solid #f1f3f4;">${total.toFixed(2)} ريال</td>
        <td style="padding: 10px; border-bottom: 1px solid #f1f3f4;">
            <button type="button" class="btn-delete" onclick="removePurchaseInvoiceItem(this)" title="حذف">
                <i class="fas fa-trash"></i>
            </button>
        </td>
    `;

    tbody.appendChild(row);

    // مسح النموذج
    productSelect.value = '';
    document.getElementById('productQuantity').value = '1';
    document.getElementById('productPrice').value = '';
    document.getElementById('productTotal').value = '';

    // تحديث الإجماليات
    updatePurchaseTotals();

    showAlert('تم إضافة المنتج بنجاح', 'success');
}

// حذف منتج من فاتورة الشراء
function removePurchaseInvoiceItem(button) {
    if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
        const row = button.closest('tr');
        row.remove();

        // إضافة رسالة إذا لم تعد هناك منتجات
        const tbody = document.getElementById('purchaseInvoiceItemsBody');
        if (tbody.children.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="padding: 20px; text-align: center; color: #7f8c8d;">لم يتم إضافة منتجات بعد</td>
                </tr>
            `;
        }

        updatePurchaseTotals();
        showAlert('تم حذف المنتج', 'success');
    }
}

// تحديث إجماليات فاتورة الشراء
function updatePurchaseTotals() {
    const rows = document.querySelectorAll('#purchaseInvoiceItemsBody tr[data-product-id]');
    let subtotal = 0;

    rows.forEach(row => {
        const totalCell = row.cells[4].textContent;
        const total = parseFloat(totalCell.replace(' ريال', ''));
        subtotal += total;
    });

    const discount = parseFloat(document.getElementById('purchaseDiscount').value) || 0;
    const finalTotal = subtotal - discount;

    document.getElementById('purchaseSubtotal').textContent = subtotal.toFixed(2) + ' ريال';
    document.getElementById('purchaseFinalTotal').textContent = finalTotal.toFixed(2) + ' ريال';
}

// حفظ فاتورة الشراء
function savePurchaseInvoice(supplierId) {
    try {
        const invoiceNumber = document.getElementById('purchaseInvoiceNumber').value;
        const invoiceDate = document.getElementById('purchaseInvoiceDate').value;
        const paymentType = document.getElementById('purchasePaymentType').value;
        const notes = document.getElementById('purchaseNotes').value.trim();
        const discount = parseFloat(document.getElementById('purchaseDiscount').value) || 0;

        // التحقق من وجود منتجات
        const itemRows = document.querySelectorAll('#purchaseInvoiceItemsBody tr[data-product-id]');
        if (itemRows.length === 0) {
            showAlert('يرجى إضافة منتج واحد على الأقل', 'error');
            return;
        }

        // حساب الإجماليات
        let subtotal = 0;
        const items = [];

        itemRows.forEach(row => {
            const productId = row.getAttribute('data-product-id');
            const quantity = parseFloat(row.cells[2].textContent);
            const unitPrice = parseFloat(row.cells[3].textContent.replace(' ريال', ''));
            const totalPrice = parseFloat(row.cells[4].textContent.replace(' ريال', ''));

            items.push({
                productId: parseInt(productId),
                quantity: quantity,
                unitPrice: unitPrice,
                totalPrice: totalPrice
            });

            subtotal += totalPrice;
        });

        const finalTotal = subtotal - discount;
        const paidAmount = paymentType === 'cash' ? finalTotal : 0;

        // حفظ الفاتورة
        db.exec(`
            INSERT INTO purchase_invoices
            (invoice_number, supplier_id, total_amount, paid_amount, payment_type, discount, notes, user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [invoiceNumber, supplierId, finalTotal, paidAmount, paymentType, discount, notes, currentUser.id]);

        // الحصول على ID الفاتورة المحفوظة
        const invoiceResult = db.exec('SELECT last_insert_rowid() as id');
        const invoiceId = invoiceResult[0].values[0][0];

        // حفظ عناصر الفاتورة وتحديث المخزون
        items.forEach(item => {
            // حفظ عنصر الفاتورة
            db.exec(`
                INSERT INTO purchase_invoice_items
                (invoice_id, product_id, quantity, unit_price, total_price)
                VALUES (?, ?, ?, ?, ?)
            `, [invoiceId, item.productId, item.quantity, item.unitPrice, item.totalPrice]);

            // تحديث كمية المنتج في المخزون
            db.exec(`
                UPDATE products
                SET quantity = quantity + ?, purchase_price = ?
                WHERE id = ?
            `, [item.quantity, item.unitPrice, item.productId]);
        });

        saveDatabase();
        showAlert('تم حفظ فاتورة الشراء بنجاح', 'success');

        // إغلاق النافذة وتحديث البيانات
        document.querySelector('.modal').remove();
        loadSuppliers();
        loadProducts();
        updateDashboard();

        // عرض خيار طباعة الفاتورة
        if (confirm('تم حفظ الفاتورة بنجاح. هل تريد طباعتها؟')) {
            printPurchaseInvoice(invoiceId);
        }

    } catch (error) {
        console.error('خطأ في حفظ فاتورة الشراء:', error);
        showAlert('حدث خطأ أثناء حفظ فاتورة الشراء', 'error');
    }
}

// طباعة فاتورة الشراء
function printPurchaseInvoice(invoiceId) {
    try {
        // جلب بيانات الفاتورة
        const invoiceResult = db.exec(`
            SELECT pi.*, s.name as supplier_name, s.phone as supplier_phone, s.address as supplier_address
            FROM purchase_invoices pi
            JOIN suppliers s ON pi.supplier_id = s.id
            WHERE pi.id = ?
        `, [invoiceId]);

        if (!invoiceResult[0]?.values[0]) {
            showAlert('الفاتورة غير موجودة', 'error');
            return;
        }

        const invoice = invoiceResult[0].values[0];
        const [id, invoiceNumber, supplierId, totalAmount, paidAmount, paymentType, discount, notes, userId, createdAt, supplierName, supplierPhone, supplierAddress] = invoice;

        // جلب عناصر الفاتورة
        const itemsResult = db.exec(`
            SELECT pii.*, p.name as product_name, p.code as product_code
            FROM purchase_invoice_items pii
            JOIN products p ON pii.product_id = p.id
            WHERE pii.invoice_id = ?
        `, [invoiceId]);

        // إنشاء نافذة الطباعة
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="UTF-8">
                <title>فاتورة شراء - ${invoiceNumber}</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; direction: rtl; }
                    .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
                    .invoice-info { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
                    .supplier-info { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
                    th { background-color: #f5f5f5; }
                    .totals { text-align: left; margin-top: 20px; }
                    .total-row { margin: 5px 0; }
                    .final-total { font-weight: bold; font-size: 1.2em; border-top: 2px solid #333; padding-top: 10px; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>فاتورة شراء</h1>
                    <h2>${localStorage.getItem('companyName') || 'نظام إدارة المبيعات'}</h2>
                </div>

                <div class="invoice-info">
                    <div>
                        <strong>رقم الفاتورة:</strong> ${invoiceNumber}<br>
                        <strong>التاريخ:</strong> ${new Date(createdAt).toLocaleDateString('ar-SA')}<br>
                        <strong>طريقة الدفع:</strong> ${paymentType === 'cash' ? 'نقدي' : paymentType === 'credit' ? 'آجل' : 'بطاقة'}
                    </div>
                    <div class="supplier-info">
                        <strong>بيانات المورد:</strong><br>
                        ${supplierName}<br>
                        ${supplierPhone || ''}<br>
                        ${supplierAddress || ''}
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>المنتج</th>
                            <th>الكود</th>
                            <th>الكمية</th>
                            <th>سعر الوحدة</th>
                            <th>الإجمالي</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsResult[0]?.values ? itemsResult[0].values.map(item => {
                            const [, , productId, quantity, unitPrice, totalPrice, productName, productCode] = item;
                            return `
                                <tr>
                                    <td>${productName}</td>
                                    <td>${productCode}</td>
                                    <td>${quantity}</td>
                                    <td>${parseFloat(unitPrice).toFixed(2)} ريال</td>
                                    <td>${parseFloat(totalPrice).toFixed(2)} ريال</td>
                                </tr>
                            `;
                        }).join('') : ''}
                    </tbody>
                </table>

                <div class="totals">
                    <div class="total-row">المجموع الفرعي: ${(parseFloat(totalAmount) + parseFloat(discount)).toFixed(2)} ريال</div>
                    <div class="total-row">الخصم: ${parseFloat(discount).toFixed(2)} ريال</div>
                    <div class="total-row final-total">الإجمالي النهائي: ${parseFloat(totalAmount).toFixed(2)} ريال</div>
                    <div class="total-row">المبلغ المدفوع: ${parseFloat(paidAmount).toFixed(2)} ريال</div>
                    <div class="total-row">المتبقي: ${(parseFloat(totalAmount) - parseFloat(paidAmount)).toFixed(2)} ريال</div>
                </div>

                ${notes ? `<div style="margin-top: 20px;"><strong>ملاحظات:</strong> ${notes}</div>` : ''}

                <div style="margin-top: 40px; text-align: center; font-size: 0.9em; color: #666;">
                    تم إنشاء هذه الفاتورة بواسطة نظام إدارة المبيعات
                </div>
            </body>
            </html>
        `);

        printWindow.document.close();
        printWindow.print();

    } catch (error) {
        console.error('خطأ في طباعة فاتورة الشراء:', error);
        showAlert('حدث خطأ أثناء طباعة الفاتورة', 'error');
    }
}

// تسجيل دفعة للمورد
function recordSupplierPayment(supplierId) {
    try {
        // جلب بيانات المورد والرصيد المستحق
        let supplierResult;
        try {
            supplierResult = db.exec(`
                SELECT s.name, COALESCE(SUM(pi.total_amount - pi.paid_amount), 0) as outstanding
                FROM suppliers s
                LEFT JOIN purchase_invoices pi ON s.id = pi.supplier_id
                WHERE s.id = ?
                GROUP BY s.id
            `, [supplierId]);
        } catch (supplierError) {
            // في حالة عدم وجود فواتير، نحمل اسم المورد فقط
            console.warn('تحميل المورد بدون فواتير:', supplierError);
            supplierResult = db.exec(`
                SELECT name, 0 as outstanding
                FROM suppliers
                WHERE id = ?
            `, [supplierId]);
        }

        if (!supplierResult[0]?.values[0]) {
            showAlert('المورد غير موجود', 'error');
            return;
        }

        const [supplierName, outstandingBalance] = supplierResult[0].values[0];

        if (outstandingBalance <= 0) {
            showAlert('لا يوجد رصيد مستحق على هذا المورد', 'info');
            return;
        }

        // جلب فواتير الشراء غير المدفوعة
        const unpaidInvoicesResult = db.exec(`
            SELECT id, invoice_number, total_amount, paid_amount, (total_amount - paid_amount) as remaining
            FROM purchase_invoices
            WHERE supplier_id = ? AND (total_amount - paid_amount) > 0
            ORDER BY created_at ASC
        `, [supplierId]);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3>تسجيل دفعة للمورد: ${supplierName}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <form id="supplierPaymentForm" class="modal-body">
                    <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;">
                        <h4 style="margin: 0; color: #856404;">إجمالي الرصيد المستحق: ${parseFloat(outstandingBalance).toFixed(2)} ريال</h4>
                    </div>

                    <div class="form-group">
                        <label for="supplierPaymentAmount">مبلغ الدفعة *</label>
                        <input type="number" id="supplierPaymentAmount" step="0.01" min="0.01" max="${outstandingBalance}" required>
                        <small style="color: #7f8c8d;">الحد الأقصى: ${parseFloat(outstandingBalance).toFixed(2)} ريال</small>
                    </div>

                    <div class="form-group">
                        <label for="supplierPaymentMethod">طريقة الدفع</label>
                        <select id="supplierPaymentMethod">
                            <option value="cash">نقدي</option>
                            <option value="card">بطاقة</option>
                            <option value="transfer">تحويل بنكي</option>
                            <option value="check">شيك</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label for="supplierPaymentNotes">ملاحظات</label>
                        <textarea id="supplierPaymentNotes" rows="3" placeholder="ملاحظات إضافية..."></textarea>
                    </div>

                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="supplierAutoDistribute" checked>
                            توزيع المبلغ تلقائياً على الفواتير (الأقدم أولاً)
                        </label>
                    </div>

                    ${unpaidInvoicesResult[0]?.values?.length > 0 ? `
                        <div class="unpaid-invoices" style="margin-top: 20px;">
                            <h5 style="color: #2c3e50; margin-bottom: 10px;">فواتير الشراء غير المدفوعة:</h5>
                            <div style="max-height: 200px; overflow-y: auto; border: 1px solid #e1e8ed; border-radius: 8px;">
                                <table style="width: 100%; border-collapse: collapse;">
                                    <thead>
                                        <tr style="background: #f8f9fa; position: sticky; top: 0;">
                                            <th style="padding: 8px; text-align: right; border-bottom: 1px solid #e1e8ed;">الفاتورة</th>
                                            <th style="padding: 8px; text-align: right; border-bottom: 1px solid #e1e8ed;">المتبقي</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${unpaidInvoicesResult[0].values.map(invoice => {
                                            const [invoiceId, invoiceNumber, totalAmount, paidAmount, remaining] = invoice;
                                            return `
                                                <tr>
                                                    <td style="padding: 8px; border-bottom: 1px solid #f1f3f4;">${invoiceNumber}</td>
                                                    <td style="padding: 8px; border-bottom: 1px solid #f1f3f4; color: #dc3545; font-weight: bold;">
                                                        ${parseFloat(remaining).toFixed(2)} ريال
                                                    </td>
                                                </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ` : ''}
                </form>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                    <button type="submit" form="supplierPaymentForm" class="btn-success">
                        <i class="fas fa-check"></i> تسجيل الدفعة
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('supplierPaymentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            processSupplierPayment(supplierId, unpaidInvoicesResult[0]?.values || []);
        });

        setTimeout(() => {
            document.getElementById('supplierPaymentAmount').focus();
        }, 100);

    } catch (error) {
        console.error('خطأ في تسجيل دفعة المورد:', error);
        showAlert('حدث خطأ أثناء تسجيل دفعة المورد', 'error');
    }
}

// معالجة دفعة المورد
function processSupplierPayment(supplierId, unpaidInvoices) {
    const paymentAmount = parseFloat(document.getElementById('supplierPaymentAmount').value);
    const paymentMethod = document.getElementById('supplierPaymentMethod').value;
    const paymentNotes = document.getElementById('supplierPaymentNotes').value.trim();
    const autoDistribute = document.getElementById('supplierAutoDistribute').checked;

    if (!paymentAmount || paymentAmount <= 0) {
        showAlert('يرجى إدخال مبلغ صحيح', 'error');
        return;
    }

    try {
        let remainingPayment = paymentAmount;

        if (autoDistribute && unpaidInvoices.length > 0) {
            // توزيع المبلغ تلقائياً على الفواتير
            for (const invoice of unpaidInvoices) {
                if (remainingPayment <= 0) break;

                const [invoiceId, , , currentPaid, remaining] = invoice;
                const invoiceRemaining = parseFloat(remaining);
                const paymentForThisInvoice = Math.min(remainingPayment, invoiceRemaining);
                const newPaidAmount = parseFloat(currentPaid) + paymentForThisInvoice;

                // تحديث الفاتورة
                db.exec('UPDATE purchase_invoices SET paid_amount = ? WHERE id = ?', [newPaidAmount, invoiceId]);

                remainingPayment -= paymentForThisInvoice;
            }
        }

        saveDatabase();
        showAlert(`تم تسجيل دفعة بمبلغ ${paymentAmount.toFixed(2)} ريال بنجاح`, 'success');

        document.querySelector('.modal').remove();
        loadSuppliers();
        updateDashboard();

    } catch (error) {
        console.error('خطأ في معالجة دفعة المورد:', error);
        showAlert('حدث خطأ أثناء معالجة الدفعة', 'error');
    }
}



// ===== وظائف نظام البيع =====

// متغيرات نظام البيع
let currentSaleItems = [];
let currentSaleTotal = 0;
let currentCustomer = null;
let salesInvoiceNumber = '';

// تهيئة نظام البيع
function initSalesSystem() {
    try {
        // إنشاء رقم فاتورة جديد
        generateSalesInvoiceNumber();

        // تعيين التاريخ الحالي
        document.getElementById('salesInvoiceDate').value = new Date().toISOString().split('T')[0];

        // تحميل المنتجات
        loadSalesProducts();

        // تحميل العملاء
        loadSalesCustomers();

        // تحميل الفئات
        loadSalesCategories();

        // مسح الفاتورة الحالية
        clearCurrentSale();

        // تفعيل اختصارات لوحة المفاتيح
        setupSalesKeyboardShortcuts();

        console.log('تم تهيئة نظام البيع بنجاح');

    } catch (error) {
        console.error('خطأ في تهيئة نظام البيع:', error);
        showAlert('حدث خطأ في تهيئة نظام البيع', 'error');
    }
}

// توليد رقم فاتورة بيع جديد
function generateSalesInvoiceNumber() {
    try {
        const result = db.exec('SELECT COUNT(*) as count FROM sales_invoices');
        const count = result[0]?.values[0][0] || 0;
        salesInvoiceNumber = `INV-${String(count + 1).padStart(4, '0')}`;
        document.getElementById('salesInvoiceNumber').value = salesInvoiceNumber;
    } catch (error) {
        salesInvoiceNumber = `INV-${Date.now()}`;
        document.getElementById('salesInvoiceNumber').value = salesInvoiceNumber;
    }
}

// تحميل المنتجات لنظام البيع
function loadSalesProducts() {
    try {
        const products = db.exec(`
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.quantity > 0
            ORDER BY p.name
        `);

        const grid = document.getElementById('salesProductsGrid');
        if (!grid) return;

        grid.innerHTML = '';

        if (products[0]?.values) {
            products[0].values.forEach(product => {
                const [id, code, name, category_id, purchase_price, selling_price, quantity, min_quantity, created_at, category_name] = product;

                const isLowStock = quantity <= min_quantity;

                const productCard = document.createElement('div');
                productCard.className = `product-card ${isLowStock ? 'low-stock' : ''}`;
                productCard.onclick = () => addProductToSale(id, name, selling_price, quantity);

                productCard.innerHTML = `
                    <div class="product-image">
                        <i class="fas fa-box"></i>
                    </div>
                    <div class="product-info">
                        <h4 class="product-name">${name}</h4>
                        <div class="product-code">${code}</div>
                        <div class="product-price">${parseFloat(selling_price).toFixed(2)} ريال</div>
                        <div class="product-stock ${quantity > min_quantity ? 'in-stock' : 'low-stock'}">
                            متوفر: ${quantity}
                        </div>
                        ${category_name ? `<div class="product-category">${category_name}</div>` : ''}
                    </div>
                `;

                grid.appendChild(productCard);
            });
        } else {
            grid.innerHTML = `
                <div class="no-products">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>لا توجد منتجات متاحة</p>
                    <small>تأكد من وجود منتجات في المخزون</small>
                </div>
            `;
        }

    } catch (error) {
        console.error('خطأ في تحميل منتجات البيع:', error);
        document.getElementById('salesProductsGrid').innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-circle"></i>
                <p>خطأ في تحميل المنتجات</p>
            </div>
        `;
    }
}

// تحميل العملاء لنظام البيع
function loadSalesCustomers() {
    try {
        const customers = db.exec('SELECT id, name, phone FROM customers ORDER BY name');
        const select = document.getElementById('salesCustomerSelect');

        if (select && customers[0]?.values) {
            // الاحتفاظ بالخيار الافتراضي
            select.innerHTML = '<option value="">عميل نقدي</option>';

            customers[0].values.forEach(customer => {
                const [id, name, phone] = customer;
                const option = document.createElement('option');
                option.value = id;
                option.textContent = `${name}${phone ? ` - ${phone}` : ''}`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('خطأ في تحميل عملاء البيع:', error);
    }
}

// تحميل الفئات لنظام البيع
function loadSalesCategories() {
    try {
        const categories = db.exec('SELECT * FROM categories ORDER BY name');
        const select = document.getElementById('salesCategoryFilter');

        if (select && categories[0]?.values) {
            select.innerHTML = '<option value="">جميع الفئات</option>';

            categories[0].values.forEach(category => {
                const [id, name] = category;
                const option = document.createElement('option');
                option.value = id;
                option.textContent = name;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('خطأ في تحميل فئات البيع:', error);
    }
}

// البحث في المنتجات
function searchSalesProducts() {
    const searchTerm = document.getElementById('salesProductSearch').value.toLowerCase();
    const categoryFilter = document.getElementById('salesCategoryFilter').value;

    if (searchTerm.length === 0 && !categoryFilter) {
        loadSalesProducts();
        return;
    }

    try {
        let query = `
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.quantity > 0
        `;

        const params = [];

        if (searchTerm) {
            query += ` AND (LOWER(p.name) LIKE ? OR LOWER(p.code) LIKE ?)`;
            params.push(`%${searchTerm}%`, `%${searchTerm}%`);
        }

        if (categoryFilter) {
            query += ` AND p.category_id = ?`;
            params.push(categoryFilter);
        }

        query += ` ORDER BY p.name`;

        const products = db.exec(query, params);
        displaySearchResults(products[0]?.values || []);

    } catch (error) {
        console.error('خطأ في البحث:', error);
    }
}

// عرض نتائج البحث
function displaySearchResults(products) {
    const grid = document.getElementById('salesProductsGrid');
    grid.innerHTML = '';

    if (products.length === 0) {
        grid.innerHTML = `
            <div class="no-results">
                <i class="fas fa-search"></i>
                <p>لا توجد نتائج</p>
                <small>جرب البحث بكلمات أخرى</small>
            </div>
        `;
        return;
    }

    products.forEach(product => {
        const [id, code, name, category_id, purchase_price, selling_price, quantity, min_quantity, created_at, category_name] = product;

        const isLowStock = quantity <= min_quantity;

        const productCard = document.createElement('div');
        productCard.className = `product-card ${isLowStock ? 'low-stock' : ''}`;
        productCard.onclick = () => addProductToSale(id, name, selling_price, quantity);

        productCard.innerHTML = `
            <div class="product-image">
                <i class="fas fa-box"></i>
            </div>
            <div class="product-info">
                <h4 class="product-name">${name}</h4>
                <div class="product-code">${code}</div>
                <div class="product-price">${parseFloat(selling_price).toFixed(2)} ريال</div>
                <div class="product-stock ${quantity > min_quantity ? 'in-stock' : 'low-stock'}">
                    متوفر: ${quantity}
                </div>
                ${category_name ? `<div class="product-category">${category_name}</div>` : ''}
            </div>
        `;

        grid.appendChild(productCard);
    });
}

// تصفية المنتجات
function filterSalesProducts() {
    searchSalesProducts();
}

// عرض المنتجات المتوفرة فقط
function showOnlyAvailable() {
    loadSalesProducts();
}

// التعامل مع اختصارات لوحة المفاتيح في البحث
function handleSearchKeydown(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        const searchTerm = event.target.value.trim();

        if (searchTerm) {
            // البحث السريع بالكود
            quickAddByCode(searchTerm);
        }
    }
}

// إضافة سريعة بالكود
function quickAddByCode(code) {
    try {
        const result = db.exec(`
            SELECT id, name, selling_price, quantity
            FROM products
            WHERE LOWER(code) = LOWER(?) AND quantity > 0
        `, [code]);

        if (result[0]?.values?.length > 0) {
            const [id, name, selling_price, quantity] = result[0].values[0];
            addProductToSale(id, name, selling_price, quantity);

            // مسح البحث
            document.getElementById('salesProductSearch').value = '';
            loadSalesProducts();
        } else {
            showAlert('لم يتم العثور على منتج بهذا الكود', 'warning');
        }
    } catch (error) {
        console.error('خطأ في البحث السريع:', error);
    }
}

// تركيز على البحث
function focusSearch() {
    document.getElementById('salesProductSearch').focus();
}

// ===== إدارة عناصر الفاتورة =====

// إضافة منتج للفاتورة
function addProductToSale(productId, productName, price, availableQuantity) {
    // التحقق من وجود المنتج في الفاتورة
    const existingItemIndex = currentSaleItems.findIndex(item => item.productId === productId);

    if (existingItemIndex !== -1) {
        // زيادة الكمية إذا كان المنتج موجود
        const currentQuantity = currentSaleItems[existingItemIndex].quantity;

        if (currentQuantity < availableQuantity) {
            currentSaleItems[existingItemIndex].quantity += 1;
            currentSaleItems[existingItemIndex].total = currentSaleItems[existingItemIndex].quantity * price;
            updateSaleDisplay();
            showAlert(`تم زيادة كمية ${productName}`, 'success');
        } else {
            showAlert('الكمية المطلوبة غير متوفرة في المخزون', 'warning');
        }
    } else {
        // إضافة منتج جديد
        const newItem = {
            productId: productId,
            productName: productName,
            price: parseFloat(price),
            quantity: 1,
            total: parseFloat(price),
            availableQuantity: availableQuantity
        };

        currentSaleItems.push(newItem);
        updateSaleDisplay();
        showAlert(`تم إضافة ${productName} للفاتورة`, 'success');
    }
}

// تحديث عرض الفاتورة
function updateSaleDisplay() {
    const container = document.getElementById('salesInvoiceItems');

    if (currentSaleItems.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>لم يتم إضافة منتجات بعد</p>
                <small>اضغط على المنتجات لإضافتها للفاتورة</small>
            </div>
        `;
    } else {
        container.innerHTML = currentSaleItems.map((item, index) => `
            <div class="invoice-item">
                <div class="item-info">
                    <div class="item-name">${item.productName}</div>
                    <div class="item-details">${item.price.toFixed(2)} ريال × ${item.quantity}</div>
                </div>
                <div class="item-quantity">
                    <button class="qty-btn" onclick="decreaseQuantity(${index})" ${item.quantity <= 1 ? 'disabled' : ''}>
                        <i class="fas fa-minus"></i>
                    </button>
                    <input type="number" class="qty-input" value="${item.quantity}"
                           onchange="updateQuantity(${index}, this.value)"
                           min="1" max="${item.availableQuantity}">
                    <button class="qty-btn" onclick="increaseQuantity(${index})" ${item.quantity >= item.availableQuantity ? 'disabled' : ''}>
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <div class="item-total">${item.total.toFixed(2)} ريال</div>
                <button class="item-remove" onclick="removeItemFromSale(${index})" title="حذف">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');
    }

    updateSalesTotals();
    updateItemsCount();
    updateCompleteButton();
}

// زيادة الكمية
function increaseQuantity(index) {
    const item = currentSaleItems[index];
    if (item.quantity < item.availableQuantity) {
        item.quantity += 1;
        item.total = item.quantity * item.price;
        updateSaleDisplay();
    } else {
        showAlert('الكمية المطلوبة غير متوفرة في المخزون', 'warning');
    }
}

// تقليل الكمية
function decreaseQuantity(index) {
    const item = currentSaleItems[index];
    if (item.quantity > 1) {
        item.quantity -= 1;
        item.total = item.quantity * item.price;
        updateSaleDisplay();
    }
}

// تحديث الكمية يدوياً
function updateQuantity(index, newQuantity) {
    const quantity = parseInt(newQuantity);
    const item = currentSaleItems[index];

    if (quantity < 1) {
        showAlert('الكمية يجب أن تكون أكبر من صفر', 'error');
        updateSaleDisplay();
        return;
    }

    if (quantity > item.availableQuantity) {
        showAlert('الكمية المطلوبة غير متوفرة في المخزون', 'warning');
        updateSaleDisplay();
        return;
    }

    item.quantity = quantity;
    item.total = item.quantity * item.price;
    updateSaleDisplay();
}

// حذف عنصر من الفاتورة
function removeItemFromSale(index) {
    const item = currentSaleItems[index];
    if (confirm(`هل تريد حذف ${item.productName} من الفاتورة؟`)) {
        currentSaleItems.splice(index, 1);
        updateSaleDisplay();
        showAlert('تم حذف المنتج من الفاتورة', 'info');
    }
}

// تحديث الإجماليات
function updateSalesTotals() {
    const subtotal = currentSaleItems.reduce((sum, item) => sum + item.total, 0);
    const discount = parseFloat(document.getElementById('salesDiscount').value) || 0;
    const total = subtotal - discount;

    document.getElementById('salesSubtotal').textContent = subtotal.toFixed(2) + ' ريال';
    document.getElementById('salesTotal').textContent = total.toFixed(2) + ' ريال';

    currentSaleTotal = total;

    // تحديث المبلغ المدفوع إذا كان نقدي
    const paymentType = document.getElementById('salesPaymentType').value;
    if (paymentType === 'cash') {
        document.getElementById('salesPaidAmount').value = total.toFixed(2);
        calculateChange();
    }
}

// تحديث عدد الأصناف
function updateItemsCount() {
    const itemsCount = currentSaleItems.length;
    const totalQuantity = currentSaleItems.reduce((sum, item) => sum + item.quantity, 0);

    document.getElementById('salesItemsCount').textContent = itemsCount;
    document.getElementById('salesTotalQuantity').textContent = totalQuantity;
    document.querySelector('.items-count').textContent = `${itemsCount} عنصر`;
}

// تحديث زر إتمام البيع
function updateCompleteButton() {
    const button = document.querySelector('.btn-complete-sale');
    const hasItems = currentSaleItems.length > 0;
    const hasValidTotal = currentSaleTotal > 0;

    button.disabled = !(hasItems && hasValidTotal);
}

// ===== وظائف الدفع =====

// تحديث خيارات الدفع
function updatePaymentOptions() {
    const paymentType = document.getElementById('salesPaymentType').value;
    const paymentDetails = document.getElementById('paymentDetails');
    const paidAmountInput = document.getElementById('salesPaidAmount');

    switch (paymentType) {
        case 'cash':
            paymentDetails.style.display = 'block';
            paidAmountInput.value = currentSaleTotal.toFixed(2);
            paidAmountInput.readOnly = false;
            calculateChange();
            break;

        case 'card':
            paymentDetails.style.display = 'block';
            paidAmountInput.value = currentSaleTotal.toFixed(2);
            paidAmountInput.readOnly = true;
            document.getElementById('changeDisplay').style.display = 'none';
            break;

        case 'credit':
            paymentDetails.style.display = 'block';
            paidAmountInput.value = '0.00';
            paidAmountInput.readOnly = true;
            document.getElementById('changeDisplay').style.display = 'none';
            break;

        case 'mixed':
            paymentDetails.style.display = 'block';
            paidAmountInput.value = '';
            paidAmountInput.readOnly = false;
            document.getElementById('changeDisplay').style.display = 'none';
            break;
    }
}

// حساب الباقي
function calculateChange() {
    const total = currentSaleTotal;
    const paid = parseFloat(document.getElementById('salesPaidAmount').value) || 0;
    const change = paid - total;

    const changeDisplay = document.getElementById('changeDisplay');
    const changeAmount = document.getElementById('changeAmount');

    if (change > 0) {
        changeDisplay.style.display = 'flex';
        changeAmount.textContent = change.toFixed(2) + ' ريال';
        changeAmount.style.color = '#28a745';
    } else if (change < 0) {
        changeDisplay.style.display = 'flex';
        changeAmount.textContent = Math.abs(change).toFixed(2) + ' ريال (مطلوب)';
        changeAmount.style.color = '#dc3545';
    } else {
        changeDisplay.style.display = 'none';
    }
}

// تحديث معلومات العميل
function updateCustomerInfo() {
    const customerId = document.getElementById('salesCustomerSelect').value;
    const customerInfo = document.getElementById('customerInfo');

    if (!customerId) {
        customerInfo.style.display = 'none';
        currentCustomer = null;
        return;
    }

    try {
        const result = db.exec(`
            SELECT c.*, COALESCE(SUM(si.total_amount - si.paid_amount), 0) as balance
            FROM customers c
            LEFT JOIN sales_invoices si ON c.id = si.customer_id
            WHERE c.id = ?
            GROUP BY c.id
        `, [customerId]);

        if (result[0]?.values?.length > 0) {
            const [id, name, phone, email, address, , created_at, balance] = result[0].values[0];

            currentCustomer = { id, name, phone, email, address, balance };

            document.getElementById('customerPhone').textContent = phone || 'لا يوجد رقم';
            document.getElementById('customerBalance').textContent = `الرصيد: ${parseFloat(balance).toFixed(2)} ريال`;

            customerInfo.style.display = 'block';
        }
    } catch (error) {
        console.error('خطأ في تحميل معلومات العميل:', error);
        customerInfo.style.display = 'none';
    }
}

// إتمام البيع
function completeSale() {
    if (currentSaleItems.length === 0) {
        showAlert('لا يمكن إتمام بيع فارغ', 'error');
        return;
    }

    if (currentSaleTotal <= 0) {
        showAlert('إجمالي الفاتورة يجب أن يكون أكبر من صفر', 'error');
        return;
    }

    const paymentType = document.getElementById('salesPaymentType').value;
    const paidAmount = parseFloat(document.getElementById('salesPaidAmount').value) || 0;
    const customerId = document.getElementById('salesCustomerSelect').value || null;

    // التحقق من المبلغ المدفوع
    if (paymentType === 'cash' && paidAmount < currentSaleTotal) {
        showAlert('المبلغ المدفوع أقل من إجمالي الفاتورة', 'error');
        return;
    }

    if (confirm('هل تريد إتمام عملية البيع؟')) {
        try {
            // حفظ الفاتورة
            saveSaleInvoice(customerId, paymentType, paidAmount);

            // طباعة الفاتورة
            if (confirm('هل تريد طباعة الفاتورة؟')) {
                printSaleInvoice();
            }

            // مسح الفاتورة الحالية
            clearCurrentSale();

            showAlert('تم إتمام البيع بنجاح', 'success');

        } catch (error) {
            console.error('خطأ في إتمام البيع:', error);
            showAlert('حدث خطأ أثناء إتمام البيع', 'error');
        }
    }
}

// حفظ فاتورة البيع
function saveSaleInvoice(customerId, paymentType, paidAmount) {
    try {
        const discount = parseFloat(document.getElementById('salesDiscount').value) || 0;
        const subtotal = currentSaleItems.reduce((sum, item) => sum + item.total, 0);
        const totalAmount = subtotal - discount;

        // إدراج الفاتورة الرئيسية
        db.exec(`
            INSERT INTO sales_invoices (
                invoice_number, customer_id, total_amount, paid_amount,
                payment_type, user_id, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
        `, [
            salesInvoiceNumber,
            customerId,
            totalAmount,
            paidAmount,
            paymentType,
            1 // معرف المستخدم الافتراضي
        ]);

        // الحصول على معرف الفاتورة
        const invoiceResult = db.exec('SELECT last_insert_rowid() as id');
        const invoiceId = invoiceResult[0].values[0][0];

        // إدراج عناصر الفاتورة
        currentSaleItems.forEach(item => {
            db.exec(`
                INSERT INTO sales_invoice_items (
                    invoice_id, product_id, quantity, unit_price, total_price
                ) VALUES (?, ?, ?, ?, ?)
            `, [
                invoiceId,
                item.productId,
                item.quantity,
                item.price,
                item.total
            ]);

            // تحديث كمية المنتج في المخزون
            db.exec(`
                UPDATE products
                SET quantity = quantity - ?
                WHERE id = ?
            `, [item.quantity, item.productId]);
        });

        // حفظ قاعدة البيانات
        saveDatabase();

        // تحديث المخزون
        if (typeof loadProducts === 'function') {
            loadProducts();
        }

        console.log('تم حفظ فاتورة البيع بنجاح');

    } catch (error) {
        console.error('خطأ في حفظ فاتورة البيع:', error);
        throw error;
    }
}

// طباعة فاتورة البيع
function printSaleInvoice() {
    const printWindow = window.open('', '_blank');
    const customerName = currentCustomer ? currentCustomer.name : 'عميل نقدي';
    const date = new Date().toLocaleDateString('ar-SA');
    const time = new Date().toLocaleTimeString('ar-SA');

    const printContent = `
        <!DOCTYPE html>
        <html dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>فاتورة بيع - ${salesInvoiceNumber}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; direction: rtl; }
                .header { text-align: center; margin-bottom: 30px; }
                .invoice-info { display: flex; justify-content: space-between; margin-bottom: 20px; }
                .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: center; }
                .items-table th { background-color: #f5f5f5; }
                .totals { text-align: left; }
                .total-line { margin: 5px 0; }
                .final-total { font-weight: bold; font-size: 1.2em; border-top: 2px solid #333; padding-top: 10px; }
                @media print { body { margin: 0; } }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>فاتورة بيع</h1>
                <h2>نظام المحاسبة</h2>
            </div>

            <div class="invoice-info">
                <div>
                    <strong>رقم الفاتورة:</strong> ${salesInvoiceNumber}<br>
                    <strong>العميل:</strong> ${customerName}
                </div>
                <div>
                    <strong>التاريخ:</strong> ${date}<br>
                    <strong>الوقت:</strong> ${time}
                </div>
            </div>

            <table class="items-table">
                <thead>
                    <tr>
                        <th>المنتج</th>
                        <th>الكمية</th>
                        <th>السعر</th>
                        <th>الإجمالي</th>
                    </tr>
                </thead>
                <tbody>
                    ${currentSaleItems.map(item => `
                        <tr>
                            <td>${item.productName}</td>
                            <td>${item.quantity}</td>
                            <td>${item.price.toFixed(2)} ريال</td>
                            <td>${item.total.toFixed(2)} ريال</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <div class="totals">
                <div class="total-line">المجموع الفرعي: ${currentSaleItems.reduce((sum, item) => sum + item.total, 0).toFixed(2)} ريال</div>
                <div class="total-line">الخصم: ${(parseFloat(document.getElementById('salesDiscount').value) || 0).toFixed(2)} ريال</div>
                <div class="total-line final-total">الإجمالي النهائي: ${currentSaleTotal.toFixed(2)} ريال</div>
            </div>

            <div style="margin-top: 30px; text-align: center;">
                <p>شكراً لتعاملكم معنا</p>
            </div>
        </body>
        </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
}

// مسح الفاتورة الحالية
function clearCurrentSale() {
    currentSaleItems = [];
    currentSaleTotal = 0;
    currentCustomer = null;

    // إعادة تعيين النموذج
    document.getElementById('salesCustomerSelect').value = '';
    document.getElementById('salesDiscount').value = '0';
    document.getElementById('salesPaymentType').value = 'cash';
    document.getElementById('salesPaidAmount').value = '';

    // إخفاء معلومات العميل
    document.getElementById('customerInfo').style.display = 'none';
    document.getElementById('changeDisplay').style.display = 'none';

    // توليد رقم فاتورة جديد
    generateSalesInvoiceNumber();

    // تحديث العرض
    updateSaleDisplay();
    updatePaymentOptions();

    console.log('تم مسح الفاتورة الحالية');
}

// ===== وظائف إضافية =====

// عرض سجل المبيعات
function showSalesHistory() {
    try {
        const sales = db.exec(`
            SELECT si.*, c.name as customer_name
            FROM sales_invoices si
            LEFT JOIN customers c ON si.customer_id = c.id
            ORDER BY si.created_at DESC
            LIMIT 50
        `);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content large-modal">
                <div class="modal-header">
                    <h3><i class="fas fa-history"></i> سجل المبيعات</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="table-container">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>رقم الفاتورة</th>
                                    <th>العميل</th>
                                    <th>الإجمالي</th>
                                    <th>المدفوع</th>
                                    <th>طريقة الدفع</th>
                                    <th>التاريخ</th>
                                    <th>الإجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${sales[0]?.values ? sales[0].values.map(sale => {
                                    const [id, invoice_number, customer_id, total_amount, paid_amount, payment_type, user_id, created_at, customer_name] = sale;
                                    return `
                                        <tr>
                                            <td>${invoice_number}</td>
                                            <td>${customer_name || 'عميل نقدي'}</td>
                                            <td>${parseFloat(total_amount).toFixed(2)} ريال</td>
                                            <td>${parseFloat(paid_amount).toFixed(2)} ريال</td>
                                            <td>${getPaymentTypeText(payment_type)}</td>
                                            <td>${new Date(created_at).toLocaleDateString('ar-SA')}</td>
                                            <td>
                                                <button class="btn-sm btn-info" onclick="viewSaleDetails(${id})" title="عرض التفاصيل">
                                                    <i class="fas fa-eye"></i>
                                                </button>
                                                <button class="btn-sm btn-secondary" onclick="reprintSaleInvoice(${id})" title="إعادة طباعة">
                                                    <i class="fas fa-print"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    `;
                                }).join('') : '<tr><td colspan="7">لا توجد مبيعات</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

    } catch (error) {
        console.error('خطأ في عرض سجل المبيعات:', error);
        showAlert('حدث خطأ في عرض سجل المبيعات', 'error');
    }
}

// الحصول على نص طريقة الدفع
function getPaymentTypeText(type) {
    const types = {
        'cash': 'نقدي',
        'card': 'بطاقة',
        'credit': 'آجل',
        'mixed': 'مختلط'
    };
    return types[type] || type;
}

// إضافة عميل سريع
function showQuickAddCustomer() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-user-plus"></i> إضافة عميل سريع</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <form onsubmit="saveQuickCustomer(event)">
                    <div class="form-group">
                        <label for="quickCustomerName">اسم العميل *</label>
                        <input type="text" id="quickCustomerName" required>
                    </div>
                    <div class="form-group">
                        <label for="quickCustomerPhone">رقم الهاتف</label>
                        <input type="tel" id="quickCustomerPhone">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                        <button type="submit" class="btn-primary">حفظ وإضافة</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    document.getElementById('quickCustomerName').focus();
}

// حفظ العميل السريع
function saveQuickCustomer(event) {
    event.preventDefault();

    const name = document.getElementById('quickCustomerName').value.trim();
    const phone = document.getElementById('quickCustomerPhone').value.trim();

    if (!name) {
        showAlert('اسم العميل مطلوب', 'error');
        return;
    }

    try {
        db.exec(`
            INSERT INTO customers (name, phone, email, address)
            VALUES (?, ?, '', '')
        `, [name, phone]);

        saveDatabase();

        // إعادة تحميل العملاء
        loadSalesCustomers();

        // اختيار العميل الجديد
        const result = db.exec('SELECT last_insert_rowid() as id');
        const customerId = result[0].values[0][0];
        document.getElementById('salesCustomerSelect').value = customerId;
        updateCustomerInfo();

        // إغلاق النافذة
        document.querySelector('.modal').remove();

        showAlert('تم إضافة العميل بنجاح', 'success');

    } catch (error) {
        console.error('خطأ في إضافة العميل:', error);
        showAlert('حدث خطأ في إضافة العميل', 'error');
    }
}

// تعليق البيع
function holdSale() {
    if (currentSaleItems.length === 0) {
        showAlert('لا يوجد عناصر للتعليق', 'warning');
        return;
    }

    // حفظ البيع المعلق في التخزين المحلي
    const heldSale = {
        items: currentSaleItems,
        customer: currentCustomer,
        customerId: document.getElementById('salesCustomerSelect').value,
        discount: document.getElementById('salesDiscount').value,
        timestamp: Date.now()
    };

    const heldSales = JSON.parse(localStorage.getItem('heldSales') || '[]');
    heldSales.push(heldSale);
    localStorage.setItem('heldSales', JSON.stringify(heldSales));

    clearCurrentSale();
    showAlert('تم تعليق البيع بنجاح', 'info');
}

// إعداد اختصارات لوحة المفاتيح
function setupSalesKeyboardShortcuts() {
    document.addEventListener('keydown', function(event) {
        // تجاهل الاختصارات إذا كان المستخدم يكتب في حقل
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
            return;
        }

        switch(event.key) {
            case 'F1':
                event.preventDefault();
                focusSearch();
                break;
            case 'F2':
                event.preventDefault();
                if (currentSaleItems.length > 0) {
                    completeSale();
                }
                break;
            case 'F3':
                event.preventDefault();
                clearCurrentSale();
                break;
            case 'F4':
                event.preventDefault();
                holdSale();
                break;
        }
    });
}

// ===== وظائف التقارير =====

// تقرير المبيعات
function showSalesReport() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
            <div class="modal-header">
                <h3>تقرير المبيعات</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="report-filters" style="display: flex; gap: 15px; margin-bottom: 20px; align-items: center;">
                    <label>من تاريخ:</label>
                    <input type="date" id="salesFromDate" value="${new Date(Date.now() - 30*24*60*60*1000).toISOString().split('T')[0]}">
                    <label>إلى تاريخ:</label>
                    <input type="date" id="salesToDate" value="${new Date().toISOString().split('T')[0]}">
                    <button class="btn-primary" onclick="generateSalesReport()">تحديث التقرير</button>
                </div>
                <div id="salesReportContent">
                    <p style="text-align: center; color: #7f8c8d;">اضغط على "تحديث التقرير" لعرض البيانات</p>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    generateSalesReport();
}

// توليد تقرير المبيعات
function generateSalesReport() {
    const fromDate = document.getElementById('salesFromDate').value;
    const toDate = document.getElementById('salesToDate').value;

    try {
        // إحصائيات عامة
        const totalSales = db.exec(`
            SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total, COALESCE(SUM(paid_amount), 0) as paid
            FROM sales_invoices
            WHERE DATE(created_at) BETWEEN ? AND ?
        `, [fromDate, toDate]);

        const [invoiceCount, totalAmount, paidAmount] = totalSales[0]?.values[0] || [0, 0, 0];

        const content = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">إجمالي الفواتير</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #667eea;">${invoiceCount}</div>
                </div>
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">إجمالي المبيعات</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #667eea;">${parseFloat(totalAmount).toFixed(2)} ريال</div>
                </div>
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">المبلغ المحصل</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #28a745;">${parseFloat(paidAmount).toFixed(2)} ريال</div>
                </div>
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">المبلغ المتبقي</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #dc3545;">${(parseFloat(totalAmount) - parseFloat(paidAmount)).toFixed(2)} ريال</div>
                </div>
            </div>

            <p style="text-align: center; color: #7f8c8d; margin-top: 20px;">
                تقرير للفترة من ${new Date(fromDate).toLocaleDateString('ar-SA')} إلى ${new Date(toDate).toLocaleDateString('ar-SA')}
            </p>
        `;

        document.getElementById('salesReportContent').innerHTML = content;

    } catch (error) {
        console.error('خطأ في توليد تقرير المبيعات:', error);
        document.getElementById('salesReportContent').innerHTML = '<p style="text-align: center; color: #e74c3c;">حدث خطأ في توليد التقرير</p>';
    }
}

// تقرير المخزون
function showInventoryReport() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
            <div class="modal-header">
                <h3>تقرير المخزون</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <div id="inventoryReportContent">
                    <p style="text-align: center; color: #7f8c8d;">جاري تحميل التقرير...</p>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    generateInventoryReport();
}

// توليد تقرير المخزون
function generateInventoryReport() {
    try {
        // إحصائيات عامة
        const totalProducts = db.exec('SELECT COUNT(*) as count FROM products')[0]?.values[0][0] || 0;
        const lowStockProducts = db.exec('SELECT COUNT(*) as count FROM products WHERE quantity <= min_quantity')[0]?.values[0][0] || 0;
        const outOfStockProducts = db.exec('SELECT COUNT(*) as count FROM products WHERE quantity = 0')[0]?.values[0][0] || 0;
        const totalValue = db.exec('SELECT COALESCE(SUM(quantity * purchase_price), 0) as total FROM products')[0]?.values[0][0] || 0;

        // المنتجات قاربت على النفاد
        const lowStockItems = db.exec(`
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.quantity <= p.min_quantity
            ORDER BY p.quantity ASC
            LIMIT 10
        `);

        const content = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">إجمالي المنتجات</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #667eea;">${totalProducts}</div>
                </div>
                <div style="background: #fff3cd; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">منتجات قاربت على النفاد</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #ffc107;">${lowStockProducts}</div>
                </div>
                <div style="background: #f8d7da; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">منتجات نفدت</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #dc3545;">${outOfStockProducts}</div>
                </div>
                <div style="background: #d4edda; padding: 15px; border-radius: 8px; text-align: center;">
                    <h4 style="margin: 0 0 10px 0; color: #2c3e50;">قيمة المخزون</h4>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #28a745;">${parseFloat(totalValue).toFixed(2)} ريال</div>
                </div>
            </div>

            ${lowStockItems[0]?.values?.length > 0 ? `
                <h4 style="color: #2c3e50; margin: 20px 0 10px 0;">المنتجات التي تحتاج إعادة تموين:</h4>
                <div style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8f9fa;">
                                <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">اسم المنتج</th>
                                <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">الكود</th>
                                <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">الكمية المتاحة</th>
                                <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e1e8ed;">الحد الأدنى</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${lowStockItems[0].values.map(item => {
                                const [, code, name, , , , quantity, min_quantity] = item;
                                return `
                                    <tr style="border-bottom: 1px solid #f1f3f4;">
                                        <td style="padding: 10px;">${name}</td>
                                        <td style="padding: 10px;">${code}</td>
                                        <td style="padding: 10px; color: ${quantity === 0 ? '#dc3545' : '#ffc107'}; font-weight: bold;">${quantity}</td>
                                        <td style="padding: 10px;">${min_quantity}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            ` : '<p style="text-align: center; color: #28a745; margin-top: 20px;">جميع المنتجات متوفرة بكميات كافية</p>'}
        `;

        document.getElementById('inventoryReportContent').innerHTML = content;

    } catch (error) {
        console.error('خطأ في توليد تقرير المخزون:', error);
        document.getElementById('inventoryReportContent').innerHTML = '<p style="text-align: center; color: #e74c3c;">حدث خطأ في توليد التقرير</p>';
    }
}

// ===== وظائف الإعدادات =====

function showSettingsTab(tabName) {
    document.querySelectorAll('.settings-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    document.querySelectorAll('.settings-tab').forEach(tab => {
        tab.classList.remove('active');
    });

    document.getElementById(tabName + 'Settings').classList.add('active');
    document.querySelector(`[onclick="showSettingsTab('${tabName}')"]`).classList.add('active');
}

function saveGeneralSettings() {
    const companyName = document.getElementById('companyName').value;
    localStorage.setItem('companyName', companyName);
    showAlert('تم حفظ الإعدادات بنجاح', 'success');
}

function exportData() {
    try {
        const data = db.export();
        const buffer = Array.from(data);
        const jsonData = {
            database: buffer,
            settings: {
                companyName: localStorage.getItem('companyName') || 'نظام إدارة المبيعات'
            },
            exportDate: new Date().toISOString(),
            version: '1.0'
        };

        const blob = new Blob([JSON.stringify(jsonData)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showAlert('تم تصدير البيانات بنجاح', 'success');

    } catch (error) {
        console.error('خطأ في تصدير البيانات:', error);
        showAlert('حدث خطأ أثناء تصدير البيانات', 'error');
    }
}

// حذف جميع البيانات
function deleteAllData() {
    // تأكيد مضاعف لحماية البيانات
    if (!confirm('⚠️ تحذير: هذا الإجراء سيحذف جميع البيانات نهائياً!\n\nسيتم حذف:\n• جميع العملاء\n• جميع الموردين\n• جميع المنتجات\n• جميع الفواتير\n• جميع الفئات\n\nهل أنت متأكد من المتابعة؟')) {
        return;
    }

    if (!confirm('⚠️ تأكيد نهائي: هل أنت متأكد 100% من حذف جميع البيانات؟\n\nلا يمكن التراجع عن هذا الإجراء!')) {
        return;
    }

    try {
        // حذف جميع البيانات من جميع الجداول
        db.exec('DELETE FROM sales_invoice_items');
        db.exec('DELETE FROM sales_invoices');
        db.exec('DELETE FROM purchase_invoice_items');
        db.exec('DELETE FROM purchase_invoices');
        db.exec('DELETE FROM products');
        db.exec('DELETE FROM categories');
        db.exec('DELETE FROM customers');
        db.exec('DELETE FROM suppliers');

        // إعادة تعيين العدادات التلقائية
        db.exec('DELETE FROM sqlite_sequence');

        // حفظ التغييرات
        saveDatabase();

        showAlert('تم حذف جميع البيانات بنجاح', 'success');

        // تحديث جميع الواجهات
        updateDashboard();
        if (typeof loadProducts === 'function') loadProducts();
        if (typeof loadCustomers === 'function') loadCustomers();
        if (typeof loadSuppliers === 'function') loadSuppliers();

        // إعادة توجيه للوحة التحكم
        showSection('dashboard');

    } catch (error) {
        console.error('خطأ في حذف البيانات:', error);
        showAlert('حدث خطأ أثناء حذف البيانات', 'error');
    }
}

// ===== وظائف إضافية =====

// إضافة وظائف للموردين
function showAddSupplierModal() {
    showSupplierModal();
}

function showPurchaseInvoiceModal() {
    // عرض قائمة الموردين لاختيار مورد
    const suppliersResult = db.exec('SELECT id, name FROM suppliers ORDER BY name');

    if (!suppliersResult[0]?.values?.length) {
        showAlert('يجب إضافة مورد واحد على الأقل أولاً', 'error');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <div class="modal-header">
                <h3>اختيار المورد لفاتورة الشراء</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label for="selectSupplierForInvoice">اختر المورد *</label>
                    <select id="selectSupplierForInvoice" required>
                        <option value="">اختر المورد</option>
                        ${suppliersResult[0].values.map(supplier => {
                            const [id, name] = supplier;
                            return `<option value="${id}">${name}</option>`;
                        }).join('')}
                    </select>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                <button type="button" class="btn-primary" onclick="proceedWithPurchaseInvoice()">
                    <i class="fas fa-arrow-right"></i> متابعة
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

// المتابعة مع فاتورة الشراء
function proceedWithPurchaseInvoice() {
    const supplierId = document.getElementById('selectSupplierForInvoice').value;

    if (!supplierId) {
        showAlert('يرجى اختيار مورد', 'error');
        return;
    }

    document.querySelector('.modal').remove();
    createPurchaseInvoice(parseInt(supplierId));
}

// إضافة أنماط CSS للجداول
function addTableStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .low-stock-row {
            background-color: #fff3cd !important;
        }

        .has-debt {
            background-color: #f8d7da !important;
        }

        .text-success {
            color: #28a745 !important;
        }

        .text-warning {
            color: #ffc107 !important;
        }

        .text-danger {
            color: #dc3545 !important;
        }

        .btn-warning {
            background: #ffc107;
            color: #212529;
            padding: 6px 10px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            margin: 0 2px;
            font-size: 0.8rem;
            transition: all 0.3s;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }

        .btn-warning:hover {
            background: #e0a800;
            transform: translateY(-1px);
        }

        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
        }

        @media (max-width: 768px) {
            .form-row {
                grid-template-columns: 1fr;
            }
        }

        /* أنماط إضافية للموردين */
        .supplier-info {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
        }

        .supplier-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-bottom: 20px;
        }

        .stat-card {
            padding: 15px;
            border-radius: 8px;
            text-align: center;
        }

        .stat-card h4 {
            margin: 0 0 10px 0;
        }

        .stat-card .value {
            font-size: 1.5rem;
            font-weight: bold;
        }
    `;
    document.head.appendChild(style);
}

// تحديث الإحصائيات في لوحة التحكم
function updateDashboard() {
    try {
        // إجمالي المبيعات اليوم
        const today = new Date().toISOString().split('T')[0];
        const todaySales = db.exec(`
            SELECT COALESCE(SUM(total_amount), 0) as total
            FROM sales_invoices
            WHERE DATE(created_at) = ?
        `, [today]);
        const totalSales = todaySales[0]?.values[0][0] || 0;
        const totalSalesElement = document.getElementById('totalSales');
        if (totalSalesElement) {
            totalSalesElement.textContent = `${parseFloat(totalSales).toFixed(2)} ريال`;
        }

        // إجمالي المنتجات
        const products = db.exec('SELECT COUNT(*) as count FROM products');
        const totalProducts = products[0]?.values[0][0] || 0;
        const totalProductsElement = document.getElementById('totalProducts');
        if (totalProductsElement) {
            totalProductsElement.textContent = totalProducts;
        }

        // إجمالي العملاء
        const customers = db.exec('SELECT COUNT(*) as count FROM customers');
        const totalCustomers = customers[0]?.values[0][0] || 0;
        const totalCustomersElement = document.getElementById('totalCustomers');
        if (totalCustomersElement) {
            totalCustomersElement.textContent = totalCustomers;
        }

        // إجمالي الموردين
        const suppliers = db.exec('SELECT COUNT(*) as count FROM suppliers');
        const totalSuppliers = suppliers[0]?.values[0][0] || 0;
        const totalSuppliersElement = document.getElementById('totalSuppliers');
        if (totalSuppliersElement) {
            totalSuppliersElement.textContent = totalSuppliers;
        }

        // المنتجات قاربت على النفاد
        const lowStock = db.exec('SELECT COUNT(*) as count FROM products WHERE quantity <= min_quantity');
        const lowStockCount = lowStock[0]?.values[0][0] || 0;
        const lowStockElement = document.getElementById('lowStockItems');
        if (lowStockElement) {
            lowStockElement.textContent = lowStockCount;
        }

        console.log('تم تحديث لوحة التحكم');
    } catch (error) {
        console.error('خطأ في تحديث لوحة التحكم:', error);
    }
}





// إضافة الأنماط عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    addTableStyles();
    initSystem();
});
