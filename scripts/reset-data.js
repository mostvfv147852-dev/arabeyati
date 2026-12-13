// يمسح بيانات الموقع ويعمل بيانات تجريبية جديدة من جديد
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'data', 'db.json');
if (fs.existsSync(file)) {
  fs.unlinkSync(file);
  console.log('تم مسح data/db.json');
} else {
  console.log('مفيش ملف بيانات أصلاً');
}
console.log('شغّل npm start والبيانات التجريبية هتتولد من جديد.');
