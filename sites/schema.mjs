import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
// Same schema as Chelm's public D1 adapter; lifecycle semantics remain upstream-owned.
export const sessions=sqliteTable('chelm_sessions',{
  runtimeId:text('runtime_id').primaryKey(),version:integer('version').notNull(),value:text('value').notNull()
});
