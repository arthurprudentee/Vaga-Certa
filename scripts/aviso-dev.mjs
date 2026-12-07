// Usado por `npm run dev` (raiz): espera a API e as telas responderem e mostra o endereço
// no fim da saída, depois dos logs da API (que empurram o link do Vite para cima).

const TELAS = 'http://localhost:5173'
const API = 'http://localhost:3000/api/health'
const LIMITE_MS = 120_000

async function responde(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

const inicio = Date.now()
while (Date.now() - inicio < LIMITE_MS) {
  const [telas, api] = await Promise.all([responde(TELAS), responde(API)])
  if (telas && api) {
    console.log('')
    console.log('========================================================')
    console.log('  Vaga Certa pronto! Abra no navegador:')
    console.log(`  ${TELAS}`)
    console.log('  (Ctrl + C para parar)')
    console.log('========================================================')
    console.log('')
    process.exit(0)
  }
  await new Promise((r) => setTimeout(r, 1000))
}
console.log('A API ou as telas não responderam em 2 minutos. Veja os erros acima')
console.log('(banco do Docker ligado? backend/.env preenchido?).')
