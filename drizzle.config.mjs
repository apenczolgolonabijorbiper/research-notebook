import {defineConfig} from 'drizzle-kit';
export default defineConfig({schema:'./sites/schema.mjs',out:'./drizzle',dialect:'sqlite'});
