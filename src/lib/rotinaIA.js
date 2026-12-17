// Rotina e IA · Editoras Parceiras — cálculos usados pela Rotina e IA e pelo Panorama › IA

// Período do histórico importado do artefato "Tarefas e IA da equipe" (por primeiro nome)
export const HIST = {
  Gabriela: { ini: '2026-11-26', fim: '2026-12-16', fonte: '14 resumos diários (WhatsApp) + e-mails de tokens' },
  Sarah: { ini: '2026-11-30', fim: '2026-12-14', fonte: '6 e-mails de tokens (não envia resumo diário pelo WhatsApp)' },
  Vanessa: { ini: '2026-11-30', fim: '2026-12-14', fonte: '7 relatórios (WhatsApp e e-mail)' },
}
export const COR = { a: '#8A6A1F', i: '#C27C12', n: '#B23B2E' }
export const NOME_NIVEL = { a: 'Automatizada', i: 'Com IA (mão humana)', n: 'Sem IA' }

export const primeiroNome = n => String(n || '').split(' ')[0]
const dm = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : ''
const dias = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5) + 1
export const f1 = x => x == null ? '—' : x.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const pct = (a, b) => (b ? a / b * 100 : 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%'
export const mi = t => (t / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' mi'

// A observação importada vem como "como faz | Quanto a IA faz: … | Tokens: … | No artefato de automação: … | nota"
export function lerObs(obs) {
  const r = { como: '', pc: '', tk: '', auto: '', nota: [] }
  String(obs || '').split(' | ').forEach((p, i) => {
    const t = p.trim(); if (!t) return
    if (/^Quanto a IA faz:/i.test(t)) r.pc = t.replace(/^Quanto a IA faz:\s*/i, '')
    else if (/^Tokens:/i.test(t)) r.tk = t.replace(/^Tokens:\s*/i, '')
    else if (/^No artefato( de automa[cç][aã]o)?:/i.test(t)) r.auto = t.replace(/^No artefato( de automa[cç][aã]o)?:\s*/i, '')
    else if (i === 0) r.como = t
    else r.nota.push(t)
  })
  r.nota = r.nota.join(' ')
  return r
}

// Monta as tarefas de uma pessoa com frequência observada e tokens (histórico + relatos do Órbita)
// itens: [{ tarefa_id, tarefa_texto, tokens, data }] da pessoa
export function montarPessoa(nome, catalogo, itens, hojeISO) {
  const h = HIST[primeiroNome(nome)]
  const depois = itens.filter(x => !h || x.data > h.fim)
  const datas = itens.map(x => x.data).sort()
  const ini = h ? h.ini : datas[0]
  const fimRel = datas.length ? datas[datas.length - 1] : null
  const fim = [h?.fim, fimRel].filter(Boolean).sort().pop()
  const semanas = ini && fim ? dias(ini, fim) / 7 : 0
  const relDias = new Set(depois.map(x => x.data)).size
  const tarefas = catalogo.map(t => {
    const o = lerObs(t.observacao)
    const meus = depois.filter(x => String(x.tarefa_id) === String(t.id))
    const ocorr = (t.ocorrencias_hist || 0) + new Set(meus.map(x => x.data)).size
    const fs = (t.ocorrencias_hist == null && !meus.length) || !semanas ? null : ocorr / semanas
    const novosTk = meus.filter(x => x.tokens).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 3).map(x => `${mi(x.tokens)} (${dm(x.data)})`)
    const tk = [o.tk && o.tk !== '—' ? o.tk : '', ...novosTk].filter(Boolean).join(' · ')
    return { ...t, ...o, tk, fs, n: t.nivel || 'n', pcTxt: o.pc || (t.pc != null ? t.pc + '%' : '—'), ftTxt: t.ferramenta || '—' }
  })
  const fonte = h ? `${dm(h.ini)} a ${dm(h.fim)} · ${h.fonte}` : ''
  const periodo = [fonte, relDias ? `+ ${relDias} relato(s) no Órbita até ${dm(fimRel)}` : ''].filter(Boolean).join(' ') || 'Sem relatos ainda'
  return { tarefas, periodo, hojeISO }
}

export const contar = L => ({ a: L.filter(x => x.n === 'a').length, i: L.filter(x => x.n === 'i').length, n: L.filter(x => x.n === 'n').length, t: L.length })

// Maior número em milhões citado nos tokens (histórico em texto ou relatos)
export function maiorToken(t) {
  let m = 0
  String(t.tk || '').replace(/([\d.,]+)\s*mi\b/g, (_, v) => { const n = parseFloat(v.replace(/\./g, '').replace(',', '.')); if (n > m) m = n; return _ })
  return m
}
