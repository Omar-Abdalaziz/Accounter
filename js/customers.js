// نظام إدارة العملاء
class CustomerManager {
    constructor() {
        this.customers = [];
        this.currentEditingCustomer = null;
        this.init();
    }

    // تهيئة نظام العملاء
    init() {
        this.bindEvents();
        this.loadCustomers();
    }

    // ربط الأحداث
    bindEvents() {
        // إضافة عميل جديد
        const addCustomerBtn = document.getElementById('addCustomerBtn');
        if (addCustomerBtn) {
            addCustomerBtn.addEventListener('click', () => {
                this.showCustomerModal();
            });
        }
    }

    // تحميل العملاء
    async loadCustomers() {
        // انتظار تهيئة قاعدة البيانات
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        this.customers = db.select(`
            SELECT c.*, 
                   COALESCE(SUM(si.total_amount - si.paid_amount), 0) as outstanding_balance
            FROM customers c
            LEFT JOIN sales_invoices si ON c.id = si.customer_id
            GROUP BY c.id
            ORDER BY c.name
        `);
        
        this.displayCustomers();
    }

    // عرض العملاء
    displayCustomers() {
        const customersContent = document.querySelector('#customers .customers-content');
        if (!customersContent) return;

        customersContent.innerHTML = `
            <div class="search-filter">
                <input type="text" id="customerSearch" placeholder="البحث عن عميل...">
                <button class="btn-primary" onclick="customers.showCustomerModal()">
                    <i class="fas fa-plus"></i>
                    إضافة عميل جديد
                </button>
            </div>
            
            <div class="customers-table">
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
                        ${this.customers.map(customer => `
                            <tr>
                                <td>${customer.name}</td>
                                <td>${customer.phone || '-'}</td>
                                <td>${customer.address || '-'}</td>
                                <td class="${customer.outstanding_balance > 0 ? 'text-danger' : 'text-success'}">
                                    ${customer.outstanding_balance.toFixed(2)} ريال
                                </td>
                                <td>${new Date(customer.created_at).toLocaleDateString('ar-SA')}</td>
                                <td>
                                    <button class="btn-edit" onclick="customers.editCustomer(${customer.id})">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn-info" onclick="customers.viewCustomerDetails(${customer.id})">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    <button class="btn-warning" onclick="customers.recordPayment(${customer.id})">
                                        <i class="fas fa-money-bill"></i>
                                    </button>
                                    <button class="btn-delete" onclick="customers.deleteCustomer(${customer.id})">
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
        const searchInput = document.getElementById('customerSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterCustomers(e.target.value);
            });
        }
    }

    // تصفية العملاء
    filterCustomers(searchText) {
        const rows = document.querySelectorAll('.customers-table tbody tr');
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

    // عرض نافذة إضافة/تعديل العميل
    showCustomerModal(customer = null) {
        this.currentEditingCustomer = customer;
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${customer ? 'تعديل العميل' : 'إضافة عميل جديد'}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="customerForm" class="modal-body">
                    <div class="form-group">
                        <label for="customerName">اسم العميل *</label>
                        <input type="text" id="customerName" required value="${customer?.name || ''}">
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="customerPhone">رقم الهاتف</label>
                            <input type="tel" id="customerPhone" value="${customer?.phone || ''}">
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

        // ربط الأحداث
        document.getElementById('customerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveCustomer();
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

    // حفظ العميل
    async saveCustomer() {
        const formData = {
            name: document.getElementById('customerName').value.trim(),
            phone: document.getElementById('customerPhone').value.trim(),
            email: document.getElementById('customerEmail').value.trim(),
            address: document.getElementById('customerAddress').value.trim()
        };

        if (!formData.name) {
            auth.showAlert('يرجى إدخال اسم العميل', 'error');
            return;
        }

        let success = false;

        if (this.currentEditingCustomer) {
            // تحديث العميل
            success = db.run(`
                UPDATE customers SET name = ?, phone = ?, email = ?, address = ?
                WHERE id = ?
            `, [formData.name, formData.phone, formData.email, formData.address, this.currentEditingCustomer.id]);
        } else {
            // إضافة عميل جديد
            success = db.run(`
                INSERT INTO customers (name, phone, email, address)
                VALUES (?, ?, ?, ?)
            `, [formData.name, formData.phone, formData.email, formData.address]);
        }

        if (success) {
            auth.showAlert(this.currentEditingCustomer ? 'تم تحديث العميل بنجاح' : 'تم إضافة العميل بنجاح', 'success');
            document.querySelector('.modal').remove();
            this.loadCustomers();
        } else {
            auth.showAlert('حدث خطأ أثناء حفظ العميل', 'error');
        }
    }

    // تعديل العميل
    editCustomer(customerId) {
        const customer = this.customers.find(c => c.id === customerId);
        if (customer) {
            this.showCustomerModal(customer);
        }
    }

    // عرض تفاصيل العميل
    viewCustomerDetails(customerId) {
        const customer = this.customers.find(c => c.id === customerId);
        if (!customer) return;

        // الحصول على فواتير العميل
        const invoices = db.select(`
            SELECT * FROM sales_invoices 
            WHERE customer_id = ? 
            ORDER BY created_at DESC
        `, [customerId]);

        // الحصول على المدفوعات
        const payments = db.select(`
            SELECT * FROM payments 
            WHERE type = 'customer' AND reference_id = ? 
            ORDER BY created_at DESC
        `, [customerId]);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h3>تفاصيل العميل: ${customer.name}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="customer-info">
                        <h4>معلومات العميل</h4>
                        <p><strong>الاسم:</strong> ${customer.name}</p>
                        <p><strong>الهاتف:</strong> ${customer.phone || 'غير محدد'}</p>
                        <p><strong>البريد الإلكتروني:</strong> ${customer.email || 'غير محدد'}</p>
                        <p><strong>العنوان:</strong> ${customer.address || 'غير محدد'}</p>
                        <p><strong>الرصيد المستحق:</strong> <span class="${customer.outstanding_balance > 0 ? 'text-danger' : 'text-success'}">${customer.outstanding_balance.toFixed(2)} ريال</span></p>
                    </div>
                    
                    <div class="customer-invoices">
                        <h4>الفواتير (${invoices.length})</h4>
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
                    
                    <div class="customer-payments">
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

    // تسجيل دفعة
    recordPayment(customerId) {
        const customer = this.customers.find(c => c.id === customerId);
        if (!customer) return;

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>تسجيل دفعة للعميل: ${customer.name}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <form id="paymentForm" class="modal-body">
                    <div class="form-group">
                        <label>الرصيد المستحق: ${customer.outstanding_balance.toFixed(2)} ريال</label>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="paymentAmount">مبلغ الدفعة *</label>
                            <input type="number" id="paymentAmount" step="0.01" required max="${customer.outstanding_balance}">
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
            this.savePayment(customerId);
        });

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // حفظ الدفعة
    async savePayment(customerId) {
        const amount = parseFloat(document.getElementById('paymentAmount').value);
        const method = document.getElementById('paymentMethod').value;
        const notes = document.getElementById('paymentNotes').value.trim();

        if (!amount || amount <= 0) {
            auth.showAlert('يرجى إدخال مبلغ صحيح', 'error');
            return;
        }

        const success = db.run(`
            INSERT INTO payments (type, reference_id, amount, payment_method, notes, user_id)
            VALUES ('customer', ?, ?, ?, ?, ?)
        `, [customerId, amount, method, notes, auth.getCurrentUser()?.id]);

        if (success) {
            auth.showAlert('تم تسجيل الدفعة بنجاح', 'success');
            document.querySelector('.modal').remove();
            this.loadCustomers();
        } else {
            auth.showAlert('حدث خطأ أثناء تسجيل الدفعة', 'error');
        }
    }

    // حذف العميل
    async deleteCustomer(customerId) {
        if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) {
            return;
        }

        // التحقق من وجود فواتير للعميل
        const invoices = db.select('SELECT COUNT(*) as count FROM sales_invoices WHERE customer_id = ?', [customerId]);
        
        if (invoices[0].count > 0) {
            auth.showAlert('لا يمكن حذف العميل لوجود فواتير مرتبطة به', 'error');
            return;
        }

        const success = db.run('DELETE FROM customers WHERE id = ?', [customerId]);
        
        if (success) {
            auth.showAlert('تم حذف العميل بنجاح', 'success');
            this.loadCustomers();
        } else {
            auth.showAlert('حدث خطأ أثناء حذف العميل', 'error');
        }
    }

    // الحصول على إحصائيات العملاء
    getCustomerStats() {
        const totalCustomers = this.customers.length;
        const totalOutstanding = this.customers.reduce((sum, c) => sum + c.outstanding_balance, 0);
        const customersWithDebt = this.customers.filter(c => c.outstanding_balance > 0).length;

        return {
            totalCustomers,
            totalOutstanding,
            customersWithDebt
        };
    }
}

// إنشاء مثيل من مدير العملاء
const customers = new CustomerManager();
