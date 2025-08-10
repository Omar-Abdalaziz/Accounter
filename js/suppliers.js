// نظام إدارة الموردين
class SupplierManager {
    constructor() {
        this.suppliers = [];
        this.currentEditingSupplier = null;
        this.init();
    }

    // تهيئة نظام الموردين
    init() {
        this.bindEvents();
        this.loadSuppliers();
    }

    // ربط الأحداث
    bindEvents() {
        // إضافة مورد جديد
        const addSupplierBtn = document.getElementById('addSupplierBtn');
        if (addSupplierBtn) {
            addSupplierBtn.addEventListener('click', () => {
                this.showSupplierModal();
            });
        }
    }

    // تحميل الموردين
    async loadSuppliers() {
        // انتظار تهيئة قاعدة البيانات
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        this.suppliers = db.select(`
            SELECT s.*,
                   COALESCE(SUM(pi.total_amount - pi.paid_amount), 0) as outstanding_balance
            FROM suppliers s
            LEFT JOIN purchase_invoices pi ON s.id = pi.supplier_id
            GROUP BY s.id
            ORDER BY s.name
        `);

        this.displaySuppliers();
    }

    // عرض الموردين
    displaySuppliers() {
        const suppliersContent = document.querySelector('#suppliers .suppliers-content');
        if (!suppliersContent) return;

        suppliersContent.innerHTML = `
            <div class="search-filter">
                <input type="text" id="supplierSearch" placeholder="البحث عن مورد...">
                <button class="btn-primary" onclick="suppliers.showSupplierModal()">
                    <i class="fas fa-plus"></i>
                    إضافة مورد جديد
                </button>
            </div>

            <div class="suppliers-table">
                <table>
                    <thead>
                        <tr>
                            <th>الاسم</th>
                            <th>الهاتف</th>
                            <th>العنوان</th>
                            <th>الرصيد المستحق</th>
                            <th>تاريخ التسجيل</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.suppliers.map(supplier => `
                            <tr>
                                <td>${supplier.name}</td>
                                <td>${supplier.phone || '-'}</td>
                                <td>${supplier.address || '-'}</td>
                                <td class="${supplier.outstanding_balance > 0 ? 'text-danger' : 'text-success'}">
                                    ${supplier.outstanding_balance.toFixed(2)} ريال
                                </td>
                                <td>${new Date(supplier.created_at).toLocaleDateString('ar-SA')}</td>
                                <td>
                                    <button class="btn-edit" onclick="suppliers.editSupplier(${supplier.id})">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn-info" onclick="suppliers.viewSupplierDetails(${supplier.id})">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    <button class="btn-success" onclick="suppliers.createPurchaseInvoice(${supplier.id})">
                                        <i class="fas fa-shopping-cart"></i>
                                    </button>
                                    <button class="btn-warning" onclick="suppliers.recordPayment(${supplier.id})">
                                        <i class="fas fa-money-bill"></i>
                                    </button>
                                    <button class="btn-delete" onclick="suppliers.deleteSupplier(${supplier.id})">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        // ربط حدث البحث
        const searchInput = document.getElementById('supplierSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterSuppliers(e.target.value);
            });
        }
    }

    // تصفية الموردين
    filterSuppliers(searchText) {
        const rows = document.querySelectorAll('.suppliers-table tbody tr');
        rows.forEach(row => {
            const name = row.cells[0].textContent.toLowerCase();
            const phone = row.cells[1].textContent.toLowerCase();

            if (name.includes(searchText.toLowerCase()) || phone.includes(searchText.toLowerCase())) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    }

    // عرض نافذة إضافة/تعديل المورد
    showSupplierModal(supplier = null) {
        this.currentEditingSupplier = supplier;

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${supplier ? 'تعديل المورد' : 'إضافة مورد جديد'}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="supplierForm" class="modal-body">
                    <div class="form-group">
                        <label for="supplierName">اسم المورد *</label>
                        <input type="text" id="supplierName" required value="${supplier?.name || ''}">
                    </div>
                    <div class="form-row">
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

        // ربط الأحداث
        document.getElementById('supplierForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveSupplier();
        });

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    // حفظ المورد
    async saveSupplier() {
        const formData = {
            name: document.getElementById('supplierName').value.trim(),
            phone: document.getElementById('supplierPhone').value.trim(),
            email: document.getElementById('supplierEmail').value.trim(),
            address: document.getElementById('supplierAddress').value.trim()
        };

        if (!formData.name) {
            auth.showAlert('يرجى إدخال اسم المورد', 'error');
            return;
        }

        let success = false;

        if (this.currentEditingSupplier) {
            // تحديث المورد
            success = db.run(`
                UPDATE suppliers SET name = ?, phone = ?, email = ?, address = ?
                WHERE id = ?
            `, [formData.name, formData.phone, formData.email, formData.address, this.currentEditingSupplier.id]);
        } else {
            // إضافة مورد جديد
            success = db.run(`
                INSERT INTO suppliers (name, phone, email, address)
                VALUES (?, ?, ?, ?)
            `, [formData.name, formData.phone, formData.email, formData.address]);
        }

        if (success) {
            auth.showAlert(this.currentEditingSupplier ? 'تم تحديث المورد بنجاح' : 'تم إضافة المورد بنجاح', 'success');
            document.querySelector('.modal').remove();
            this.loadSuppliers();
        } else {
            auth.showAlert('حدث خطأ أثناء حفظ المورد', 'error');
        }
    }

    // تعديل المورد
    editSupplier(supplierId) {
        const supplier = this.suppliers.find(s => s.id === supplierId);
        if (supplier) {
            this.showSupplierModal(supplier);
        }
    }

    // عرض تفاصيل المورد
    viewSupplierDetails(supplierId) {
        const supplier = this.suppliers.find(s => s.id === supplierId);
        if (!supplier) return;

        // الحصول على فواتير المورد
        const invoices = db.select(`
            SELECT * FROM purchase_invoices
            WHERE supplier_id = ?
            ORDER BY created_at DESC
        `, [supplierId]);

        // الحصول على المدفوعات
        const payments = db.select(`
            SELECT * FROM payments
            WHERE type = 'supplier' AND reference_id = ?
            ORDER BY created_at DESC
        `, [supplierId]);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h3>تفاصيل المورد: ${supplier.name}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="supplier-info">
                        <h4>معلومات المورد</h4>
                        <p><strong>الاسم:</strong> ${supplier.name}</p>
                        <p><strong>الهاتف:</strong> ${supplier.phone || 'غير محدد'}</p>
                        <p><strong>البريد الإلكتروني:</strong> ${supplier.email || 'غير محدد'}</p>
                        <p><strong>العنوان:</strong> ${supplier.address || 'غير محدد'}</p>
                        <p><strong>الرصيد المستحق:</strong> <span class="${supplier.outstanding_balance > 0 ? 'text-danger' : 'text-success'}">${supplier.outstanding_balance.toFixed(2)} ريال</span></p>
                    </div>

                    <div class="supplier-invoices">
                        <h4>فواتير الشراء (${invoices.length})</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>رقم الفاتورة</th>
                                    <th>المبلغ الإجمالي</th>
                                    <th>المبلغ المدفوع</th>
                                    <th>المتبقي</th>
                                    <th>التاريخ</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${invoices.map(invoice => `
                                    <tr>
                                        <td>${invoice.invoice_number}</td>
                                        <td>${invoice.total_amount.toFixed(2)} ريال</td>
                                        <td>${invoice.paid_amount.toFixed(2)} ريال</td>
                                        <td class="${(invoice.total_amount - invoice.paid_amount) > 0 ? 'text-danger' : 'text-success'}">
                                            ${(invoice.total_amount - invoice.paid_amount).toFixed(2)} ريال
                                        </td>
                                        <td>${new Date(invoice.created_at).toLocaleDateString('ar-SA')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>

                    <div class="supplier-payments">
                        <h4>المدفوعات (${payments.length})</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>المبلغ</th>
                                    <th>طريقة الدفع</th>
                                    <th>ملاحظات</th>
                                    <th>التاريخ</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${payments.map(payment => `
                                    <tr>
                                        <td>${payment.amount.toFixed(2)} ريال</td>
                                        <td>${payment.payment_method}</td>
                                        <td>${payment.notes || '-'}</td>
                                        <td>${new Date(payment.created_at).toLocaleDateString('ar-SA')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    // إنشاء فاتورة شراء
    createPurchaseInvoice(supplierId) {
        const supplier = this.suppliers.find(s => s.id === supplierId);
        if (!supplier) return;

        // الحصول على المنتجات
        const products = db.select('SELECT * FROM products ORDER BY name');

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 900px;">
                <div class="modal-header">
                    <h3>فاتورة شراء جديدة - ${supplier.name}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="purchaseInvoiceForm" class="modal-body">
                    <div class="form-row">
                        <div class="form-group">
                            <label for="invoiceNumber">رقم الفاتورة *</label>
                            <input type="text" id="invoiceNumber" required value="PUR-${Date.now()}">
                        </div>
                        <div class="form-group">
                            <label for="invoiceDate">تاريخ الفاتورة</label>
                            <input type="date" id="invoiceDate" value="${new Date().toISOString().split('T')[0]}">
                        </div>
                    </div>

                    <div class="invoice-items">
                        <h4>أصناف الفاتورة</h4>
                        <div class="item-controls">
                            <select id="productSelect">
                                <option value="">اختر المنتج</option>
                                ${products.map(p => `<option value="${p.id}" data-price="${p.purchase_price}">${p.name} - ${p.code}</option>`).join('')}
                            </select>
                            <input type="number" id="itemQuantity" placeholder="الكمية" min="1">
                            <input type="number" id="itemPrice" placeholder="سعر الوحدة" step="0.01">
                            <button type="button" id="addItemBtn" class="btn-primary">إضافة</button>
                        </div>

                        <table id="invoiceItemsTable">
                            <thead>
                                <tr>
                                    <th>المنتج</th>
                                    <th>الكمية</th>
                                    <th>سعر الوحدة</th>
                                    <th>الإجمالي</th>
                                    <th>إجراء</th>
                                </tr>
                            </thead>
                            <tbody></tbody>
                        </table>

                        <div class="invoice-totals">
                            <p><strong>الإجمالي: <span id="invoiceTotal">0.00</span> ريال</strong></p>
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="invoiceNotes">ملاحظات</label>
                        <textarea id="invoiceNotes" rows="3"></textarea>
                    </div>
                </form>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                    <button type="submit" form="purchaseInvoiceForm" class="btn-primary">حفظ الفاتورة</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // متغيرات الفاتورة
        let invoiceItems = [];

        // ربط الأحداث
        const productSelect = document.getElementById('productSelect');
        const itemPrice = document.getElementById('itemPrice');

        productSelect.addEventListener('change', (e) => {
            const selectedOption = e.target.selectedOptions[0];
            if (selectedOption) {
                itemPrice.value = selectedOption.dataset.price || '';
            }
        });

        document.getElementById('addItemBtn').addEventListener('click', () => {
            const productId = productSelect.value;
            const quantity = parseInt(document.getElementById('itemQuantity').value);
            const price = parseFloat(itemPrice.value);

            if (!productId || !quantity || !price) {
                auth.showAlert('يرجى ملء جميع بيانات الصنف', 'error');
                return;
            }

            const product = products.find(p => p.id == productId);
            const total = quantity * price;

            invoiceItems.push({
                product_id: productId,
                product_name: product.name,
                quantity: quantity,
                unit_price: price,
                total_price: total
            });

            this.updateInvoiceItemsTable(invoiceItems);
            this.updateInvoiceTotal(invoiceItems);

            // مسح الحقول
            productSelect.value = '';
            document.getElementById('itemQuantity').value = '';
            itemPrice.value = '';
        });

        document.getElementById('purchaseInvoiceForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.savePurchaseInvoice(supplierId, invoiceItems);
        });

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // تحديث جدول أصناف الفاتورة
    updateInvoiceItemsTable(items) {
        const tbody = document.querySelector('#invoiceItemsTable tbody');
        tbody.innerHTML = items.map((item, index) => `
            <tr>
                <td>${item.product_name}</td>
                <td>${item.quantity}</td>
                <td>${item.unit_price.toFixed(2)} ريال</td>
                <td>${item.total_price.toFixed(2)} ريال</td>
                <td>
                    <button type="button" class="btn-delete" onclick="this.removeInvoiceItem(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    // تحديث إجمالي الفاتورة
    updateInvoiceTotal(items) {
        const total = items.reduce((sum, item) => sum + item.total_price, 0);
        document.getElementById('invoiceTotal').textContent = total.toFixed(2);
    }

    // حفظ فاتورة الشراء
    async savePurchaseInvoice(supplierId, items) {
        if (items.length === 0) {
            auth.showAlert('يرجى إضافة أصناف للفاتورة', 'error');
            return;
        }

        const invoiceNumber = document.getElementById('invoiceNumber').value.trim();
        const notes = document.getElementById('invoiceNotes').value.trim();
        const totalAmount = items.reduce((sum, item) => sum + item.total_price, 0);

        // حفظ الفاتورة
        const invoiceSuccess = db.run(`
            INSERT INTO purchase_invoices (invoice_number, supplier_id, total_amount, notes, user_id)
            VALUES (?, ?, ?, ?, ?)
        `, [invoiceNumber, supplierId, totalAmount, notes, auth.getCurrentUser()?.id]);

        if (!invoiceSuccess) {
            auth.showAlert('حدث خطأ أثناء حفظ الفاتورة', 'error');
            return;
        }

        const invoiceId = db.getLastInsertId();

        // حفظ أصناف الفاتورة
        for (const item of items) {
            db.run(`
                INSERT INTO purchase_invoice_items (invoice_id, product_id, quantity, unit_price, total_price)
                VALUES (?, ?, ?, ?, ?)
            `, [invoiceId, item.product_id, item.quantity, item.unit_price, item.total_price]);

            // تحديث كمية المنتج
            db.run(`
                UPDATE products SET quantity = quantity + ? WHERE id = ?
            `, [item.quantity, item.product_id]);

            // تسجيل حركة المخزون
            db.run(`
                INSERT INTO inventory_movements (product_id, movement_type, quantity, reference_type, reference_id, user_id)
                VALUES (?, 'in', ?, 'purchase', ?, ?)
            `, [item.product_id, item.quantity, invoiceId, auth.getCurrentUser()?.id]);
        }

        auth.showAlert('تم حفظ فاتورة الشراء بنجاح', 'success');
        document.querySelector('.modal').remove();
        this.loadSuppliers();
    }

    // تسجيل دفعة للمورد
    recordPayment(supplierId) {
        const supplier = this.suppliers.find(s => s.id === supplierId);
        if (!supplier) return;

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>تسجيل دفعة للمورد: ${supplier.name}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="paymentForm" class="modal-body">
                    <div class="form-group">
                        <label>الرصيد المستحق: ${supplier.outstanding_balance.toFixed(2)} ريال</label>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="paymentAmount">مبلغ الدفعة *</label>
                            <input type="number" id="paymentAmount" step="0.01" required max="${supplier.outstanding_balance}">
                        </div>
                        <div class="form-group">
                            <label for="paymentMethod">طريقة الدفع</label>
                            <select id="paymentMethod">
                                <option value="cash">نقدي</option>
                                <option value="card">بطاقة</option>
                                <option value="transfer">تحويل بنكي</option>
                                <option value="check">شيك</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="paymentNotes">ملاحظات</label>
                        <textarea id="paymentNotes" rows="3"></textarea>
                    </div>
                </form>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إلغاء</button>
                    <button type="submit" form="paymentForm" class="btn-primary">تسجيل الدفعة</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById('paymentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveSupplierPayment(supplierId);
        });

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // حفظ دفعة المورد
    async saveSupplierPayment(supplierId) {
        const amount = parseFloat(document.getElementById('paymentAmount').value);
        const method = document.getElementById('paymentMethod').value;
        const notes = document.getElementById('paymentNotes').value.trim();

        if (!amount || amount <= 0) {
            auth.showAlert('يرجى إدخال مبلغ صحيح', 'error');
            return;
        }

        const success = db.run(`
            INSERT INTO payments (type, reference_id, amount, payment_method, notes, user_id)
            VALUES ('supplier', ?, ?, ?, ?, ?)
        `, [supplierId, amount, method, notes, auth.getCurrentUser()?.id]);

        if (success) {
            auth.showAlert('تم تسجيل الدفعة بنجاح', 'success');
            document.querySelector('.modal').remove();
            this.loadSuppliers();
        } else {
            auth.showAlert('حدث خطأ أثناء تسجيل الدفعة', 'error');
        }
    }

    // حذف المورد
    async deleteSupplier(supplierId) {
        if (!confirm('هل أنت متأكد من حذف هذا المورد؟')) {
            return;
        }

        // التحقق من وجود فواتير للمورد
        const invoices = db.select('SELECT COUNT(*) as count FROM purchase_invoices WHERE supplier_id = ?', [supplierId]);

        if (invoices[0].count > 0) {
            auth.showAlert('لا يمكن حذف المورد لوجود فواتير مرتبطة به', 'error');
            return;
        }

        const success = db.run('DELETE FROM suppliers WHERE id = ?', [supplierId]);

        if (success) {
            auth.showAlert('تم حذف المورد بنجاح', 'success');
            this.loadSuppliers();
        } else {
            auth.showAlert('حدث خطأ أثناء حذف المورد', 'error');
        }
    }

    // الحصول على إحصائيات الموردين
    getSupplierStats() {
        const totalSuppliers = this.suppliers.length;
        const totalOutstanding = this.suppliers.reduce((sum, s) => sum + s.outstanding_balance, 0);
        const suppliersWithDebt = this.suppliers.filter(s => s.outstanding_balance > 0).length;

        return {
            totalSuppliers,
            totalOutstanding,
            suppliersWithDebt
        };
    }
}

// إنشاء مثيل من مدير الموردين
const suppliers = new SupplierManager();