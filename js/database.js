// إدارة قاعدة البيانات SQLite
class Database {
    constructor() {
        this.db = null;
        this.initDatabase();
    }

    // تهيئة قاعدة البيانات
    async initDatabase() {
        try {
            console.log('انتظار تحميل SQL.js...');

            // انتظار تحميل SQL.js
            await this.waitForSqlJs();

            console.log('بدء تهيئة قاعدة البيانات...');

            // محاولة تحميل قاعدة البيانات المحفوظة
            const savedDb = localStorage.getItem('accountingDB');
            if (savedDb) {
                console.log('تحميل قاعدة البيانات المحفوظة...');
                const uInt8Array = new Uint8Array(JSON.parse(savedDb));
                this.db = new window.SQL.Database(uInt8Array);
                console.log('تم تحميل قاعدة البيانات المحفوظة بنجاح');
            } else {
                console.log('إنشاء قاعدة بيانات جديدة...');
                this.db = new window.SQL.Database();
                this.createTables();
                this.insertDefaultData();
                this.saveDatabase();
                console.log('تم إنشاء قاعدة بيانات جديدة بنجاح');
            }

            console.log('تم تهيئة قاعدة البيانات بنجاح');

            // إرسال حدث لإعلام التطبيق أن قاعدة البيانات جاهزة
            document.dispatchEvent(new CustomEvent('databaseReady'));

        } catch (error) {
            console.error('خطأ في تهيئة قاعدة البيانات:', error);
            alert('خطأ في تهيئة قاعدة البيانات: ' + error.message);
        }
    }

    // انتظار تحميل SQL.js
    waitForSqlJs() {
        return new Promise((resolve) => {
            if (window.SQL) {
                resolve();
            } else {
                document.addEventListener('sqlJsReady', resolve, { once: true });
            }
        });
    }

    // إنشاء الجداول
    createTables() {
        const tables = [
            // جدول المستخدمين
            `CREATE TABLE users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'employee',
                full_name TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,

            // جدول الفئات
            `CREATE TABLE categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,

            // جدول المنتجات
            `CREATE TABLE products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                category_id INTEGER,
                purchase_price DECIMAL(10,2) NOT NULL,
                selling_price DECIMAL(10,2) NOT NULL,
                quantity INTEGER DEFAULT 0,
                min_quantity INTEGER DEFAULT 5,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (category_id) REFERENCES categories (id)
            )`,

            // جدول العملاء
            `CREATE TABLE customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT,
                address TEXT,
                email TEXT,
                balance DECIMAL(10,2) DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,

            // جدول الموردين
            `CREATE TABLE suppliers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT,
                address TEXT,
                email TEXT,
                balance DECIMAL(10,2) DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,

            // جدول فواتير البيع
            `CREATE TABLE sales_invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                invoice_number TEXT UNIQUE NOT NULL,
                customer_id INTEGER,
                total_amount DECIMAL(10,2) NOT NULL,
                paid_amount DECIMAL(10,2) DEFAULT 0,
                payment_type TEXT DEFAULT 'cash',
                discount DECIMAL(10,2) DEFAULT 0,
                notes TEXT,
                user_id INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (customer_id) REFERENCES customers (id),
                FOREIGN KEY (user_id) REFERENCES users (id)
            )`,

            // جدول تفاصيل فواتير البيع
            `CREATE TABLE sales_invoice_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                invoice_id INTEGER NOT NULL,
                product_id INTEGER NOT NULL,
                quantity INTEGER NOT NULL,
                unit_price DECIMAL(10,2) NOT NULL,
                total_price DECIMAL(10,2) NOT NULL,
                FOREIGN KEY (invoice_id) REFERENCES sales_invoices (id),
                FOREIGN KEY (product_id) REFERENCES products (id)
            )`,

            // جدول فواتير الشراء
            `CREATE TABLE purchase_invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                invoice_number TEXT UNIQUE NOT NULL,
                supplier_id INTEGER,
                total_amount DECIMAL(10,2) NOT NULL,
                paid_amount DECIMAL(10,2) DEFAULT 0,
                notes TEXT,
                user_id INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
                FOREIGN KEY (user_id) REFERENCES users (id)
            )`,

            // جدول تفاصيل فواتير الشراء
            `CREATE TABLE purchase_invoice_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                invoice_id INTEGER NOT NULL,
                product_id INTEGER NOT NULL,
                quantity INTEGER NOT NULL,
                unit_price DECIMAL(10,2) NOT NULL,
                total_price DECIMAL(10,2) NOT NULL,
                FOREIGN KEY (invoice_id) REFERENCES purchase_invoices (id),
                FOREIGN KEY (product_id) REFERENCES products (id)
            )`,

            // جدول المدفوعات
            `CREATE TABLE payments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                type TEXT NOT NULL, -- 'customer' or 'supplier'
                reference_id INTEGER NOT NULL,
                amount DECIMAL(10,2) NOT NULL,
                payment_method TEXT DEFAULT 'cash',
                notes TEXT,
                user_id INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )`,

            // جدول حركات المخزون
            `CREATE TABLE inventory_movements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL,
                movement_type TEXT NOT NULL, -- 'in', 'out', 'adjustment'
                quantity INTEGER NOT NULL,
                reference_type TEXT, -- 'sale', 'purchase', 'adjustment'
                reference_id INTEGER,
                notes TEXT,
                user_id INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (product_id) REFERENCES products (id),
                FOREIGN KEY (user_id) REFERENCES users (id)
            )`
        ];

        tables.forEach(tableSQL => {
            this.db.run(tableSQL);
        });
    }

