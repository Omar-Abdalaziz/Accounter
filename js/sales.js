// نظام البيع
class SalesManager {
    constructor() {
        this.currentInvoice = {
            items: [],
            customer_id: null,
            discount: 0,
            payment_type: 'cash'
        };
        this.products = [];
        this.customers = [];
        this.init();
    }

    // تهيئة نظام البيع
    init() {
        this.loadProducts();
        this.loadCustomers();
        this.initSalesInterface();
    }

    // تحميل المنتجات
    async loadProducts() {
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        this.products = db.select('SELECT * FROM products WHERE quantity > 0 ORDER BY name');
    }

    // تحميل العملاء
    async loadCustomers() {
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        this.customers = db.select('SELECT * FROM customers ORDER BY name');
    }

    // تهيئة واجهة البيع
    initSalesInterface() {
        const salesContent = document.querySelector('#sales .sales-content');
        if (!salesContent) return;

        salesContent.innerHTML = `
            <div class="sales-interface">
                <div class="sales-left">
                    <div class="product-search">
                        <input type="text" id="productSearchInput" placeholder="البحث عن منتج بالاسم أو الكود...">
                        <div id="productSearchResults" class="search-results"></div>
                    </div>
                    
                    <div class="products-grid">
                        ${this.products.map(product => `
                            <div class="product-card" onclick="sales.addProductToInvoice(${product.id})">
                                <div class="product-info">
                                    <h4>${product.name}</h4>
                                    <p class="product-code">${product.code}</p>
                                    <p class="product-price">${product.selling_price} ريال</p>
                                    <p class="product-stock">متوفر: ${product.quantity}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="sales-right">
                    <div class="invoice-header">
                        <h3>فاتورة بيع جديدة</h3>
                        <div class="invoice-info">
                            <div class="form-group">
                                <label for="invoiceNumber">رقم الفاتورة</label>
                                <input type="text" id="invoiceNumber" value="INV-${Date.now()}" readonly>
                            </div>
                            <div class="form-group">
                                <label for="customerSelect">العميل</label>
                                <select id="customerSelect">
                                    <option value="">عميل نقدي</option>
                                    ${this.customers.map(customer => 
                                        `<option value="${customer.id}">${customer.name}</option>`
                                    ).join('')}
                                </select>
                            </div>
                        </div>
                    </div>
                    
                    <div class="invoice-items">
                        <table id="invoiceItemsTable">
                            <thead>
                                <tr>
                                    <th>المنتج</th>
                                    <th>الكمية</th>
                                    <th>السعر</th>
                                    <th>الإجمالي</th>
                                    <th>إجراء</th>
                                </tr>
                            </thead>
                            <tbody></tbody>
                        </table>
                    </div>
                    
                    <div class="invoice-totals">
                        <div class="total-row">
                            <label>المجموع الفرعي:</label>
                            <span id="subtotal">0.00 ريال</span>
                        </div>
                        <div class="total-row">
                            <label for="discountInput">الخصم:</label>
                            <input type="number" id="discountInput" value="0" step="0.01" min="0">
                            <span>ريال</span>
                        </div>
                        <div class="total-row final-total">
                            <label>الإجمالي النهائي:</label>
                            <span id="finalTotal">0.00 ريال</span>
                        </div>
                    </div>
                    
                    <div class="payment-options">
                        <div class="form-group">
                            <label>طريقة الدفع:</label>
                            <div class="payment-buttons">
                                <button type="button" class="payment-btn active" data-type="cash">نقدي</button>
                                <button type="button" class="payment-btn" data-type="credit">آجل</button>
                                <button type="button" class="payment-btn" data-type="card">بطاقة</button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="invoice-actions">
                        <button class="btn-secondary" onclick="sales.clearInvoice()">مسح الفاتورة</button>
                        <button class="btn-primary" onclick="sales.saveInvoice()">حفظ الفاتورة</button>
                        <button class="btn-success" onclick="sales.printInvoice()">طباعة</button>
                    </div>
                </div>
            </div>
        `;

        this.bindSalesEvents();
    }

    // ربط أحداث البيع
    bindSalesEvents() {
        // البحث عن المنتجات
        const searchInput = document.getElementById('productSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchProducts(e.target.value);
            });
        }

        // تغيير العميل
        const customerSelect = document.getElementById('customerSelect');
        if (customerSelect) {
            customerSelect.addEventListener('change', (e) => {
                this.currentInvoice.customer_id = e.target.value || null;
            });
        }

        // تغيير الخصم
        const discountInput = document.getElementById('discountInput');
        if (discountInput) {
            discountInput.addEventListener('input', (e) => {
                this.currentInvoice.discount = parseFloat(e.target.value) || 0;
                this.updateInvoiceTotals();
            });
        }

        // أزرار طريقة الدفع
        const paymentButtons = document.querySelectorAll('.payment-btn');
        paymentButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                paymentButtons.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentInvoice.payment_type = e.target.dataset.type;
            });
        });
    }

    // البحث عن المنتجات
    searchProducts(query) {
        if (!query.trim()) {
            document.getElementById('productSearchResults').innerHTML = '';
            return;
        }

        const results = this.products.filter(product => 
            product.name.toLowerCase().includes(query.toLowerCase()) ||
            product.code.toLowerCase().includes(query.toLowerCase())
        );

        const resultsContainer = document.getElementById('productSearchResults');
        resultsContainer.innerHTML = results.map(product => `
            <div class="search-result-item" onclick="sales.addProductToInvoice(${product.id})">
                <span class="product-name">${product.name}</span>
                <span class="product-code">${product.code}</span>
                <span class="product-price">${product.selling_price} ريال</span>
                <span class="product-stock">متوفر: ${product.quantity}</span>
            </div>
        `).join('');
    }

    // إضافة منتج للفاتورة
    addProductToInvoice(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        // التحقق من وجود المنتج في الفاتورة
        const existingItem = this.currentInvoice.items.find(item => item.product_id === productId);
        
        if (existingItem) {
            if (existingItem.quantity < product.quantity) {
                existingItem.quantity++;
                existingItem.total_price = existingItem.quantity * existingItem.unit_price;
            } else {
                auth.showAlert('الكمية المطلوبة غير متوفرة في المخزون', 'warning');
                return;
            }
        } else {
            this.currentInvoice.items.push({
                product_id: productId,
                product_name: product.name,
                product_code: product.code,
                quantity: 1,
                unit_price: product.selling_price,
                total_price: product.selling_price,
                available_quantity: product.quantity
            });
        }

        this.updateInvoiceItemsTable();
        this.updateInvoiceTotals();
        
        // مسح البحث
        document.getElementById('productSearchInput').value = '';
        document.getElementById('productSearchResults').innerHTML = '';
    }

    // تحديث جدول أصناف الفاتورة
    updateInvoiceItemsTable() {
        const tbody = document.querySelector('#invoiceItemsTable tbody');
        tbody.innerHTML = this.currentInvoice.items.map((item, index) => `
            <tr>
                <td>
                    <div class="item-info">
                        <strong>${item.product_name}</strong>
                        <small>${item.product_code}</small>
                    </div>
                </td>
                <td>
                    <div class="quantity-controls">
                        <button onclick="sales.changeItemQuantity(${index}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="sales.changeItemQuantity(${index}, 1)">+</button>
                    </div>
                </td>
                <td>${item.unit_price.toFixed(2)} ريال</td>
                <td>${item.total_price.toFixed(2)} ريال</td>
                <td>
                    <button class="btn-delete" onclick="sales.removeItemFromInvoice(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    // تغيير كمية الصنف
    changeItemQuantity(itemIndex, change) {
        const item = this.currentInvoice.items[itemIndex];
        const newQuantity = item.quantity + change;

        if (newQuantity <= 0) {
            this.removeItemFromInvoice(itemIndex);
            return;
        }

        if (newQuantity > item.available_quantity) {
            auth.showAlert('الكمية المطلوبة غير متوفرة في المخزون', 'warning');
            return;
        }

        item.quantity = newQuantity;
        item.total_price = item.quantity * item.unit_price;

        this.updateInvoiceItemsTable();
        this.updateInvoiceTotals();
    }

    // إزالة صنف من الفاتورة
    removeItemFromInvoice(itemIndex) {
        this.currentInvoice.items.splice(itemIndex, 1);
        this.updateInvoiceItemsTable();
        this.updateInvoiceTotals();
    }

    // تحديث إجماليات الفاتورة
    updateInvoiceTotals() {
        const subtotal = this.currentInvoice.items.reduce((sum, item) => sum + item.total_price, 0);
        const discount = this.currentInvoice.discount || 0;
        const finalTotal = subtotal - discount;

        document.getElementById('subtotal').textContent = `${subtotal.toFixed(2)} ريال`;
        document.getElementById('finalTotal').textContent = `${finalTotal.toFixed(2)} ريال`;
    }

    // مسح الفاتورة
    clearInvoice() {
        if (this.currentInvoice.items.length > 0 && !confirm('هل أنت متأكد من مسح الفاتورة؟')) {
            return;
        }

        this.currentInvoice = {
            items: [],
            customer_id: null,
            discount: 0,
            payment_type: 'cash'
        };

        document.getElementById('customerSelect').value = '';
        document.getElementById('discountInput').value = '0';
        document.querySelectorAll('.payment-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector('.payment-btn[data-type="cash"]').classList.add('active');

        this.updateInvoiceItemsTable();
        this.updateInvoiceTotals();
    }

    // حفظ الفاتورة
    async saveInvoice() {
        if (this.currentInvoice.items.length === 0) {
            auth.showAlert('يرجى إضافة أصناف للفاتورة', 'error');
            return;
        }

        const invoiceNumber = document.getElementById('invoiceNumber').value;
        const subtotal = this.currentInvoice.items.reduce((sum, item) => sum + item.total_price, 0);
        const discount = this.currentInvoice.discount || 0;
        const totalAmount = subtotal - discount;
        const paidAmount = this.currentInvoice.payment_type === 'cash' ? totalAmount : 0;

        // حفظ الفاتورة
        const invoiceSuccess = db.run(`
            INSERT INTO sales_invoices (invoice_number, customer_id, total_amount, paid_amount, payment_type, discount, user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [invoiceNumber, this.currentInvoice.customer_id, totalAmount, paidAmount, this.currentInvoice.payment_type, discount, auth.getCurrentUser()?.id]);

        if (!invoiceSuccess) {
            auth.showAlert('حدث خطأ أثناء حفظ الفاتورة', 'error');
            return;
        }

        const invoiceId = db.getLastInsertId();

        // حفظ أصناف الفاتورة وتحديث المخزون
        for (const item of this.currentInvoice.items) {
            // حفظ الصنف
            db.run(`
                INSERT INTO sales_invoice_items (invoice_id, product_id, quantity, unit_price, total_price)
                VALUES (?, ?, ?, ?, ?)
            `, [invoiceId, item.product_id, item.quantity, item.unit_price, item.total_price]);

            // تحديث كمية المنتج
            db.run(`
                UPDATE products SET quantity = quantity - ? WHERE id = ?
            `, [item.quantity, item.product_id]);

            // تسجيل حركة المخزون
            db.run(`
                INSERT INTO inventory_movements (product_id, movement_type, quantity, reference_type, reference_id, user_id)
                VALUES (?, 'out', ?, 'sale', ?, ?)
            `, [item.product_id, item.quantity, invoiceId, auth.getCurrentUser()?.id]);
        }

        auth.showAlert('تم حفظ الفاتورة بنجاح', 'success');

        // طباعة الفاتورة إذا كان المستخدم يريد ذلك
        if (confirm('هل تريد طباعة الفاتورة؟')) {
            this.printInvoice(invoiceId);
        }

        // مسح الفاتورة الحالية
        this.clearInvoice();

        // إعادة تحميل المنتجات لتحديث الكميات
        this.loadProducts();
        this.initSalesInterface();
    }

    // طباعة الفاتورة
    printInvoice(invoiceId = null) {
        let invoiceData;

        if (invoiceId) {
            // طباعة فاتورة محفوظة
            const invoice = db.select('SELECT * FROM sales_invoices WHERE id = ?', [invoiceId])[0];
            const items = db.select(`
                SELECT sii.*, p.name as product_name, p.code as product_code
                FROM sales_invoice_items sii
                JOIN products p ON sii.product_id = p.id
                WHERE sii.invoice_id = ?
            `, [invoiceId]);

            invoiceData = {
                invoice_number: invoice.invoice_number,
                date: new Date(invoice.created_at).toLocaleDateString('ar-SA'),
                customer_name: invoice.customer_id ? this.customers.find(c => c.id === invoice.customer_id)?.name || 'عميل' : 'عميل نقدي',
                items: items,
                subtotal: items.reduce((sum, item) => sum + item.total_price, 0),
                discount: invoice.discount,
                total: invoice.total_amount,
                payment_type: invoice.payment_type
            };
        } else {
            // طباعة الفاتورة الحالية
            const subtotal = this.currentInvoice.items.reduce((sum, item) => sum + item.total_price, 0);
            const discount = this.currentInvoice.discount || 0;

            invoiceData = {
                invoice_number: document.getElementById('invoiceNumber').value,
                date: new Date().toLocaleDateString('ar-SA'),
                customer_name: this.currentInvoice.customer_id ?
                    this.customers.find(c => c.id == this.currentInvoice.customer_id)?.name || 'عميل' : 'عميل نقدي',
                items: this.currentInvoice.items,
                subtotal: subtotal,
                discount: discount,
                total: subtotal - discount,
                payment_type: this.currentInvoice.payment_type
            };
        }

        // إنشاء نافذة الطباعة
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="UTF-8">
                <title>فاتورة بيع - ${invoiceData.invoice_number}</title>
                <style>
                    body { font-family: 'Arial', sans-serif; direction: rtl; text-align: right; margin: 20px; }
                    .invoice-header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
                    .invoice-info { display: flex; justify-content: space-between; margin-bottom: 20px; }
                    .invoice-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                    .invoice-table th, .invoice-table td { border: 1px solid #ddd; padding: 8px; text-align: right; }
                    .invoice-table th { background-color: #f5f5f5; }
                    .invoice-totals { text-align: left; }
                    .total-row { margin: 5px 0; }
                    .final-total { font-weight: bold; font-size: 1.2em; border-top: 2px solid #333; padding-top: 10px; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                <div class="invoice-header">
                    <h1>فاتورة بيع</h1>
                    <h2>برنامج المحاسبة المتكامل</h2>
                </div>

                <div class="invoice-info">
                    <div>
                        <strong>رقم الفاتورة:</strong> ${invoiceData.invoice_number}<br>
                        <strong>التاريخ:</strong> ${invoiceData.date}<br>
                        <strong>العميل:</strong> ${invoiceData.customer_name}
                    </div>
                    <div>
                        <strong>طريقة الدفع:</strong> ${this.getPaymentTypeText(invoiceData.payment_type)}
                    </div>
                </div>

                <table class="invoice-table">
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
                        ${invoiceData.items.map(item => `
                            <tr>
                                <td>${item.product_name}</td>
                                <td>${item.product_code || ''}</td>
                                <td>${item.quantity}</td>
                                <td>${item.unit_price.toFixed(2)} ريال</td>
                                <td>${item.total_price.toFixed(2)} ريال</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div class="invoice-totals">
                    <div class="total-row">المجموع الفرعي: ${invoiceData.subtotal.toFixed(2)} ريال</div>
                    <div class="total-row">الخصم: ${invoiceData.discount.toFixed(2)} ريال</div>
                    <div class="total-row final-total">الإجمالي النهائي: ${invoiceData.total.toFixed(2)} ريال</div>
                </div>

                <div style="margin-top: 40px; text-align: center;">
                    <p>شكراً لتعاملكم معنا</p>
                </div>
            </body>
            </html>
        `);

        printWindow.document.close();
        printWindow.print();
    }

    // الحصول على نص طريقة الدفع
    getPaymentTypeText(type) {
        const types = {
            'cash': 'نقدي',
            'credit': 'آجل',
            'card': 'بطاقة'
        };
        return types[type] || 'نقدي';
    }

    // الحصول على إحصائيات المبيعات
    getSalesStats() {
        const today = new Date().toISOString().split('T')[0];

        const todaySales = db.select(`
            SELECT COALESCE(SUM(total_amount), 0) as total
            FROM sales_invoices
            WHERE DATE(created_at) = ?
        `, [today]);

        const totalInvoices = db.select('SELECT COUNT(*) as count FROM sales_invoices')[0].count;

        return {
            todaySales: todaySales[0].total,
            totalInvoices
        };
    }
}

// إنشاء مثيل من مدير المبيعات
const sales = new SalesManager();
