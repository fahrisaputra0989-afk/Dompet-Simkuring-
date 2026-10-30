import { type SQLiteDatabase } from 'expo-sqlite';

export type Category = {
  id: number;
  name: string;
  type: 'income' | 'expense';
  icon: string;
};

export async function getCategories(
  db: SQLiteDatabase,
  type: 'income' | 'expense'
): Promise<Category[]> {
  return db.getAllAsync<Category>(
    'SELECT id, name, type, icon FROM categories WHERE type = ? AND is_archived = 0 ORDER BY id',
    type
  );
}

export async function getAllCategories(db: SQLiteDatabase): Promise<Category[]> {
  return db.getAllAsync<Category>(
    'SELECT id, name, type, icon FROM categories WHERE is_archived = 0 ORDER BY type DESC, id'
  );
}
