// تحميل SQL.js مباشرة
console.log('بدء تحميل SQL.js...');

// تحميل SQL.js من المصدر الأول
const script = document.createElement('script');
script.src = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/sql-wasm.js';

script.onload = function() {
    console.log('تم تحميل مكتبة SQL.js بنجاح');

    // تهيئة SQL.js فوراً
    initSqlJs({
        locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
    }).then(function(SQL) {
        window.SQL = SQL;
        console.log('تم تهيئة SQL.js بنجاح');

        // تهيئة قاعدة البيانات فوراً
        if (typeof Database !== 'undefined') {
            console.log('بدء تهيئة قاعدة البيانات...');
        }

        // إرسال حدث لإعلام باقي الكود أن SQL.js جاهز
        document.dispatchEvent(new CustomEvent('sqlJsReady'));
    }).catch(function(error) {
        console.error('خطأ في تهيئة SQL.js:', error);
        alert('خطأ في تحميل قاعدة البيانات: ' + error.message);
    });
};

script.onerror = function() {
    console.error('فشل في تحميل مكتبة SQL.js من المصدر الأول');

    // محاولة تحميل من مصدر بديل
    const fallbackScript = document.createElement('script');
    fallbackScript.src = 'https://unpkg.com/sql.js@1.8.0/dist/sql-wasm.js';

    fallbackScript.onload = function() {
        console.log('تم تحميل SQL.js من المصدر البديل');

        initSqlJs({
            locateFile: file => `https://unpkg.com/sql.js@1.8.0/dist/${file}`
        }).then(function(SQL) {
            window.SQL = SQL;
            console.log('تم تهيئة SQL.js بنجاح من المصدر البديل');
            document.dispatchEvent(new CustomEvent('sqlJsReady'));
        }).catch(function(error) {
            console.error('خطأ في تهيئة SQL.js من المصدر البديل:', error);
            alert('خطأ في تحميل قاعدة البيانات: ' + error.message);
        });
    };

    fallbackScript.onerror = function() {
        console.error('فشل في تحميل SQL.js من جميع المصادر');
        alert('خطأ: لا يمكن تحميل قاعدة البيانات. يرجى التأكد من الاتصال بالإنترنت والمحاولة مرة أخرى.');
    };

    document.head.appendChild(fallbackScript);
};

document.head.appendChild(script);
