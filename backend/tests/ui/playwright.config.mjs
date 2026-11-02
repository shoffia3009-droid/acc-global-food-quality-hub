import {defineConfig} from '@playwright/test';
import {fileURLToPath} from 'node:url';
export default defineConfig({testDir:'.',testMatch:'upload.spec.mjs',timeout:120000,workers:1,reporter:[['list'],['json',{outputFile:'test-results/ui-results.json'}]],use:{baseURL:'http://127.0.0.1:4173',viewport:{width:1440,height:1000},trace:'off',video:'off',screenshot:'only-on-failure'},webServer:{command:'node tests/ui/server.mjs',cwd:fileURLToPath(new URL('../../',import.meta.url)),url:'http://127.0.0.1:4173/health',reuseExistingServer:false},outputDir:'test-results/browser'});
