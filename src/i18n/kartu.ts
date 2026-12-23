const id = {
  'nav.settings': 'Pengaturan', 'nav.goals': 'Target Tabungan',
  'card.notSet': 'Belum diatur', 'card.setNow': 'Atur sekarang', 'card.over': '{n} kategori melebihi batas',
  'card.sav': 'Tabungan', 'card.noGoal': 'Belum ada target',
  'card.goalsDone': '{n} target selesai', 'card.goalsActive': '{n} target aktif',
};
const en = {
  'nav.settings': 'Settings', 'nav.goals': 'Savings Goals',
  'card.notSet': 'Not set yet', 'card.setNow': 'Set up now', 'card.over': '{n} categories over the limit',
  'card.sav': 'Savings', 'card.noGoal': 'No goals yet',
  'card.goalsDone': '{n} goals completed', 'card.goalsActive': '{n} active goals',
};
const zh = {
  'nav.settings': '设置', 'nav.goals': '储蓄目标',
  'card.notSet': '尚未设置', 'card.setNow': '立即设置', 'card.over': '{n} 个分类超出上限',
  'card.sav': '储蓄', 'card.noGoal': '还没有目标',
  'card.goalsDone': '已完成 {n} 个目标', 'card.goalsActive': '{n} 个进行中目标',
};
const hi = {
  'nav.settings': 'सेटिंग्स', 'nav.goals': 'बचत लक्ष्य',
  'card.notSet': 'अभी सेट नहीं', 'card.setNow': 'अभी सेट करें', 'card.over': '{n} श्रेणियाँ सीमा से ऊपर',
  'card.sav': 'बचत', 'card.noGoal': 'अभी कोई लक्ष्य नहीं',
  'card.goalsDone': '{n} लक्ष्य पूरे', 'card.goalsActive': '{n} सक्रिय लक्ष्य',
};
const es = {
  'nav.settings': 'Ajustes', 'nav.goals': 'Metas de ahorro',
  'card.notSet': 'Sin configurar', 'card.setNow': 'Configurar ahora', 'card.over': '{n} categorías superan el límite',
  'card.sav': 'Ahorro', 'card.noGoal': 'Aún no hay metas',
  'card.goalsDone': '{n} metas completadas', 'card.goalsActive': '{n} metas activas',
};
const ar = {
  'nav.settings': 'الإعدادات', 'nav.goals': 'أهداف الادخار',
  'card.notSet': 'لم تُضبط بعد', 'card.setNow': 'اضبط الآن', 'card.over': '{n} فئات تجاوزت الحد',
  'card.sav': 'الادخار', 'card.noGoal': 'لا توجد أهداف بعد',
  'card.goalsDone': '{n} أهداف مكتملة', 'card.goalsActive': '{n} أهداف نشطة',
};
const fr = {
  'nav.settings': 'Réglages', 'nav.goals': "Objectifs d'épargne",
  'card.notSet': 'Non défini', 'card.setNow': 'Configurer', 'card.over': '{n} catégories au-dessus de la limite',
  'card.sav': 'Épargne', 'card.noGoal': 'Aucun objectif',
  'card.goalsDone': '{n} objectifs atteints', 'card.goalsActive': '{n} objectifs actifs',
};
export default { id, en, zh, hi, es, ar, fr } as Record<string, Record<string, string>>;
