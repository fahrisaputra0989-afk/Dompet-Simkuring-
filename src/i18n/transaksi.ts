const id = {
  'tx.dAll': 'Semua tanggal', 'tx.dToday': 'Hari ini', 'tx.dYest': 'Kemarin', 'tx.dMonth': 'Bulan ini',
  'tx.dLast': 'Bulan lalu', 'tx.d7': '7 hari', 'tx.d30': '30 hari',
  'tx.fAll': 'Semua', 'tx.fExp': 'Pengeluaran', 'tx.fInc': 'Pemasukan',
  'tx.search': 'Cari catatan atau kategori', 'tx.allCat': 'Semua kategori',
  'tx.deleted': 'Transaksi dihapus', 'tx.undo': 'Urungkan',
};
const en = {
  'tx.dAll': 'All dates', 'tx.dToday': 'Today', 'tx.dYest': 'Yesterday', 'tx.dMonth': 'This month',
  'tx.dLast': 'Last month', 'tx.d7': '7 days', 'tx.d30': '30 days',
  'tx.fAll': 'All', 'tx.fExp': 'Expenses', 'tx.fInc': 'Income',
  'tx.search': 'Search notes or categories', 'tx.allCat': 'All categories',
  'tx.deleted': 'Transaction deleted', 'tx.undo': 'Undo',
};
const zh = {
  'tx.dAll': '全部日期', 'tx.dToday': '今天', 'tx.dYest': '昨天', 'tx.dMonth': '本月',
  'tx.dLast': '上月', 'tx.d7': '7天', 'tx.d30': '30天',
  'tx.fAll': '全部', 'tx.fExp': '支出', 'tx.fInc': '收入',
  'tx.search': '搜索备注或分类', 'tx.allCat': '全部分类',
  'tx.deleted': '交易已删除', 'tx.undo': '撤销',
};
const hi = {
  'tx.dAll': 'सभी तारीख़ें', 'tx.dToday': 'आज', 'tx.dYest': 'कल', 'tx.dMonth': 'इस महीने',
  'tx.dLast': 'पिछले महीने', 'tx.d7': '7 दिन', 'tx.d30': '30 दिन',
  'tx.fAll': 'सभी', 'tx.fExp': 'खर्च', 'tx.fInc': 'आय',
  'tx.search': 'नोट या श्रेणी खोजें', 'tx.allCat': 'सभी श्रेणियाँ',
  'tx.deleted': 'लेन-देन हटाया गया', 'tx.undo': 'पूर्ववत करें',
};
const es = {
  'tx.dAll': 'Todas las fechas', 'tx.dToday': 'Hoy', 'tx.dYest': 'Ayer', 'tx.dMonth': 'Este mes',
  'tx.dLast': 'Mes pasado', 'tx.d7': '7 días', 'tx.d30': '30 días',
  'tx.fAll': 'Todos', 'tx.fExp': 'Gastos', 'tx.fInc': 'Ingresos',
  'tx.search': 'Buscar notas o categorías', 'tx.allCat': 'Todas las categorías',
  'tx.deleted': 'Movimiento eliminado', 'tx.undo': 'Deshacer',
};
const ar = {
  'tx.dAll': 'كل التواريخ', 'tx.dToday': 'اليوم', 'tx.dYest': 'أمس', 'tx.dMonth': 'هذا الشهر',
  'tx.dLast': 'الشهر الماضي', 'tx.d7': '7 أيام', 'tx.d30': '30 يومًا',
  'tx.fAll': 'الكل', 'tx.fExp': 'المصروفات', 'tx.fInc': 'الدخل',
  'tx.search': 'ابحث في الملاحظات أو الفئات', 'tx.allCat': 'كل الفئات',
  'tx.deleted': 'تم حذف المعاملة', 'tx.undo': 'تراجع',
};
const fr = {
  'tx.dAll': 'Toutes les dates', 'tx.dToday': "Aujourd'hui", 'tx.dYest': 'Hier', 'tx.dMonth': 'Ce mois-ci',
  'tx.dLast': 'Mois dernier', 'tx.d7': '7 jours', 'tx.d30': '30 jours',
  'tx.fAll': 'Tout', 'tx.fExp': 'Dépenses', 'tx.fInc': 'Revenus',
  'tx.search': 'Rechercher notes ou catégories', 'tx.allCat': 'Toutes les catégories',
  'tx.deleted': 'Opération supprimée', 'tx.undo': 'Annuler',
};
export default { id, en, zh, hi, es, ar, fr } as Record<string, Record<string, string>>;
