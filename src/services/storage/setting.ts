import { DEFAULT_SETTINGS } from '@/constants/storage'
import type { SettingChange, Settings } from '@/types/setting'
import { withDb } from './db'

export const settingService = {
  getDetail: (): Promise<Settings> =>
    withDb(async (db) => {
      const records = await db.getAll('settings')
      return { ...DEFAULT_SETTINGS, ...Object.fromEntries(records.map(({ name, value }) => [name, value])) }
    }),

  update: ({ name, value }: SettingChange): Promise<void> =>
    withDb(async (db) => {
      const tx = db.transaction('settings', 'readwrite')
      const now = new Date().toISOString()
      const createdAt = (await tx.store.get(name))?.createdAt ?? now
      await Promise.all([tx.store.put({ name, value, createdAt, updatedAt: now }), tx.done])
    }),
}
