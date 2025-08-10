// نظام إدارة المخزون
class InventoryManager {
    constructor() {
        this.products = [];
        this.categories = [];
        this.currentEditingProduct = null;
        this.init();
    }

    // تهيئة نظام المخزون
    init() {
        this.bindEvents();
        this.loadCategories();
        this.loadProducts();
    }

    // ربط الأحداث
    bindEvents() {
        // إضافة منتج جديد
        const addProductBtn = document.getElementById('addProductBtn');
        if (addProductBtn) {
            addProductBtn.addEventListener('click', () => {
                this.showProductModal();
            });
        }

        // البحث في المنتجات
        const productSearch = document.getElementById('productSearch');
        if (productSearch) {
            productSearch.addEventListener('input', (e) => {
                this.filterProducts(e.target.value);
            });
        }

        // تصفية حسب الفئة
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', (e) => {
                this.filterByCategory(e.target.value);
            });
        }
    }

    // تحميل الفئات
    async loadCategories() {
        try {
            // انتظار تهيئة قاعدة البيانات
            await this.waitForDatabase();

            this.categories = db.select('SELECT * FROM categories ORDER BY name');
            this.updateCategoryFilter();
            console.log('تم تحميل الفئات:', this.categories.length);
        } catch (error) {
            console.error('خطأ في تحميل الفئات:', error);
        }
    }

    // انتظار تهيئة قاعدة البيانات
    waitForDatabase() {
        return new Promise((resolve) => {
            if (db && db.db) {
                resolve();
            } else {
                document.addEventListener('databaseReady', resolve, { once: true });
            }
        });
    }

    // تحديث قائمة تصفية الفئات
    updateCategoryFilter() {
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.innerHTML = '<option value="">جميع الفئات</option>';
            this.categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                categoryFilter.appendChild(option);
            });
        }
    }

    // تحميل المنتجات
    async loadProducts() {
        try {
            // انتظار تهيئة قاعدة البيانات
            await this.waitForDatabase();

            const query = `
                SELECT p.*, c.name as category_name
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                ORDER BY p.name
            `;

            this.products = db.select(query);
            this.displayProducts();
            this.checkLowStock();
            console.log('تم تحميل المنتجات:', this.products.length);
        } catch (error) {
            console.error('خطأ في تحميل المنتجات:', error);
        }
    }

    // عرض المنتجات في الجدول
    displayProducts(productsToShow = null) {
        const products = productsToShow || this.products;
        const tbody = document.querySelector('#productsTable tbody');
        
        if (!tbody) return;

        tbody.innerHTML = '';

        products.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${product.code}</td>
                <td>${product.name}</td>
                <td>${product.category_name || 'غير محدد'}</td>
                <td>${product.purchase_price} ريال</td>
                <td>${product.selling_price} ريال</td>
                <td class="${product.quantity <= product.min_quantity ? 'low-stock' : ''}">${product.quantity}</td>
                <td>${product.min_quantity}</td>
                <td>
                    <button class="btn-edit" onclick="inventory.editProduct(${product.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" onclick="inventory.deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="btn-stock" onclick="inventory.adjustStock(${product.id})">
                        <i class="fas fa-plus-minus"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    // تصفية المنتجات حسب النص
    filterProducts(searchText) {
        const filtered = this.products.filter(product => 
            product.name.toLowerCase().includes(searchText.toLowerCase()) ||
            product.code.toLowerCase().includes(searchText.toLowerCase())
        );
        this.displayProducts(filtered);
    }

    // تصفية المنتجات حسب الفئة
    filterByCategory(categoryId) {
        if (!categoryId) {
            this.displayProducts();
            return;
        }

        const filtered = this.products.filter(product => 
            product.category_id == categoryId
        );
        this.displayProducts(filtered);
    }

    // عرض نافذة إضافة/تعديل المنتج
    showProductModal(product = null) {
        this.currentEditingProduct = product;
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${product ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="productForm" class="modal-body">
                    <div class="form-row">
                        <div class="form-group">
                            <label for="productCode">كود المنتج *</label>
                            <input type="text" id="productCode" required value="${product?.code || ''}">
                        </div>
                        <div class="form-group">
                            <label for="productName">اسم المنتج *</label>
                            <input type="text" id="productName" required value="${product?.name || ''}">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="productCategory">الفئة</label>
                            <select id="productCategory">
                                <option value="">اختر الفئة</option>
                                ${this.categories.map(cat => 
                                    `<option value="${cat.id}" ${product?.category_id == cat.id ? 'selected' : ''}>${cat.name}</option>`
                                ).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="productDescription">الوصف</label>
                            <input type="text" id="productDescription" value="${product?.description || ''}">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="purchasePrice">سعر الشراء *</label>
                            <input type="number" id="purchasePrice" step="0.01" required value="${product?.purchase_price || ''}">
                        </div>
                        <div class="form-group">
                            <label for="sellingPrice">سعر البيع *</label>
                            <input type="number" id="sellingPrice" step="0.01" required value="${product?.selling_price || ''}">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="initialQuantity">الكمية الأولية</label>
                            <input type="number" id="initialQuantity" value="${product?.quantity || 0}">
                        </div>
                        <div class="form-group">
                            <label for="minQuantity">الحد الأدنى للكمية</label>
                            <input type="number" id="minQuantity" value="${product?.min_quantity || 5}">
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

        // ربط حدث الإرسال
        document.getElementById('productForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProduct();
        });

        // ربط حدث الإغلاق
        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });

        // إغلاق النافذة عند النقر خارجها
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    // حفظ المنتج
    async saveProduct() {
        const formData = {
            code: document.getElementById('productCode').value.trim(),
            name: document.getElementById('productName').value.trim(),
            category_id: document.getElementById('productCategory').value || null,
            description: document.getElementById('productDescription').value.trim(),
            purchase_price: parseFloat(document.getElementById('purchasePrice').value),
            selling_price: parseFloat(document.getElementById('sellingPrice').value),
            quantity: parseInt(document.getElementById('initialQuantity').value) || 0,
            min_quantity: parseInt(document.getElementById('minQuantity').value) || 5
        };

        // التحقق من صحة البيانات
        if (!formData.code || !formData.name || !formData.purchase_price || !formData.selling_price) {
            auth.showAlert('يرجى ملء جميع الحقول المطلوبة', 'error');
            return;
        }

        let success = false;

        if (this.currentEditingProduct) {
            // تحديث المنتج
            success = db.run(`
                UPDATE products SET 
                code = ?, name = ?, category_id = ?, description = ?,
                purchase_price = ?, selling_price = ?, quantity = ?, min_quantity = ?
                WHERE id = ?
            `, [
                formData.code, formData.name, formData.category_id, formData.description,
                formData.purchase_price, formData.selling_price, formData.quantity, formData.min_quantity,
                this.currentEditingProduct.id
            ]);
        } else {
            // إضافة منتج جديد
            success = db.run(`
                INSERT INTO products (code, name, category_id, description, purchase_price, selling_price, quantity, min_quantity)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                formData.code, formData.name, formData.category_id, formData.description,
                formData.purchase_price, formData.selling_price, formData.quantity, formData.min_quantity
            ]);

            // تسجيل حركة المخزون الأولية
            if (success && formData.quantity > 0) {
                const productId = db.getLastInsertId();
                db.run(`
                    INSERT INTO inventory_movements (product_id, movement_type, quantity, reference_type, user_id)
                    VALUES (?, 'in', ?, 'initial', ?)
                `, [productId, formData.quantity, auth.getCurrentUser()?.id]);
            }
        }

        if (success) {
            auth.showAlert(this.currentEditingProduct ? 'تم تحديث المنتج بنجاح' : 'تم إضافة المنتج بنجاح', 'success');
            document.querySelector('.modal').remove();
            this.loadProducts();
        } else {
            auth.showAlert('حدث خطأ أثناء حفظ المنتج', 'error');
        }
    }

    // تعديل المنتج
    editProduct(productId) {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            this.showProductModal(product);
        }
    }

    // حذف المنتج
    async deleteProduct(productId) {
        if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
            return;
        }

        const success = db.run('DELETE FROM products WHERE id = ?', [productId]);
        
        if (success) {
            auth.showAlert('تم حذف المنتج بنجاح', 'success');
            this.loadProducts();
        } else {
            auth.showAlert('حدث خطأ أثناء حذف المنتج', 'error');
        }
    }

    // تعديل المخزون
    adjustStock(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>تعديل مخزون: ${product.name}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="stockForm" class="modal-body">
                    <div class="form-group">
                        <label>الكمية الحالية: ${product.quantity}</label>
                    </div>
                    <div class="form-group">
                        <label for="adjustmentType">نوع التعديل</label>
                        <select id="adjustmentType" required>
                            <option value="in">إضافة</option>
                            <option value="out">خصم</option>
                            <option value="adjustment">تعديل مباشر</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="adjustmentQuantity">الكمية</label>
                        <input type="number" id="adjustmentQuantity" required min="1">
                    </div>
                    <div class="form-group">
                        <label for="adjustmentNotes">ملاحظات</label>
                        <textarea id="adjustmentNotes" rows="3"></textarea>
                    </div>
                </form>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                    <button type="submit" form="stockForm" class="btn-primary">تطبيق</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // ربط الأحداث
        document.getElementById('stockForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.applyStockAdjustment(productId);
        });

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // تطبيق تعديل المخزون
    async applyStockAdjustment(productId) {
        const type = document.getElementById('adjustmentType').value;
        const quantity = parseInt(document.getElementById('adjustmentQuantity').value);
        const notes = document.getElementById('adjustmentNotes').value.trim();

        const product = this.products.find(p => p.id === productId);
        let newQuantity = product.quantity;

        switch (type) {
            case 'in':
                newQuantity += quantity;
                break;
            case 'out':
                newQuantity -= quantity;
                break;
            case 'adjustment':
                newQuantity = quantity;
                break;
        }

        if (newQuantity < 0) {
            auth.showAlert('لا يمكن أن تكون الكمية أقل من صفر', 'error');
            return;
        }

        // تحديث المنتج
        const updateSuccess = db.run(
            'UPDATE products SET quantity = ? WHERE id = ?',
            [newQuantity, productId]
        );

        // تسجيل حركة المخزون
        const movementSuccess = db.run(`
            INSERT INTO inventory_movements (product_id, movement_type, quantity, reference_type, notes, user_id)
            VALUES (?, ?, ?, 'adjustment', ?, ?)
        `, [productId, type, quantity, notes, auth.getCurrentUser()?.id]);

        if (updateSuccess && movementSuccess) {
            auth.showAlert('تم تعديل المخزون بنجاح', 'success');
            document.querySelector('.modal').remove();
            this.loadProducts();
        } else {
            auth.showAlert('حدث خطأ أثناء تعديل المخزون', 'error');
        }
    }

    // فحص المنتجات قاربت على النفاد
    checkLowStock() {
        const lowStockProducts = this.products.filter(p => p.quantity <= p.min_quantity);
        
        // تحديث العداد في لوحة التحكم
        const lowStockElement = document.getElementById('lowStockItems');
        if (lowStockElement) {
            lowStockElement.textContent = lowStockProducts.length;
        }

        // عرض تنبيه إذا كانت هناك منتجات قاربت على النفاد
        if (lowStockProducts.length > 0) {
            const productNames = lowStockProducts.map(p => p.name).join('، ');
            auth.showAlert(`تنبيه: المنتجات التالية قاربت على النفاد: ${productNames}`, 'warning');
        }
    }

    // الحصول على إحصائيات المخزون
    getInventoryStats() {
        const totalProducts = this.products.length;
        const totalValue = this.products.reduce((sum, p) => sum + (p.quantity * p.purchase_price), 0);
        const lowStockCount = this.products.filter(p => p.quantity <= p.min_quantity).length;

        return {
            totalProducts,
            totalValue,
            lowStockCount
        };
    }
}

// إنشاء مثيل من مدير المخزون
const inventory = new InventoryManager();
