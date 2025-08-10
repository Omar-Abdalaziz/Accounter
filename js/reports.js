// نظام التقارير والتحليلات
class ReportsManager {
    constructor() {
        this.init();
    }

    // تهيئة نظام التقارير
    init() {
        this.loadReports();
    }

    // تحميل واجهة التقارير
    loadReports() {
        const reportsContent = document.querySelector('#reports .reports-content');
        if (!reportsContent) return;

        reportsContent.innerHTML = `
            <div class="reports-dashboard">
                <div class="report-cards">
                    <div class="report-card" onclick="reports.showSalesReport()">
                        <div class="report-icon">
                            <i class="fas fa-chart-line"></i>
                        </div>
                        <div class="report-info">
                            <h3>تقرير المبيعات</h3>
                            <p>تقرير مفصل عن المبيعات اليومية والشهرية</p>
                        </div>
                    </div>
                    
                    <div class="report-card" onclick="reports.showInventoryReport()">
                        <div class="report-icon">
                            <i class="fas fa-boxes"></i>
                        </div>
                        <div class="report-info">
                            <h3>تقرير المخزون</h3>
                            <p>جرد المخزون والمنتجات قاربت على النفاد</p>
                        </div>
                    </div>
                    
                    <div class="report-card" onclick="reports.showCustomersReport()">
                        <div class="report-icon">
                            <i class="fas fa-users"></i>
                        </div>
                        <div class="report-info">
                            <h3>تقرير العملاء</h3>
                            <p>ديون العملاء وسجل المشتريات</p>
                        </div>
                    </div>
                    
                    <div class="report-card" onclick="reports.showSuppliersReport()">
                        <div class="report-icon">
                            <i class="fas fa-truck"></i>
                        </div>
                        <div class="report-info">
                            <h3>تقرير الموردين</h3>
                            <p>المدفوعات للموردين والمستحقات</p>
                        </div>
                    </div>
                    
                    <div class="report-card" onclick="reports.showProfitLossReport()">
                        <div class="report-icon">
                            <i class="fas fa-calculator"></i>
                        </div>
                        <div class="report-info">
                            <h3>تقرير الأرباح والخسائر</h3>
                            <p>تحليل الربحية والأداء المالي</p>
                        </div>
                    </div>
                    
                    <div class="report-card" onclick="reports.showMovementReport()">
                        <div class="report-icon">
                            <i class="fas fa-exchange-alt"></i>
                        </div>
                        <div class="report-info">
                            <h3>تقرير حركة المخزون</h3>
                            <p>تتبع حركات الإدخال والإخراج</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // تقرير المبيعات
    async showSalesReport() {
        // انتظار تهيئة قاعدة البيانات
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <div class="modal-header">
                    <h3>تقرير المبيعات</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="report-filters">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="salesFromDate">من تاريخ</label>
                                <input type="date" id="salesFromDate" value="${new Date(Date.now() - 30*24*60*60*1000).toISOString().split('T')[0]}">
                            </div>
                            <div class="form-group">
                                <label for="salesToDate">إلى تاريخ</label>
                                <input type="date" id="salesToDate" value="${new Date().toISOString().split('T')[0]}">
                            </div>
                            <div class="form-group">
                                <button class="btn-primary" onclick="reports.generateSalesReport()">إنشاء التقرير</button>
                            </div>
                        </div>
                    </div>
                    <div id="salesReportContent">
                        <p>اختر التواريخ واضغط على "إنشاء التقرير"</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                    <button type="button" class="btn-primary" onclick="reports.printReport('salesReport')">طباعة</button>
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

    // إنشاء تقرير المبيعات
    generateSalesReport() {
        const fromDate = document.getElementById('salesFromDate').value;
        const toDate = document.getElementById('salesToDate').value;

        if (!fromDate || !toDate) {
            auth.showAlert('يرجى تحديد التواريخ', 'error');
            return;
        }

        // الحصول على بيانات المبيعات
        const salesData = db.select(`
            SELECT 
                si.invoice_number,
                si.created_at,
                c.name as customer_name,
                si.total_amount,
                si.paid_amount,
                si.payment_type,
                si.discount,
                u.full_name as user_name
            FROM sales_invoices si
            LEFT JOIN customers c ON si.customer_id = c.id
            LEFT JOIN users u ON si.user_id = u.id
            WHERE DATE(si.created_at) BETWEEN ? AND ?
            ORDER BY si.created_at DESC
        `, [fromDate, toDate]);

        // حساب الإحصائيات
        const totalSales = salesData.reduce((sum, sale) => sum + sale.total_amount, 0);
        const totalPaid = salesData.reduce((sum, sale) => sum + sale.paid_amount, 0);
        const totalDiscount = salesData.reduce((sum, sale) => sum + sale.discount, 0);
        const totalOutstanding = totalSales - totalPaid;

        // عرض التقرير
        document.getElementById('salesReportContent').innerHTML = `
            <div class="report-summary">
                <div class="summary-cards">
                    <div class="summary-card">
                        <h4>إجمالي المبيعات</h4>
                        <p class="amount">${totalSales.toFixed(2)} ريال</p>
                    </div>
                    <div class="summary-card">
                        <h4>إجمالي المحصل</h4>
                        <p class="amount text-success">${totalPaid.toFixed(2)} ريال</p>
                    </div>
                    <div class="summary-card">
                        <h4>إجمالي الخصومات</h4>
                        <p class="amount text-warning">${totalDiscount.toFixed(2)} ريال</p>
                    </div>
                    <div class="summary-card">
                        <h4>المبالغ المستحقة</h4>
                        <p class="amount text-danger">${totalOutstanding.toFixed(2)} ريال</p>
                    </div>
                </div>
            </div>
            
            <div class="report-table">
                <h4>تفاصيل المبيعات (${salesData.length} فاتورة)</h4>
                <table>
                    <thead>
                        <tr>
                            <th>رقم الفاتورة</th>
                            <th>التاريخ</th>
                            <th>العميل</th>
                            <th>المبلغ الإجمالي</th>
                            <th>المبلغ المدفوع</th>
                            <th>المتبقي</th>
                            <th>طريقة الدفع</th>
                            <th>البائع</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${salesData.map(sale => `
                            <tr>
                                <td>${sale.invoice_number}</td>
                                <td>${new Date(sale.created_at).toLocaleDateString('ar-SA')}</td>
                                <td>${sale.customer_name || 'عميل نقدي'}</td>
                                <td>${sale.total_amount.toFixed(2)} ريال</td>
                                <td>${sale.paid_amount.toFixed(2)} ريال</td>
                                <td class="${(sale.total_amount - sale.paid_amount) > 0 ? 'text-danger' : 'text-success'}">
                                    ${(sale.total_amount - sale.paid_amount).toFixed(2)} ريال
                                </td>
                                <td>${this.getPaymentTypeText(sale.payment_type)}</td>
                                <td>${sale.user_name || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    // تقرير المخزون
    async showInventoryReport() {
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        const products = db.select(`
            SELECT p.*, c.name as category_name,
                   (p.quantity * p.purchase_price) as stock_value
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.name
        `);

        const lowStockProducts = products.filter(p => p.quantity <= p.min_quantity);
        const totalStockValue = products.reduce((sum, p) => sum + p.stock_value, 0);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <div class="modal-header">
                    <h3>تقرير المخزون</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="report-summary">
                        <div class="summary-cards">
                            <div class="summary-card">
                                <h4>إجمالي المنتجات</h4>
                                <p class="amount">${products.length}</p>
                            </div>
                            <div class="summary-card">
                                <h4>قيمة المخزون</h4>
                                <p class="amount">${totalStockValue.toFixed(2)} ريال</p>
                            </div>
                            <div class="summary-card">
                                <h4>منتجات قاربت على النفاد</h4>
                                <p class="amount text-danger">${lowStockProducts.length}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="report-table">
                        <h4>جرد المخزون</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>الكود</th>
                                    <th>اسم المنتج</th>
                                    <th>الفئة</th>
                                    <th>الكمية المتاحة</th>
                                    <th>الحد الأدنى</th>
                                    <th>سعر الشراء</th>
                                    <th>سعر البيع</th>
                                    <th>قيمة المخزون</th>
                                    <th>الحالة</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${products.map(product => `
                                    <tr class="${product.quantity <= product.min_quantity ? 'low-stock' : ''}">
                                        <td>${product.code}</td>
                                        <td>${product.name}</td>
                                        <td>${product.category_name || '-'}</td>
                                        <td>${product.quantity}</td>
                                        <td>${product.min_quantity}</td>
                                        <td>${product.purchase_price.toFixed(2)} ريال</td>
                                        <td>${product.selling_price.toFixed(2)} ريال</td>
                                        <td>${product.stock_value.toFixed(2)} ريال</td>
                                        <td>
                                            ${product.quantity <= product.min_quantity ? 
                                                '<span class="status-warning">قارب على النفاد</span>' : 
                                                '<span class="status-ok">متوفر</span>'
                                            }
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                    <button type="button" class="btn-primary" onclick="reports.printReport('inventoryReport')">طباعة</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // تقرير العملاء
    async showCustomersReport() {
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        const customers = db.select(`
            SELECT c.*,
                   COALESCE(SUM(si.total_amount), 0) as total_purchases,
                   COALESCE(SUM(si.paid_amount), 0) as total_paid,
                   COALESCE(SUM(si.total_amount - si.paid_amount), 0) as outstanding_balance
            FROM customers c
            LEFT JOIN sales_invoices si ON c.id = si.customer_id
            GROUP BY c.id
            ORDER BY outstanding_balance DESC
        `);

        const totalOutstanding = customers.reduce((sum, c) => sum + c.outstanding_balance, 0);
        const customersWithDebt = customers.filter(c => c.outstanding_balance > 0);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <div class="modal-header">
                    <h3>تقرير العملاء</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="report-summary">
                        <div class="summary-cards">
                            <div class="summary-card">
                                <h4>إجمالي العملاء</h4>
                                <p class="amount">${customers.length}</p>
                            </div>
                            <div class="summary-card">
                                <h4>عملاء لديهم ديون</h4>
                                <p class="amount text-warning">${customersWithDebt.length}</p>
                            </div>
                            <div class="summary-card">
                                <h4>إجمالي الديون</h4>
                                <p class="amount text-danger">${totalOutstanding.toFixed(2)} ريال</p>
                            </div>
                        </div>
                    </div>

                    <div class="report-table">
                        <h4>تفاصيل العملاء</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>اسم العميل</th>
                                    <th>الهاتف</th>
                                    <th>إجمالي المشتريات</th>
                                    <th>إجمالي المدفوع</th>
                                    <th>الرصيد المستحق</th>
                                    <th>تاريخ التسجيل</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${customers.map(customer => `
                                    <tr class="${customer.outstanding_balance > 0 ? 'has-debt' : ''}">
                                        <td>${customer.name}</td>
                                        <td>${customer.phone || '-'}</td>
                                        <td>${customer.total_purchases.toFixed(2)} ريال</td>
                                        <td>${customer.total_paid.toFixed(2)} ريال</td>
                                        <td class="${customer.outstanding_balance > 0 ? 'text-danger' : 'text-success'}">
                                            ${customer.outstanding_balance.toFixed(2)} ريال
                                        </td>
                                        <td>${new Date(customer.created_at).toLocaleDateString('ar-SA')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                    <button type="button" class="btn-primary" onclick="reports.printReport('customersReport')">طباعة</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // تقرير الموردين
    async showSuppliersReport() {
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        const suppliers = db.select(`
            SELECT s.*,
                   COALESCE(SUM(pi.total_amount), 0) as total_purchases,
                   COALESCE(SUM(pi.paid_amount), 0) as total_paid,
                   COALESCE(SUM(pi.total_amount - pi.paid_amount), 0) as outstanding_balance
            FROM suppliers s
            LEFT JOIN purchase_invoices pi ON s.id = pi.supplier_id
            GROUP BY s.id
            ORDER BY outstanding_balance DESC
        `);

        const totalOutstanding = suppliers.reduce((sum, s) => sum + s.outstanding_balance, 0);
        const suppliersWithDebt = suppliers.filter(s => s.outstanding_balance > 0);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <div class="modal-header">
                    <h3>تقرير الموردين</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="report-summary">
                        <div class="summary-cards">
                            <div class="summary-card">
                                <h4>إجمالي الموردين</h4>
                                <p class="amount">${suppliers.length}</p>
                            </div>
                            <div class="summary-card">
                                <h4>موردين لهم مستحقات</h4>
                                <p class="amount text-warning">${suppliersWithDebt.length}</p>
                            </div>
                            <div class="summary-card">
                                <h4>إجمالي المستحقات</h4>
                                <p class="amount text-danger">${totalOutstanding.toFixed(2)} ريال</p>
                            </div>
                        </div>
                    </div>

                    <div class="report-table">
                        <h4>تفاصيل الموردين</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>اسم المورد</th>
                                    <th>الهاتف</th>
                                    <th>إجمالي المشتريات</th>
                                    <th>إجمالي المدفوع</th>
                                    <th>الرصيد المستحق</th>
                                    <th>تاريخ التسجيل</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${suppliers.map(supplier => `
                                    <tr class="${supplier.outstanding_balance > 0 ? 'has-debt' : ''}">
                                        <td>${supplier.name}</td>
                                        <td>${supplier.phone || '-'}</td>
                                        <td>${supplier.total_purchases.toFixed(2)} ريال</td>
                                        <td>${supplier.total_paid.toFixed(2)} ريال</td>
                                        <td class="${supplier.outstanding_balance > 0 ? 'text-danger' : 'text-success'}">
                                            ${supplier.outstanding_balance.toFixed(2)} ريال
                                        </td>
                                        <td>${new Date(supplier.created_at).toLocaleDateString('ar-SA')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                    <button type="button" class="btn-primary" onclick="reports.printReport('suppliersReport')">طباعة</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // تقرير الأرباح والخسائر
    async showProfitLossReport() {
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <div class="modal-header">
                    <h3>تقرير الأرباح والخسائر</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="report-filters">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="profitFromDate">من تاريخ</label>
                                <input type="date" id="profitFromDate" value="${new Date(Date.now() - 30*24*60*60*1000).toISOString().split('T')[0]}">
                            </div>
                            <div class="form-group">
                                <label for="profitToDate">إلى تاريخ</label>
                                <input type="date" id="profitToDate" value="${new Date().toISOString().split('T')[0]}">
                            </div>
                            <div class="form-group">
                                <button class="btn-primary" onclick="reports.generateProfitLossReport()">إنشاء التقرير</button>
                            </div>
                        </div>
                    </div>
                    <div id="profitLossReportContent">
                        <p>اختر التواريخ واضغط على "إنشاء التقرير"</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                    <button type="button" class="btn-primary" onclick="reports.printReport('profitLossReport')">طباعة</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // إنشاء تقرير الأرباح والخسائر
    generateProfitLossReport() {
        const fromDate = document.getElementById('profitFromDate').value;
        const toDate = document.getElementById('profitToDate').value;

        if (!fromDate || !toDate) {
            auth.showAlert('يرجى تحديد التواريخ', 'error');
            return;
        }

        // حساب الإيرادات (المبيعات)
        const salesData = db.select(`
            SELECT
                COALESCE(SUM(sii.total_price), 0) as total_sales,
                COALESCE(SUM(sii.quantity * p.purchase_price), 0) as cost_of_goods
            FROM sales_invoices si
            JOIN sales_invoice_items sii ON si.id = sii.invoice_id
            JOIN products p ON sii.product_id = p.id
            WHERE DATE(si.created_at) BETWEEN ? AND ?
        `, [fromDate, toDate]);

        // حساب المصروفات (المشتريات)
        const purchaseData = db.select(`
            SELECT COALESCE(SUM(total_amount), 0) as total_purchases
            FROM purchase_invoices
            WHERE DATE(created_at) BETWEEN ? AND ?
        `, [fromDate, toDate]);

        const totalSales = salesData[0]?.total_sales || 0;
        const costOfGoods = salesData[0]?.cost_of_goods || 0;
        const totalPurchases = purchaseData[0]?.total_purchases || 0;

        const grossProfit = totalSales - costOfGoods;
        const netProfit = grossProfit; // يمكن إضافة مصروفات أخرى هنا
        const profitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;

        document.getElementById('profitLossReportContent').innerHTML = `
            <div class="profit-loss-summary">
                <div class="summary-section">
                    <h4>الإيرادات</h4>
                    <div class="summary-item">
                        <span>إجمالي المبيعات:</span>
                        <span class="amount text-success">${totalSales.toFixed(2)} ريال</span>
                    </div>
                </div>

                <div class="summary-section">
                    <h4>التكاليف</h4>
                    <div class="summary-item">
                        <span>تكلفة البضاعة المباعة:</span>
                        <span class="amount text-danger">${costOfGoods.toFixed(2)} ريال</span>
                    </div>
                </div>

                <div class="summary-section">
                    <h4>النتائج</h4>
                    <div class="summary-item">
                        <span>إجمالي الربح:</span>
                        <span class="amount ${grossProfit >= 0 ? 'text-success' : 'text-danger'}">${grossProfit.toFixed(2)} ريال</span>
                    </div>
                    <div class="summary-item">
                        <span>صافي الربح:</span>
                        <span class="amount ${netProfit >= 0 ? 'text-success' : 'text-danger'}">${netProfit.toFixed(2)} ريال</span>
                    </div>
                    <div class="summary-item">
                        <span>هامش الربح:</span>
                        <span class="amount">${profitMargin.toFixed(2)}%</span>
                    </div>
                </div>
            </div>
        `;
    }

    // تقرير حركة المخزون
    async showMovementReport() {
        while (!db.db) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        const movements = db.select(`
            SELECT
                im.*,
                p.name as product_name,
                p.code as product_code,
                u.full_name as user_name
            FROM inventory_movements im
            JOIN products p ON im.product_id = p.id
            LEFT JOIN users u ON im.user_id = u.id
            ORDER BY im.created_at DESC
            LIMIT 100
        `);

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <div class="modal-header">
                    <h3>تقرير حركة المخزون</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="report-table">
                        <h4>آخر 100 حركة مخزون</h4>
                        <table>
                            <thead>
                                <tr>
                                    <th>التاريخ</th>
                                    <th>المنتج</th>
                                    <th>نوع الحركة</th>
                                    <th>الكمية</th>
                                    <th>نوع المرجع</th>
                                    <th>المستخدم</th>
                                    <th>ملاحظات</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${movements.map(movement => `
                                    <tr>
                                        <td>${new Date(movement.created_at).toLocaleString('ar-SA')}</td>
                                        <td>
                                            <div>
                                                <strong>${movement.product_name}</strong>
                                                <small>${movement.product_code}</small>
                                            </div>
                                        </td>
                                        <td>
                                            <span class="movement-type ${movement.movement_type}">
                                                ${this.getMovementTypeText(movement.movement_type)}
                                            </span>
                                        </td>
                                        <td>${movement.quantity}</td>
                                        <td>${this.getReferenceTypeText(movement.reference_type)}</td>
                                        <td>${movement.user_name || '-'}</td>
                                        <td>${movement.notes || '-'}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal').remove()">إغلاق</button>
                    <button type="button" class="btn-primary" onclick="reports.printReport('movementReport')">طباعة</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    // طباعة التقرير
    printReport(reportType) {
        const reportContent = document.querySelector('.modal-content .modal-body').innerHTML;
        const reportTitle = document.querySelector('.modal-content .modal-header h3').textContent;

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="UTF-8">
                <title>${reportTitle}</title>
                <style>
                    body { font-family: 'Arial', sans-serif; direction: rtl; text-align: right; margin: 20px; }
                    .report-header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
                    th { background-color: #f5f5f5; }
                    .summary-cards { display: flex; justify-content: space-around; margin-bottom: 20px; }
                    .summary-card { text-align: center; padding: 15px; border: 1px solid #ddd; }
                    .amount { font-weight: bold; font-size: 1.2em; }
                    .text-success { color: #28a745; }
                    .text-danger { color: #dc3545; }
                    .text-warning { color: #ffc107; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                <div class="report-header">
                    <h1>${reportTitle}</h1>
                    <p>تاريخ الطباعة: ${new Date().toLocaleDateString('ar-SA')}</p>
                </div>
                ${reportContent}
            </body>
            </html>
        `);

        printWindow.document.close();
        printWindow.print();
    }

    // دوال مساعدة
    getPaymentTypeText(type) {
        const types = {
            'cash': 'نقدي',
            'credit': 'آجل',
            'card': 'بطاقة'
        };
        return types[type] || 'نقدي';
    }

    getMovementTypeText(type) {
        const types = {
            'in': 'إدخال',
            'out': 'إخراج',
            'adjustment': 'تعديل'
        };
        return types[type] || type;
    }

    getReferenceTypeText(type) {
        const types = {
            'sale': 'بيع',
            'purchase': 'شراء',
            'adjustment': 'تعديل',
            'initial': 'رصيد أولي'
        };
        return types[type] || type;
    }
}

// إنشاء مثيل من مدير التقارير
const reports = new ReportsManager();
