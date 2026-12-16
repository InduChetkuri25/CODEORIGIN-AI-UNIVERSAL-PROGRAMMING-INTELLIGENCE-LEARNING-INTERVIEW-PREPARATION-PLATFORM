import {test,expect} from '@playwright/test'

test('image paste, custom answer, camera upload and an uncertain match offline',async({page,context})=>{
  page.on('pageerror',err=>console.log('page error',err.message))
  page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
  await page.goto('./#/offline')
  await expect(page.getByText('Offline ready',{exact:true})).toBeVisible()
  await context.setOffline(true)
  await page.goto('./#/dashboard')
  await page.evaluate(async ()=>{
    const canvas=document.createElement('canvas')
    canvas.width=990;canvas.height=240
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle='white';ctx.fillRect(0,0,990,240)
    ctx.fillStyle='black';ctx.font='bold 36px Arial'
    ctx.fillText('Two Sum',34,54)
    ctx.font='32px Arial'
    ctx.fillText('Find two indices whose values sum to the target.',34,120)
    ctx.fillText('Input: nums = [2, 7, 11, 15], target = 9',34,182)
    const blob=await new Promise<Blob>(resolve=>canvas.toBlob(b=>resolve(b!)))
    const data=new DataTransfer()
    data.items.add(new File([blob],'screenshot.png',{type:'image/png'}))
    document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))
  })
  const panel=page.locator('.photo-answer')
  await expect(panel).toContainText('Two Sum Indices',{timeout:30000})
  await expect(panel.locator('.vision-code')).toBeVisible()
  await expect(panel.locator('.answer-example')).toBeHidden()
  await expect(panel.locator('.overlap-box')).toBeHidden()
  await expect(panel.getByText('How to think it through')).toBeHidden()
  await panel.getByText('Example and explanation',{exact:true}).click()
  await expect(panel.locator('.answer-example')).toBeVisible()
  await expect(panel).toContainText('[0, 1]')
  await panel.getByText('Run example').click()
  await expect(panel.getByRole('status')).toHaveText('Passed · 0 1')
  const bytes=await page.evaluate(()=>{
    const c=document.createElement('canvas')
    c.width=630;c.height=220
    const ctx=c.getContext('2d')!
    ctx.fillStyle='#222';ctx.fillRect(0,0,630,220)
    ctx.fillStyle='white';ctx.font='36px Arial'
    ctx.fillText('Factorial of 6',30,65)
    ctx.fillText('Input: 6',30,145)
    return c.toDataURL().split(',')[1]
  })
  await page.locator('input[capture]').setInputFiles({name:'camera.png',mimeType:'image/png',buffer:Buffer.from(bytes,'base64')})
  await expect(panel).toContainText('720')
  await expect(panel.locator('.answer-example')).toBeHidden()
  await panel.getByText('JavaScript',{exact:true}).click()
  await panel.getByText('Run example').click()
  await expect(panel.getByRole('status')).toHaveText('Passed · 720')
  await page.locator('.importer textarea').first().fill('What is the capital of Brazil?')
  await expect(panel).toContainText('No clear match')
  await expect(panel.getByText('Run example')).toHaveCount(0)
})
test('company plans, sorting, practice and saved filters',async({page})=>{
  await page.goto('./#/practice')
  await expect(page.getByRole('heading',{name:'100 problems'})).toBeVisible()
  await page.getByRole('button',{name:'Google',exact:true}).click()
  await expect(page.locator('.problem-row')).toHaveCount(20)
  await page.getByLabel('Sort problems').selectOption('Easiest first')
  await page.getByLabel('Search problems',{exact:true}).fill('two sum')
  await expect(page.locator('.problem-row')).toHaveCount(1)
  await page.getByText('Two Sum Indices').click()
  await expect(page.locator('main')).toContainText('Two Sum Indices')
  await page.getByText('Practice arena',{exact:true}).click()
  await expect(page.getByLabel('Search problems',{exact:true})).toHaveValue('two sum')
  await page.getByText('Reset filters').click()
  await page.getByRole('button',{name:'Next',exact:true}).click()
  await expect(page.locator('.arena-table')).toContainText('2 / 5')
})

test('the local tutor gives a direct program for a typed coding question',async({page})=>{
  await page.goto('./#/tutor')
  await page.getByLabel('Question',{exact:true}).fill('Write Python code for factorial')
  await page.getByRole('button',{name:'Ask',exact:true}).click()
  const answer=page.locator('.lib-answer').first()
  await expect(answer.locator('pre')).toContainText('print(')
  await expect(answer.locator('p')).toHaveCount(0)
})
