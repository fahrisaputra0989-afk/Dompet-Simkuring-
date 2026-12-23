type D = Record<string, string>;
const mk = (g: string[], w: string[], ms: string[], mf: string[], o: D): D => {
  const r: D = { ...o };
  g.forEach((v, i) => { r['greet.' + (i + 1)] = v; });
  w.forEach((v, i) => { r['wd.' + i] = v; });
  ms.forEach((v, i) => { r['mon.' + i] = v; });
  mf.forEach((v, i) => { r['month.' + i] = v; });
  return r;
};

const id = mk(
  ['Selamat pagi', 'Selamat siang', 'Selamat sore', 'Selamat malam'],
  ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  {
    'fmt.todayLong': '{wd}, {d} {m}', 'fmt.short': '{d} {m}', 'fmt.monthYear': '{m} {y}', 'range.to': 's/d',
    'rel.now': 'baru saja', 'rel.min': '{n} menit lalu', 'rel.hour': '{n} jam lalu', 'rel.day': '{n} hari lalu',
    'day.today': 'Hari ini', 'day.yesterday': 'Kemarin',
    'home.total': 'Total saldo', 'home.fxEst': 'Perkiraan, kurs ', 'home.fxNone': 'Kurs belum ada, buka tab Pasar dulu',
    'home.in': 'Masuk', 'home.out': 'Keluar', 'home.market': 'Pasar', 'home.marketD': 'Kurs, saham, dan kripto',
    'home.recent': 'Transaksi terbaru', 'home.seeAll': 'Lihat semua', 'home.empty': 'Belum ada transaksi',
    'home.emptyD': 'Ketuk tombol + untuk mencatat yang pertama.', 'home.addNow': 'Catat sekarang',
    'tx.transfer': 'Transfer',
  }
);

const en = mk(
  ['Good morning', 'Good afternoon', 'Good afternoon', 'Good evening'],
  ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  {
    'fmt.todayLong': '{wd}, {m} {d}', 'fmt.short': '{m} {d}', 'fmt.monthYear': '{m} {y}', 'range.to': 'to',
    'rel.now': 'just now', 'rel.min': '{n} min ago', 'rel.hour': '{n} h ago', 'rel.day': '{n} d ago',
    'day.today': 'Today', 'day.yesterday': 'Yesterday',
    'home.total': 'Total balance', 'home.fxEst': 'Estimate, rate ', 'home.fxNone': 'No rate yet, open the Market tab first',
    'home.in': 'Income', 'home.out': 'Expense', 'home.market': 'Market', 'home.marketD': 'Exchange rates, stocks, and crypto',
    'home.recent': 'Recent transactions', 'home.seeAll': 'See all', 'home.empty': 'No transactions yet',
    'home.emptyD': 'Tap the + button to record your first one.', 'home.addNow': 'Add now',
    'tx.transfer': 'Transfer',
  }
);

const zh = mk(
  ['早上好', '中午好', '下午好', '晚上好'],
  ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  {
    'fmt.todayLong': '{m}{d}日 {wd}', 'fmt.short': '{m}{d}日', 'fmt.monthYear': '{y}年{m}', 'range.to': '至',
    'rel.now': '刚刚', 'rel.min': '{n}分钟前', 'rel.hour': '{n}小时前', 'rel.day': '{n}天前',
    'day.today': '今天', 'day.yesterday': '昨天',
    'home.total': '总余额', 'home.fxEst': '估算，汇率 ', 'home.fxNone': '暂无汇率，请先打开市场页',
    'home.in': '收入', 'home.out': '支出', 'home.market': '市场', 'home.marketD': '汇率、股票和加密货币',
    'home.recent': '最近交易', 'home.seeAll': '查看全部', 'home.empty': '暂无交易',
    'home.emptyD': '点按 + 按钮记录第一笔。', 'home.addNow': '立即记账',
    'tx.transfer': '转账',
  }
);

