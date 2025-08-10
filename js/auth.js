// نظام المصادقة وإدارة المستخدمين
class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.initAuth();
    }

    // تهيئة نظام المصادقة
    initAuth() {
        // التحقق من وجود جلسة مفتوحة
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.showMainApp();
        } else {
            this.showLoginScreen();
        }

        // ربط أحداث تسجيل الدخول والخروج
        this.bindEvents();
    }

    // ربط الأحداث
    bindEvents() {
        // تسجيل الدخول
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }

        // تسجيل الخروج
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                this.handleLogout();
            });
        }
    }

    // معالجة تسجيل الدخول
    async handleLogin() {
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();

        if (!username || !password) {
            this.showAlert('يرجى إدخال اسم المستخدم وكلمة المرور', 'error');
            return;
        }

        // التحقق من بيانات المستخدم
        const user = await this.authenticateUser(username, password);
        
        if (user) {
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.showMainApp();
            this.showAlert(`مرحباً ${user.full_name}`, 'success');
        } else {
            this.showAlert('اسم المستخدم أو كلمة المرور غير صحيحة', 'error');
        }
    }

    // التحقق من صحة بيانات المستخدم
    async authenticateUser(username, password) {
        try {
            // انتظار تهيئة قاعدة البيانات
            await this.waitForDatabase();

            console.log('محاولة تسجيل الدخول للمستخدم:', username);

            const users = db.select(
                'SELECT * FROM users WHERE username = ? AND password = ?',
                [username, password]
            );

            console.log('نتائج البحث:', users);
            return users.length > 0 ? users[0] : null;

        } catch (error) {
            console.error('خطأ في التحقق من المستخدم:', error);
            return null;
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

    // معالجة تسجيل الخروج
    handleLogout() {
        if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
            this.currentUser = null;
            localStorage.removeItem('currentUser');
            this.showLoginScreen();
        }
    }

    // عرض شاشة تسجيل الدخول
    showLoginScreen() {
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('mainApp').style.display = 'none';
        
        // مسح الحقول
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
        document.getElementById('username').focus();
    }

    // عرض التطبيق الرئيسي
    showMainApp() {
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('mainApp').style.display = 'grid';
        
        // تحديث اسم المستخدم في الشريط العلوي
        if (this.currentUser) {
            document.getElementById('currentUser').textContent = 
                `مرحباً، ${this.currentUser.full_name}`;
        }
    }

    // التحقق من الصلاحيات
    hasPermission(permission) {
        if (!this.currentUser) return false;
        
        const role = this.currentUser.role;
        
        const permissions = {
            'admin': ['all'],
            'manager': ['view_reports', 'manage_inventory', 'manage_customers', 'manage_suppliers', 'sales'],
            'employee': ['sales', 'view_inventory']
        };

        return permissions[role]?.includes('all') || 
               permissions[role]?.includes(permission);
    }

    // إنشاء مستخدم جديد
    async createUser(userData) {
        if (!this.hasPermission('all')) {
            this.showAlert('ليس لديك صلاحية لإنشاء مستخدمين جدد', 'error');
            return false;
        }

        const { username, password, role, fullName } = userData;

        // التحقق من عدم وجود المستخدم مسبقاً
        const existingUser = db.select(
            'SELECT id FROM users WHERE username = ?',
            [username]
        );

        if (existingUser.length > 0) {
            this.showAlert('اسم المستخدم موجود مسبقاً', 'error');
            return false;
        }

        // إنشاء المستخدم
        const success = db.run(
            'INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)',
            [username, password, role, fullName]
        );

        if (success) {
            this.showAlert('تم إنشاء المستخدم بنجاح', 'success');
            return true;
        } else {
            this.showAlert('حدث خطأ أثناء إنشاء المستخدم', 'error');
            return false;
        }
    }

    // تحديث بيانات المستخدم
    async updateUser(userId, userData) {
        if (!this.hasPermission('all') && this.currentUser.id !== userId) {
            this.showAlert('ليس لديك صلاحية لتعديل هذا المستخدم', 'error');
            return false;
        }

        const { username, password, role, fullName } = userData;
        
        let query = 'UPDATE users SET username = ?, role = ?, full_name = ?';
        let params = [username, role, fullName];

        if (password) {
            query += ', password = ?';
            params.push(password);
        }

        query += ' WHERE id = ?';
        params.push(userId);

        const success = db.run(query, params);

        if (success) {
            this.showAlert('تم تحديث بيانات المستخدم بنجاح', 'success');
            
            // تحديث البيانات المحفوظة إذا كان المستخدم الحالي
            if (this.currentUser.id === userId) {
                this.currentUser.username = username;
                this.currentUser.role = role;
                this.currentUser.full_name = fullName;
                localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
            }
            
            return true;
        } else {
            this.showAlert('حدث خطأ أثناء تحديث بيانات المستخدم', 'error');
            return false;
        }
    }

    // حذف مستخدم
    async deleteUser(userId) {
        if (!this.hasPermission('all')) {
            this.showAlert('ليس لديك صلاحية لحذف المستخدمين', 'error');
            return false;
        }

        if (this.currentUser.id === userId) {
            this.showAlert('لا يمكنك حذف حسابك الخاص', 'error');
            return false;
        }

        if (confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
            const success = db.run('DELETE FROM users WHERE id = ?', [userId]);
            
            if (success) {
                this.showAlert('تم حذف المستخدم بنجاح', 'success');
                return true;
            } else {
                this.showAlert('حدث خطأ أثناء حذف المستخدم', 'error');
                return false;
            }
        }
        
        return false;
    }

    // الحصول على جميع المستخدمين
    getAllUsers() {
        if (!this.hasPermission('all')) {
            return [];
        }

        return db.select('SELECT id, username, role, full_name, created_at FROM users ORDER BY created_at DESC');
    }

    // عرض رسالة تنبيه
    showAlert(message, type = 'info') {
        // إنشاء عنصر التنبيه
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        alert.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
            <button class="alert-close">&times;</button>
        `;

        // إضافة الأنماط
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
            animation: slideIn 0.3s ease-out;
        `;

        // إضافة التنبيه إلى الصفحة
        document.body.appendChild(alert);

        // إزالة التنبيه عند النقر على زر الإغلاق
        alert.querySelector('.alert-close').addEventListener('click', () => {
            alert.remove();
        });

        // إزالة التنبيه تلقائياً بعد 5 ثوان
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 5000);
    }

    // الحصول على المستخدم الحالي
    getCurrentUser() {
        return this.currentUser;
    }
}

// إنشاء مثيل من نظام المصادقة
const auth = new AuthSystem();

// إضافة أنماط CSS للتنبيهات
const alertStyles = document.createElement('style');
alertStyles.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .alert-close {
        background: none;
        border: none;
        font-size: 1.2rem;
        cursor: pointer;
        padding: 0;
        margin-right: 10px;
    }
`;
document.head.appendChild(alertStyles);