    // إدراج البيانات الافتراضية
    insertDefaultData() {
        // إنشاء مستخدم افتراضي (المدير)
        this.db.run(`INSERT INTO users (username, password, role, full_name) 
                     VALUES ('admin', 'admin123', 'admin', 'المدير العام')`);

        // إنشاء فئات افتراضية
        const categories = [
            'إلكترونيات',
            'ملابس',
            'أغذية',
            'مستلزمات منزلية',
            'أدوات مكتبية'
        ];

        categories.forEach(category => {
            this.db.run(`INSERT INTO categories (name) VALUES (?)`, [category]);
        });

        this.saveDatabase();
    }

    // حفظ قاعدة البيانات في التخزين المحلي
    saveDatabase() {
        if (this.db) {
            const data = this.db.export();
            const buffer = Array.from(data);
            localStorage.setItem('accountingDB', JSON.stringify(buffer));
        }
    }

    // تنفيذ استعلام SELECT
    select(query, params = []) {
        try {
            const stmt = this.db.prepare(query);
            if (params.length > 0) {
                stmt.bind(params);
            }
            const result = [];
            while (stmt.step()) {
                result.push(stmt.getAsObject());
            }
            stmt.free();
            return result;
        } catch (error) {
            console.error('خطأ في تنفيذ الاستعلام:', error);
            console.error('الاستعلام:', query);
            console.error('المعاملات:', params);
            return [];
        }
    }

    // تنفيذ استعلام INSERT/UPDATE/DELETE
    run(query, params = []) {
        try {
            const stmt = this.db.prepare(query);
            stmt.run(params);
            stmt.free();
            this.saveDatabase();
            return true;
        } catch (error) {
            console.error('خطأ في تنفيذ الاستعلام:', error);
            return false;
        }
    }

    // الحصول على آخر ID مُدرج
    getLastInsertId() {
        const result = this.select('SELECT last_insert_rowid() as id');
        return result[0]?.id || 0;
    }

    // نسخ احتياطي من قاعدة البيانات
    exportDatabase() {
        if (this.db) {
            const data = this.db.export();
            const blob = new Blob([data], { type: 'application/octet-stream' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `backup_${new Date().toISOString().split('T')[0]}.db`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    }

    // استيراد قاعدة بيانات
    async importDatabase(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            const uInt8Array = new Uint8Array(arrayBuffer);
            
            const SQL = await initSqlJs({
                locateFile: file => `js/${file}`
            });
            
            this.db = new SQL.Database(uInt8Array);
            this.saveDatabase();
            return true;
        } catch (error) {
            console.error('خطأ في استيراد قاعدة البيانات:', error);
            return false;
        }
    }
}

// إنشاء مثيل واحد من قاعدة البيانات
const db = new Database();