const hi = mk(
  ['सुप्रभात', 'नमस्कार', 'नमस्कार', 'शुभ संध्या'],
  ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  {
    'fmt.todayLong': '{wd}, {d} {m}', 'fmt.short': '{d} {m}', 'fmt.monthYear': '{m} {y}', 'range.to': 'से',
    'rel.now': 'अभी-अभी', 'rel.min': '{n} मिनट पहले', 'rel.hour': '{n} घंटे पहले', 'rel.day': '{n} दिन पहले',
    'day.today': 'आज', 'day.yesterday': 'कल',
    'home.total': 'कुल बैलेंस', 'home.fxEst': 'अनुमानित, दर ', 'home.fxNone': 'अभी दर उपलब्ध नहीं, पहले बाज़ार टैब खोलें',
    'home.in': 'आय', 'home.out': 'खर्च', 'home.market': 'बाज़ार', 'home.marketD': 'विनिमय दर, शेयर और क्रिप्टो',
    'home.recent': 'हाल के लेन-देन', 'home.seeAll': 'सभी देखें', 'home.empty': 'अभी कोई लेन-देन नहीं',
    'home.emptyD': 'पहला दर्ज करने के लिए + बटन दबाएँ।', 'home.addNow': 'अभी जोड़ें',
    'tx.transfer': 'ट्रांसफ़र',
  }
);

const es = mk(
  ['Buenos días', 'Buenas tardes', 'Buenas tardes', 'Buenas noches'],
  ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  {
    'fmt.todayLong': '{wd}, {d} de {m}', 'fmt.short': '{d} {m}', 'fmt.monthYear': '{m} de {y}', 'range.to': 'al',
    'rel.now': 'justo ahora', 'rel.min': 'hace {n} min', 'rel.hour': 'hace {n} h', 'rel.day': 'hace {n} d',
    'day.today': 'Hoy', 'day.yesterday': 'Ayer',
    'home.total': 'Saldo total', 'home.fxEst': 'Aproximado, tasa ', 'home.fxNone': 'Aún no hay tasa, abre primero la pestaña Mercado',
    'home.in': 'Ingresos', 'home.out': 'Gastos', 'home.market': 'Mercado', 'home.marketD': 'Divisas, acciones y cripto',
    'home.recent': 'Movimientos recientes', 'home.seeAll': 'Ver todo', 'home.empty': 'Aún no hay movimientos',
    'home.emptyD': 'Toca el botón + para registrar el primero.', 'home.addNow': 'Añadir ahora',
    'tx.transfer': 'Transferencia',
  }
);

const ar = mk(
  ['صباح الخير', 'نهارك سعيد', 'مساء الخير', 'مساء الخير'],
  ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  {
    'fmt.todayLong': '{wd}، {d} {m}', 'fmt.short': '{d} {m}', 'fmt.monthYear': '{m} {y}', 'range.to': 'إلى',
    'rel.now': 'الآن', 'rel.min': 'قبل {n} دقيقة', 'rel.hour': 'قبل {n} ساعة', 'rel.day': 'قبل {n} يوم',
    'day.today': 'اليوم', 'day.yesterday': 'أمس',
    'home.total': 'إجمالي الرصيد', 'home.fxEst': 'تقريبي، السعر ', 'home.fxNone': 'لا يوجد سعر صرف بعد، افتح تبويب السوق أولًا',
    'home.in': 'الدخل', 'home.out': 'المصروف', 'home.market': 'السوق', 'home.marketD': 'أسعار الصرف والأسهم والعملات الرقمية',
    'home.recent': 'أحدث المعاملات', 'home.seeAll': 'عرض الكل', 'home.empty': 'لا توجد معاملات بعد',
    'home.emptyD': 'اضغط زر + لتسجيل أول معاملة.', 'home.addNow': 'سجّل الآن',
    'tx.transfer': 'تحويل',
  }
);

const fr = mk(
  ['Bonjour', 'Bonjour', 'Bon après-midi', 'Bonsoir'],
  ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  {
    'fmt.todayLong': '{wd} {d} {m}', 'fmt.short': '{d} {m}', 'fmt.monthYear': '{m} {y}', 'range.to': 'au',
    'rel.now': "à l'instant", 'rel.min': 'il y a {n} min', 'rel.hour': 'il y a {n} h', 'rel.day': 'il y a {n} j',
    'day.today': "Aujourd'hui", 'day.yesterday': 'Hier',
    'home.total': 'Solde total', 'home.fxEst': 'Estimation, taux ', 'home.fxNone': "Pas encore de taux, ouvrez d'abord l'onglet Marché",
    'home.in': 'Revenus', 'home.out': 'Dépenses', 'home.market': 'Marché', 'home.marketD': 'Taux de change, actions et crypto',
    'home.recent': 'Opérations récentes', 'home.seeAll': 'Tout voir', 'home.empty': 'Aucune opération',
    'home.emptyD': 'Appuyez sur + pour enregistrer la première.', 'home.addNow': 'Ajouter',
    'tx.transfer': 'Virement',
  }
);

export default { id, en, zh, hi, es, ar, fr } as Record<string, Record<string, string>>;
