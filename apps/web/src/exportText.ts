// Android hands the text to a system document picker. The web app uses a download.
export function exportText(name:string, text:string, mime:string) {
  if(import.meta.env.VITE_EDITION==='android'){
    window.prompt('CodeOrigin:save:'+name,text)
    return
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text],{type:mime}))
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
