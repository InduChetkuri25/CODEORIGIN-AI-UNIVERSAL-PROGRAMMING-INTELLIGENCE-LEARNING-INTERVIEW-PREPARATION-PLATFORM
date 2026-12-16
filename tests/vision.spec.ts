import {expect,test,type Page} from '@playwright/test'

async function photo(page:Page){
  const content=await page.evaluate(()=>{
    const c=document.createElement('canvas')
    c.width=850;c.height=160
    const ctx=c.getContext('2d')!
    ctx.fillStyle='white';ctx.fillRect(0,0,850,160)
    ctx.fillStyle='black';ctx.font='32px Arial'
    ctx.fillText('Given a stamp number, add 37 to its value.',20,70)
    return c.toDataURL().split(',')[1]
  })
  await page.locator('input[capture]').setInputFiles({name:'question.png',mimeType:'image/png',buffer:Buffer.from(content,'base64')})
}
const answer=['~~~python','stamp = int(input())','print(stamp + 37)','~~~','Add the fixed offset once.','Sample input: 5','Sample output: 42'].join('\n').replaceAll('~',String.fromCharCode(96))

test('device vision auto-answers from the actual image and offers a manual run',async({page})=>{
  await page.addInitScript(reply=>{
    Object.defineProperty(window,'LanguageModel',{value:{
      availability:async()=> 'available',
      create:async()=>({
        async prompt(input:any){
          if(!(input[0].content[1].value instanceof Blob))throw Error('Missing image')
          if(!input[0].content[0].value.includes('Python'))throw Error('Missing language')
          if(!input[0].content[0].value.includes('return only code'))throw Error('Missing code-only instruction')
          return reply
        },destroy(){}
      })
    }})
  },answer)
  await page.goto('./#/import')
  await expect(page.getByText('Browser AI',{exact:true})).toHaveAttribute('aria-pressed','true')
  await photo(page)
  const panel=page.locator('.photo-answer')
  await expect(panel.locator('.vision-code')).toContainText('print(stamp + 37)')
  await expect(panel).not.toContainText('Add the fixed offset once.')
  await expect(panel.locator('.overlap-box')).toBeHidden()
  await expect(page.getByRole('navigation',{name:'Problem solving steps'})).toBeHidden()
  await panel.getByText('Similarity check',{exact:true}).click()
  await expect(panel).toContainText('200 reference programs')
  await panel.getByText('Inspect matches',{exact:false}).click()
  await panel.getByLabel('Compare with another program').fill('n=int(input()) # another name\nprint(n+37)')
  await expect(panel).toContainText('100% token similarity')
  await panel.getByText('Test code',{exact:true}).click()
  await expect(panel.getByLabel('Generated program input')).toHaveValue('5')
  await expect(panel.getByRole('status')).toHaveCount(0)
  await panel.getByText('Run code',{exact:true}).click()
  await expect(panel.getByRole('status')).toHaveText('Matches the proposed sample 42')
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('Puter loads, requires consent, sends a re-encoded picture and caches the reply',async({page})=>{
  await page.route('**/*',route=>/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(route.request().url())?route.continue():route.abort())
  await page.goto('./#/import')
  await page.getByRole('button',{name:'Online AI',exact:true}).click()
  const sign=page.getByText('Sign in with Puter',{exact:true})
  await expect(sign).toBeVisible()
  await page.evaluate(reply=>{
    const sdk=(window as any).puter
    sdk.auth.isSignedIn=()=>true
    ;(window as any).sent=0
    sdk.ai.chat=async (text:string,images:string[],settings:any)=>{
      if(!images[0].startsWith('data:image/jpeg;base64,')||!text.includes('Python')||!settings.model)throw Error('Bad request')
      ;(window as any).sent++
      return {message:{content:[{text:reply}]}}
    }
  },answer)
  await sign.click()
  await photo(page)
  const button=page.getByRole('button',{name:/Generate answer.*1 photo/})
  await expect(button).toBeEnabled()
  const count=()=>page.evaluate(()=>(window as any).sent)
  expect(await count()).toBe(0)
  await button.click()
  await expect(page.locator('.vision-code')).toContainText('stamp + 37')
  await button.click()
  await expect(page.locator('.vision-code')).toContainText('stamp + 37')
  expect(await count()).toBe(1)
  await expect(page.locator('.photo-answer')).not.toContainText('Add the fixed offset once.')
  await page.getByText('Remove photos and use text only').click()
  await expect(page.getByRole('button',{name:/Generate answer.*1 photo/})).toHaveCount(0)
  await page.getByLabel('Automatically send new photos',{exact:false}).check()
  await page.getByText('Practice library',{exact:true}).click()
  await page.getByRole('button',{name:'Online AI',exact:true}).click()
  await expect(page.getByLabel('Automatically send new photos',{exact:false})).not.toBeChecked()
})

test('offline local model selection rejects invalid files on device',async({page,context})=>{
  await page.goto('./#/offline')
  await expect(page.getByText('Offline ready',{exact:true})).toBeVisible()
  await context.setOffline(true)
  await page.goto('./#/import')
  await page.getByRole('button',{name:'Local model',exact:true}).click()
  await page.getByLabel('Local GGUF model').setInputFiles({name:'bad.gguf',mimeType:'application/octet-stream',buffer:Buffer.from('incorrect format')})
  await page.locator('.importer textarea').first().fill('Write a program to count blue tickets.')
  await page.getByRole('button',{name:/Generate answer/}).click()
  await expect(page.locator('.vision-options')).toContainText('Select a valid single GGUF')
})
