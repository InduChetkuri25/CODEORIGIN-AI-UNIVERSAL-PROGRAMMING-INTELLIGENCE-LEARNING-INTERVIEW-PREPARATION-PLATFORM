import {test, expect, chromium, devices} from '@playwright/test'

test('installable manifest, offline restart, coding and persistent guest work', async ({baseURL,launchOptions},testInfo)=>{
  // Browser installation requires a regular profile. Playwright defaults to private browsing.
  const context=await chromium.launchPersistentContext('',{
    ...launchOptions,baseURL,
    ...(testInfo.project.name==='Desktop'?{viewport:{width:1440,height:960}}:devices['Pixel 7'])
  })
  try {
  const page=await context.newPage()
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto('./#/offline')
  await expect(page.getByText('Offline ready',{exact:true})).toBeVisible()
  const manifest=await page.evaluate(async()=>await (await fetch('./manifest.webmanifest')).json())
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.map((i:{sizes:string})=>i.sizes)).toEqual(['192x192','512x512'])
  const cdp=await context.newCDPSession(page)
  const check=await cdp.send('Page.getInstallabilityErrors')
  expect(check.installabilityErrors).toEqual([])
  await page.goto('./#/dashboard')
  await page.getByRole('button',{name:'Bookmark Pair Sum',exact:true}).click()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button',{name:'Remove bookmark for Pair Sum'})).toBeVisible()
  await page.getByRole('button',{name:'Start learning'}).click()
  await page.getByRole('button',{name:'See example'}).click()
  await page.getByRole('button',{name:'Run',exact:true}).click()
  await expect(page.locator('.ed-body[aria-live]')).toContainText('Falcons 16')
  await page.goto('./#/editor')
  for(const language of ['Python','JavaScript']){
    await page.getByRole('button',{name:language,exact:true}).click()
    await page.getByRole('button',{name:'Input',exact:true}).click()
    await page.getByLabel('Standard input').fill('offline '+language)
    await page.getByRole('button',{name:'Run',exact:true}).click()
    await expect(page.locator('.ed-body[aria-live]')).toContainText('Hello, offline '+language+'!')
  }
  await page.goto('./#/solve/pair-sum')
  await page.getByRole('button',{name:'Run tests',exact:true}).click()
  await expect(page.locator('.ed-body[aria-live]')).toContainText('Shortest failing input tested')
  await page.goto('./#/editor/javascript')
  await page.reload()
  await page.getByRole('button',{name:'Input',exact:true}).click()
  await expect(page.getByLabel('Standard input')).toHaveValue('offline JavaScript')
  await context.setOffline(false)
  await expect(page.locator('.connection')).toHaveText('Online')
  expect(errors).toEqual([])
  } finally { await context.close() }
})

test('navigation and readable page widths',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto('./')
  await expect(page.locator('h1')).toContainText('Guest')
  for(const pageName of ['learn','dsa','interview','import','tutor','progress','review','notebook','profile','settings','languages','offline','account','practice','saved','roadmaps','solve/pair-sum','editor','privacy','terms']){
    await page.goto('./#/'+pageName)
    await page.waitForTimeout(350)
    await expect(page.locator('main')).not.toContainText('This page could not load')
    await expect(page.locator('main h1').first()).toBeVisible()
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
    expect.soft(overflow,pageName+' horizontal overflow').toBeLessThanOrEqual(1)
  }
  expect(errors).toEqual([])
})

test('lesson grading, progress and the offline placement diagnostic',async({page,context})=>{
  await page.goto('./#/offline')
  await expect(page.getByText('Offline ready',{exact:true})).toBeVisible()
  await context.setOffline(true)
  await page.goto('./#/learn/python-variables-and-data-types')
  await page.getByRole('button',{name:'Check understanding',exact:true}).click()
  await page.getByRole('radio',{name:'runs + 1',exact:true}).check()
  await page.getByRole('button',{name:'Check answer'}).click()
  await expect(page.getByText('Correct. Lesson completed.')).toBeVisible()
  await page.goto('./#/dashboard')
  await expect(page.locator('.course-progress')).toContainText('10%')
  await page.goto('./#/interview')
  await page.getByRole('button',{name:/Aptitude/}).click()
  await page.getByRole('button',{name:'Start interview'}).click()
  for(const [index,answer] of ['30','25','14','0.5','2','20'].entries()){
    await page.getByLabel('Your response').fill(answer)
    await page.getByRole('button',{name:index===5?'View report':'Next question'}).click()
  }
  await expect(page.locator('main')).toContainText('5 / 6 correct')
  await page.reload()
  await expect(page.locator('.iv-history')).toHaveCount(1)
})
