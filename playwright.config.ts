import { defineConfig, devices } from '@playwright/test'
import { existsSync } from 'node:fs'
const executablePath = process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)

export default defineConfig({
  testDir:'tests', testMatch:'*.spec.ts', workers:1, timeout:100000, expect:{timeout:20000},
  use:{baseURL:process.env.APP_URL||'http://localhost:3000',launchOptions:{executablePath}},
  projects:[
    {name:'Desktop',use:{viewport:{width:1440,height:960}}},
    {name:'Android emulation',use:{...devices['Pixel 7'],browserName:'chromium'}}
  ],
  webServer:process.env.APP_URL?undefined:{
    command:'npm start', url:'http://localhost:3000/healthz', reuseExistingServer:!process.env.CI,
    env:{DATA_DIR:'memory://'}
  }
})
