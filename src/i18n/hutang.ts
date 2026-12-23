const keys = ['debt.title', 'debt.desc', 'debt.owe', 'debt.lend', 'debt.name', 'debt.amount', 'debt.save', 'debt.paid', 'debt.del', 'debt.cancel', 'debt.empty', 'tab.Alat', 'tool.calc', 'tool.calcD'];
const make = (s: string) => Object.fromEntries(s.split('|').map((v, i) => [keys[i], v]));
export default {
  id: make('Hutang|Catat hutang dan piutang|Saya hutang|Piutang|Nama|Jumlah|Simpan|Lunas|Hapus|Batal|Belum ada catatan|Alat|Kalkulator|Hitung cepat'),
  en: make('Debts|Track debts and receivables|I owe|Owed to me|Name|Amount|Save|Paid|Delete|Cancel|No records yet|Tools|Calculator|Quick math'),
  zh: make('债务|记录欠款和应收款|我欠的|欠我的|姓名|金额|保存|已结清|删除|取消|暂无记录|工具|计算器|快速计算'),
  hi: make('उधार|देनदारी और लेनदारी दर्ज करें|मुझे देना है|मुझे लेना है|नाम|राशि|सहेजें|चुकता|हटाएँ|रद्द करें|कोई रिकॉर्ड नहीं|टूल|कैलकुलेटर|झटपट हिसाब'),
  es: make('Deudas|Registra deudas y cobros|Debo|Me deben|Nombre|Importe|Guardar|Pagado|Eliminar|Cancelar|Sin registros|Útiles|Calculadora|Cálculo rápido'),
  ar: make('الديون|سجّل ما عليك وما لك|عليّ|لي|الاسم|المبلغ|حفظ|مسدّد|حذف|إلغاء|لا توجد سجلات|أدوات|الحاسبة|حساب سريع'),
  fr: make('Dettes|Suivre dettes et créances|Je dois|On me doit|Nom|Montant|Enregistrer|Payé|Supprimer|Annuler|Aucun enregistrement|Outils|Calculatrice|Calcul rapide'),
} as Record<string, Record<string, string>>;
