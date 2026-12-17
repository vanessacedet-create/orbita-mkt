import { useEffect, useState, useCallback, useRef } from 'react'
import { supabase, getUsuarios } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { COR, NOME_NIVEL, primeiroNome, f1, pct, montarPessoa, contar } from '../lib/rotinaIA'

// ── Rotina e IA · Editoras Parceiras ─────────────────────────────
// Relato do dia, Minhas tarefas, Inovações e dificuldades, Artefatos e tarefas agendadas.
// Cada pessoa vê só o que é dela; a supervisão vê tudo (garantido no Supabase).

const PERFIS_SUPERVISAO = ['administrador', 'gerente', 'supervisor_parceiras']
const PERFIS_PARCEIRAS = ['supervisor_parceiras', 'analista_parceiras', 'estagiario_parceiras']
const NIVEL = { n: 'Sem IA', i: 'Com IA', a: 'Automatizada' }
const STATUS_INOV = ['Ideia', 'Em desenvolvimento', 'Em teste', 'Em uso']

const CSS = `
.rti{--t:#B23B2E;--o:#C27C12;--g:#8A6A1F;--n:#202938;--bg:#F6F4EF;--hl:#F8F4E9;--ln:#E3DCCD;--mu:#6E6658;--ok:#6F7A4E;background:var(--bg);color:var(--n);min-height:100%;font:15px/1.45 "Segoe UI",system-ui,sans-serif}
.rti header{background:var(--n);color:var(--bg);padding:18px 24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.rti header h1{margin:0;font-size:22px;color:var(--bg);font-family:inherit}.rti header p{margin:2px 0 0;opacity:.8;font-size:13px}
.rti header select{margin-left:auto}
.rti nav{display:flex;gap:4px;padding:8px 24px;background:#2c3646;flex-wrap:wrap}
.rti nav button{color:#F6F4EF;background:transparent;border:0;padding:6px 12px;border-radius:6px;font:inherit;font-size:14px;cursor:pointer}.rti nav button.on{background:var(--t)}
.rti main{max-width:1150px;margin:0 auto;padding:20px}
.rti section{background:#fff;border:1px solid var(--ln);border-radius:8px;padding:16px 18px;margin-bottom:16px}
.rti h2{margin:0 0 10px;font-size:17px;color:var(--n);font-family:inherit}
.rti table{width:100%;border-collapse:collapse;font-size:14px}.rti th{background:var(--n);color:#fff;text-align:left;padding:6px 8px;font-weight:600}.rti td{padding:5px 6px;border-bottom:1px solid var(--ln);color:var(--n);vertical-align:top}
.rti input,.rti select,.rti textarea{font:inherit;border:1px solid var(--ln);border-radius:6px;padding:5px 7px;background:#fff;color:var(--n);box-sizing:border-box}
.rti td input,.rti td select{width:100%}
.rti .row{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:8px}
.rti .btn-n{font:inherit;background:var(--n);color:#fff;border:0;border-radius:6px;padding:7px 14px;cursor:pointer}
.rti .btn-l{background:transparent;color:var(--mu);border:0;padding:2px 6px;cursor:pointer;font:inherit}
.rti .note{background:var(--hl);border-left:4px solid var(--o);padding:8px 12px;border-radius:4px;font-size:13.5px;margin:8px 0}.rti .note.al{border-left-color:var(--t)}.rti .note.bom{border-left-color:var(--ok)}
.rti .mu{color:var(--mu);font-size:13px}
.rti details.guia{background:var(--hl);border:1px solid var(--ln);border-radius:8px;padding:10px 14px;margin-bottom:12px}.rti details.guia summary{cursor:pointer;font-weight:600;color:var(--n)}.rti details.guia ol{margin:8px 0 4px 18px;padding:0}.rti details.guia li{margin:4px 0}
.rti pre.modelo{background:#fff;border:1px solid var(--ln);border-radius:6px;padding:8px 10px;white-space:pre-wrap;font:12.5px/1.45 Consolas,monospace;margin:6px 0}
.rti .tabs{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 16px}.rti .tabs button{background:#fff;border:1px solid var(--ln);color:var(--n);border-radius:999px;padding:7px 16px;font:inherit;cursor:pointer}.rti .tabs button.on{background:var(--t);color:#fff;border-color:var(--t)}
.rti h3{font-size:13px;color:var(--g);text-transform:uppercase;letter-spacing:.05em;margin:18px 0 6px}
.rti .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.rti .k{background:#fff;border:1px solid var(--ln);border-radius:8px;padding:12px}.rti .k b{display:block;font-size:26px}.rti .k span{display:block;font-size:13.5px}.rti .k i{display:block;font-size:12px;color:var(--mu);font-style:normal;margin-top:4px}.rti .k.al{border-left:4px solid var(--t)}.rti .k.ok{border-left:4px solid var(--g)}
.rti .leg{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;margin:8px 0}.rti .leg span:before{content:"";display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:5px;vertical-align:-1px;background:var(--c)}
.rti .bar{display:flex;height:22px;border-radius:5px;overflow:hidden;background:var(--hl);margin:6px 0}.rti .bar div{color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center}
.rti .r{background:#fff;border:1px solid var(--ln);border-radius:8px;padding:10px 12px;margin-bottom:6px;border-left:4px solid var(--c)}
.rti .tt{font-weight:600;display:flex;justify-content:space-between;gap:10px}.rti .tt small{font-weight:400;color:var(--mu);white-space:nowrap}
.rti .st{font-size:13px;color:var(--mu)}.rti .d{font-size:13px;margin-top:4px}.rti .dv{font-size:12.5px;color:var(--t);margin-top:4px}
.rti .fq{display:inline-flex;gap:2px;vertical-align:middle;margin-left:4px}.rti .fq i{width:7px;height:7px;border-radius:50%;background:var(--ln)}.rti .fq i.f{background:var(--n)}
.rti .g2{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:860px){.rti .g2{grid-template-columns:1fr}}
`

const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
const fmt = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''
const nf = n => (n == null || n === '') ? '—' : Number(n).toLocaleString('pt-BR')

export default function RotinaIAParceiras() {
  const { usuario } = useAuth()
  const supervisao = PERFIS_SUPERVISAO.includes(usuario?.perfil)
  const [aba, setAba] = useState('relato')
  const [equipe, setEquipe] = useState([])
  const [pessoa, setPessoa] = useState(null)
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')

  useEffect(() => { setPessoa(usuario?.id || null) }, [usuario])
  useEffect(() => {
    if (!supervisao) return
    getUsuarios().then(us => setEquipe((us || []).filter(u => PERFIS_PARCEIRAS.includes(u.perfil)))).catch(() => {})
  }, [supervisao])

  const aviso = (m, e) => { if (e) { setErro(m); setOk('') } else { setOk(m); setErro(''); setTimeout(() => setOk(''), 3000) } }
  const nomePessoa = equipe.find(u => u.id === pessoa)?.nome || usuario?.nome || ''
  // uma aba por pessoa da equipe (a supervisão vê todas; cada pessoa vê só a dela)
  const pessoasAbas = supervisao
    ? equipe.filter(u => u.perfil !== 'supervisor_parceiras').sort((a, b) => (a.nome || '').localeCompare(b.nome || ''))
    : (usuario ? [usuario] : [])
  const ABAS = [['relato', 'Relato do dia'], ...pessoasAbas.map(u => ['p:' + u.id, supervisao ? primeiroNome(u.nome) : 'Minhas tarefas']), ['inovacoes', 'Inovações e dificuldades'], ['artefatos', 'Artefatos e tarefas agendadas']]
  const abaPessoa = aba.startsWith('p:') ? pessoasAbas.find(u => 'p:' + u.id === aba) : null

  return (
    <div className="rti">
      <style>{CSS}</style>
      <header>
        <div><h1>Rotina e IA · Editoras Parceiras</h1><p>{supervisao ? (aba === 'relato' ? `Relato de: ${nomePessoa}` : 'Supervisão: vê toda a equipe') : 'Seus registros são vistos só por você e pela supervisão'}</p></div>
        {supervisao && aba === 'relato' && <select value={pessoa || ''} onChange={e => setPessoa(e.target.value)}>
          <option value={usuario?.id}>{usuario?.nome} (você)</option>
          {equipe.filter(u => u.id !== usuario?.id).map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </select>}
      </header>
      <main>
        <div className="tabs">{ABAS.map(([k, l]) => <button key={k} className={aba === k ? 'on' : ''} onClick={() => setAba(k)}>{l}</button>)}</div>
        {erro && <div className="note al">{erro}</div>}
        {ok && <div className="note bom">{ok}</div>}
        {pessoa && aba === 'relato' && <Relato pessoa={pessoa} aviso={aviso} />}
        {/* aba "Minhas tarefas" retirada da tela em 17/12/2026: a lista de rotina agora se forma pelos relatos; os dados continuam guardados */}
        {abaPessoa && <Pessoa key={abaPessoa.id} u={abaPessoa} />}
        {pessoa && aba === 'inovacoes' && <Inovacoes pessoa={pessoa} aviso={aviso} supervisao={supervisao} equipe={equipe} />}
        {aba === 'artefatos' && <Artefatos aviso={aviso} />}
      </main>
    </div>
  )
}

// ── Relato do dia ──
const ITEM_VAZIO = { tarefa_id: '', tarefa_texto: '', familia: '', minutos: '', nivel: 'n', pc: '', ferramenta: '', tokens: '', nota: '' }
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const MODELO = `Data: 17/12/2026
Tarefa | Família | Minutos | Uso de IA | % que a IA fez | Ferramenta | Tokens | Nota
Arte de stories da Benedictus | Criativo | 40 | Com IA | 70 | Claude, Canva | 8400000 | refeita uma vez
Responder WhatsApp das editoras | Atendimento | 60 | Sem IA | | | |
Observações: dia com muitas demandas de promoção`
const PROMPT_SKILL = `Ao final do meu dia, monte o meu relato para o Órbita (Rotina e IA) exatamente neste formato, sem nenhum texto antes ou depois:

${MODELO}

Regras:
- Uma linha por tarefa feita no dia, campos separados por " | ", sempre na mesma ordem.
- Uso de IA: escreva só "Sem IA", "Com IA" ou "Automatizada" (roda sozinha, sem mão humana).
- % que a IA fez: só número de 0 a 100; vazio quando for Sem IA.
- Tokens: só números, sem pontos; use o total equivalente; vazio quando não souber (nunca estime).
- Minutos: tempo aproximado gasto por mim na tarefa; vazio quando não souber.
- Família: Criativo, Livrarias, Promoções, Ciclo do livro, Atendimento, Editoras, Canais, Marketing, Dados, Sistema e processos ou Gestão.
- Use sempre o mesmo nome para a mesma tarefa em dias diferentes.
- A linha "Observações:" é opcional.`
function lerResumo(texto) {
  const nivelDe = v => { const n = norm(v); return n.startsWith('auto') ? 'a' : (n.startsWith('com') || n === 'ia' || n.startsWith('parcial')) ? 'i' : 'n' }
  const num = v => String(v || '').replace(/[^\d]/g, '')
  let data = null; const obs = []; const itens = []
  String(texto || '').split(/\r?\n/).forEach(l => {
    const linha = l.replace(/^[\s\-*•]+/, '').trim(); if (!linha) return
    const md = linha.match(/^data\s*:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i)
    if (md) { data = `${md[3]}-${md[2].padStart(2, '0')}-${md[1].padStart(2, '0')}`; return }
    const mo = linha.match(/^observa[cç][oõ]es\s*:\s*(.*)$/i); if (mo) { obs.push(mo[1]); return }
    if (!linha.includes('|')) return
    const c = linha.replace(/^\|/, '').replace(/\|$/, '').split('|').map(x => x.trim())
    if (!c[0] || norm(c[0]) === 'tarefa' || /^[-:\s]+$/.test(c[0])) return
    const nivel = nivelDe(c[3]); const pc = num(c[4])
    itens.push({ ...ITEM_VAZIO, tarefa_texto: c[0], familia: c[1] || '', minutos: num(c[2]), nivel, pc: nivel === 'n' || pc === '' ? '' : String(Math.min(100, +pc)), ferramenta: c[5] || '', tokens: num(c[6]), nota: c.slice(7).filter(Boolean).join(' | ') })
  })
  return { data, obs: obs.join(' '), itens }
}
function Relato({ pessoa, aviso }) {
  const [data, setData] = useState(hoje())
  const [catalogo, setCatalogo] = useState([])
  const [relatoId, setRelatoId] = useState(null)
  const [obs, setObs] = useState('')
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }])
  const [historico, setHistorico] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [colado, setColado] = useState('')
  const [detalhes, setDetalhes] = useState(false)
  const pendente = useRef(null)

  const carregar = useCallback(async () => {
    const { data: cat } = await supabase.from('ep_tarefas_catalogo').select('id,titulo,familia,nivel,pc,ferramenta').eq('usuario_id', pessoa).order('titulo')
    setCatalogo(cat || [])
    const { data: r } = await supabase.from('ep_relatos').select('id,observacoes').eq('usuario_id', pessoa).eq('data', data).maybeSingle()
    setRelatoId(r?.id || null); setObs(r?.observacoes || '')
    if (r) {
      const { data: it } = await supabase.from('ep_relato_itens').select('*').eq('relato_id', r.id).order('id')
      setItens((it && it.length ? it : [ITEM_VAZIO]).map(i => ({ ...ITEM_VAZIO, ...Object.fromEntries(Object.entries(i).map(([k, v]) => [k, v == null ? '' : v])) })))
    } else setItens([{ ...ITEM_VAZIO }])
    const { data: h } = await supabase.from('ep_relatos').select('id,data,observacoes,ep_relato_itens(tarefa_texto,minutos,nivel,tokens)').eq('usuario_id', pessoa).order('data', { ascending: false }).limit(15)
    setHistorico(h || [])
  }, [pessoa, data])
  useEffect(() => { carregar().then(() => { const p = pendente.current; if (p) { pendente.current = null; setItens(p.itens); if (p.obs) setObs(p.obs); setDetalhes(true) } }) }, [carregar])

  const mudar = (i, campo, valor) => setItens(l => l.map((it, j) => {
    if (j !== i) return it
    const novo = { ...it, [campo]: valor }
    if (campo === 'tarefa_texto') {
      const c = catalogo.find(x => norm(x.titulo) === norm(valor))
      novo.tarefa_id = c ? c.id : ''
      if (c && !it.tarefa_id) Object.assign(novo, { familia: it.familia || c.familia || '', nivel: c.nivel || 'n', pc: c.pc ?? '', ferramenta: it.ferramenta || c.ferramenta || '' })
    }
    return novo
  }))

  function aplicarResumo() {
    const r = lerResumo(colado)
    if (!r.itens.length) { aviso('Não encontrei tarefas no texto colado. Confira se cada tarefa está numa linha, com os campos separados por " | ".', true); return }
    const itensLidos = r.itens.map(it => { const c = catalogo.find(x => norm(x.titulo) === norm(it.tarefa_texto)); return c ? { ...it, tarefa_id: c.id, tarefa_texto: c.titulo } : it })
    if (r.data && r.data !== data) { pendente.current = { itens: itensLidos, obs: r.obs }; setData(r.data) }
    else { setItens(itensLidos); if (r.obs) setObs(r.obs); setDetalhes(true) }
    aviso(`Li ${itensLidos.length} tarefa(s)${r.data ? ' do dia ' + fmt(r.data) : ''}. Confira abaixo e clique em "Salvar relato".`)
  }

  async function salvar() {
    const validos = itens.filter(i => (i.tarefa_texto || '').trim())
    if (!validos.length && !obs.trim()) { aviso('Inclua ao menos uma tarefa ou uma observação.', true); return }
    setSalvando(true)
    try {
      // novas tarefas digitadas entram no catálogo da pessoa
      // e a lista de rotina da pessoa passa a refletir o uso de IA mais recente de cada tarefa
      for (const it of validos) {
        const existente = it.tarefa_id ? catalogo.find(x => String(x.id) === String(it.tarefa_id)) : catalogo.find(x => norm(x.titulo) === norm(it.tarefa_texto))
        const dados = { nivel: it.nivel, pc: it.pc === '' ? null : +it.pc, ferramenta: it.ferramenta || null }
        if (it.familia) dados.familia = it.familia
        if (existente) {
          it.tarefa_id = existente.id
          // se a lista de rotina não puder ser atualizada, o relato é salvo do mesmo jeito
          await supabase.from('ep_tarefas_catalogo').update({ ...dados, ativo: true, atualizado_em: new Date().toISOString() }).eq('id', existente.id)
        } else {
          const { data: c } = await supabase.from('ep_tarefas_catalogo').insert([{ usuario_id: pessoa, titulo: it.tarefa_texto.trim(), ...dados }]).select('id').single()
          if (c) it.tarefa_id = c.id
        }
      }
      // grava o relato inteiro numa operação só: ou salva tudo, ou nada muda
      const linhas = validos.map(i => ({ tarefa_id: i.tarefa_id || '', tarefa_texto: i.tarefa_texto.trim(), minutos: i.minutos === '' ? '' : String(+i.minutos), nivel: i.nivel, pc: i.pc === '' ? '' : String(+i.pc), ferramenta: i.ferramenta || '', tokens: i.tokens === '' ? '' : String(i.tokens).replace(/\D/g, ''), nota: i.nota || '' }))
      const { error } = await supabase.rpc('ep_salvar_relato', { p_usuario: pessoa, p_data: data, p_obs: obs || '', p_itens: linhas })
      if (error) throw error
      aviso('Relato salvo.'); carregar()
    } catch (e) { aviso('Não consegui salvar o relato: ' + (e.message || 'erro'), true) }
    setSalvando(false)
  }

  return <>
    <section><h2>Relato do dia</h2>
      <details className="guia"><summary>Como preencher (passo a passo)</summary>
        <p style={{ margin: '8px 0 4px' }}><b>Jeito rápido, com a skill de IA:</b></p>
        <ol>
          <li>Na primeira vez, clique em <b>"Copiar instrução para a skill"</b> (no fim deste quadro) e cole no Claude ou na sua skill. A partir daí ela entrega o relato no formato que o Órbita lê.</li>
          <li>Ao final do dia, peça à skill o seu relato para o Órbita.</li>
          <li>Copie o texto que ela entregar, todas as linhas, da "Data:" até "Observações:".</li>
          <li>Cole na caixa <b>"Colar resumo da IA"</b> e clique em <b>"Ler resumo"</b>. O dia e as tarefas aparecem sozinhos na tabela.</li>
          <li>Confira as linhas: corrija o que estiver errado, apague o que não for do dia (✕) e acrescente o que faltou.</li>
          <li>Clique em <b>"Salvar relato"</b>. Pronto.</li>
        </ol>
        <p style={{ margin: '8px 0 4px' }}><b>Jeito manual:</b> clique em "+ adicionar tarefa", escreva o nome da tarefa (o Órbita sugere as que você já relatou antes) e escolha o uso de IA. Família, minutos, % da IA, ferramenta, tokens e nota são opcionais e aparecem ao marcar "Mostrar detalhes".</p>
        <p style={{ margin: '8px 0 4px' }}><b>Bom saber:</b></p>
        <ul style={{ margin: '0 0 4px 18px', padding: 0 }}>
          <li>Use sempre o mesmo nome para a mesma tarefa: é assim que o Órbita conta quantas vezes ela aparece.</li>
          <li>Salvar de novo no mesmo dia substitui o relato daquele dia; o anterior fica guardado no histórico.</li>
          <li>Para ver ou corrigir um dia passado, clique nele em "Últimos relatos" ou troque a data.</li>
          <li>Tokens: só o número, sem pontos. Não sabe? Deixe vazio, nunca estime.</li>
        </ul>
        <p className="mu" style={{ marginTop: 8 }}>Formato que o Órbita lê:</p>
        <pre className="modelo">{MODELO}</pre>
        <button className="btn-n" onClick={() => { navigator.clipboard.writeText(PROMPT_SKILL).then(() => aviso('Instrução copiada. Cole no Claude ou na sua skill.')).catch(() => aviso('Não consegui copiar. Selecione o formato acima e copie com Ctrl+C.', true)) }}>Copiar instrução para a skill</button>
      </details>
      <textarea rows={4} style={{ width: '100%' }} placeholder="Colar resumo da IA: cole aqui o texto que a skill entregou" value={colado} onChange={e => setColado(e.target.value)} />
      <div className="row" style={{ marginTop: 6 }}><button className="btn-n" disabled={!colado.trim()} onClick={aplicarResumo}>Ler resumo</button>{colado && <button className="btn-l" onClick={() => setColado('')}>limpar</button>}</div>
      <div className="row"><label>Dia<br /><input type="date" value={data} onChange={e => setData(e.target.value)} /></label>
        <span className="mu">{relatoId ? 'Relato já registrado neste dia: as mudanças substituem o anterior.' : 'Novo relato.'}</span>
        <label className="mu" style={{ marginLeft: 'auto' }}><input type="checkbox" checked={detalhes} onChange={e => setDetalhes(e.target.checked)} /> Mostrar detalhes</label></div>
      <datalist id="rti-tarefas">{catalogo.map(c => <option key={c.id} value={c.titulo} />)}</datalist>
      <table><tbody>
        <tr><th>Tarefa</th><th>Uso de IA</th>{detalhes && <><th>Família</th><th>Minutos</th><th>% que a IA fez</th><th>Ferramenta</th><th>Tokens</th><th>Nota</th></>}<th></th></tr>
        {itens.map((it, i) => <tr key={i}>
          <td style={{ minWidth: 240 }}><input list="rti-tarefas" placeholder="Nome da tarefa" value={it.tarefa_texto} onChange={e => mudar(i, 'tarefa_texto', e.target.value)} /></td>
          <td style={{ width: 130 }}><select value={it.nivel} onChange={e => mudar(i, 'nivel', e.target.value)}>{Object.entries(NIVEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
          {detalhes && <>
            <td style={{ width: 120 }}><input value={it.familia} onChange={e => mudar(i, 'familia', e.target.value)} placeholder="Criativo…" /></td>
            <td style={{ width: 75 }}><input type="number" min="0" value={it.minutos} onChange={e => mudar(i, 'minutos', e.target.value)} /></td>
            <td style={{ width: 75 }}><input type="number" min="0" max="100" value={it.pc} disabled={it.nivel === 'n'} onChange={e => mudar(i, 'pc', e.target.value)} /></td>
            <td style={{ width: 120 }}><input value={it.ferramenta} onChange={e => mudar(i, 'ferramenta', e.target.value)} placeholder="Claude, Canva…" /></td>
            <td style={{ width: 105 }}><input value={it.tokens} onChange={e => mudar(i, 'tokens', e.target.value)} placeholder="—" /></td>
            <td><input value={it.nota} onChange={e => mudar(i, 'nota', e.target.value)} /></td>
          </>}
          <td><button className="btn-l" title="Remover" onClick={() => setItens(l => l.length > 1 ? l.filter((_, j) => j !== i) : [{ ...ITEM_VAZIO }])}>✕</button></td>
        </tr>)}
      </tbody></table>
      <div className="row" style={{ marginTop: 8 }}><button className="btn-l" onClick={() => setItens(l => [...l, { ...ITEM_VAZIO }])}>+ adicionar tarefa</button></div>
      <textarea rows={2} style={{ width: '100%' }} placeholder="Observações do dia (opcional)" value={obs} onChange={e => setObs(e.target.value)} />
      <div style={{ marginTop: 8 }}><button className="btn-n" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar relato'}</button></div>
    </section>
    <section><h2>Últimos relatos</h2>
      {historico.length ? <table><tbody><tr><th>Dia</th><th>Tarefas</th><th>Minutos</th><th>Com IA</th><th>Tokens</th></tr>
        {historico.map(h => { const it = h.ep_relato_itens || []; return <tr key={h.id} style={{ cursor: 'pointer' }} onClick={() => setData(h.data)}>
          <td>{fmt(h.data)}</td><td>{it.length}</td><td>{nf(it.reduce((s, x) => s + (x.minutos || 0), 0))}</td><td>{it.filter(x => x.nivel !== 'n').length}</td><td>{nf(it.reduce((s, x) => s + (x.tokens || 0), 0) || null)}</td></tr> })}
      </tbody></table> : <p className="mu">Nenhum relato ainda.</p>}
    </section>
  </>
}

// ── Aba de cada pessoa (igual ao artefato "Tarefas e IA da equipe") ──
function Pessoa({ u }) {
  const [dados, setDados] = useState(null)
  useEffect(() => {
    let vivo = true
    ;(async () => {
      const [{ data: cat }, { data: rel }] = await Promise.all([
        supabase.from('ep_tarefas_catalogo').select('*').eq('usuario_id', u.id).eq('ativo', true),
        supabase.from('ep_relatos').select('data,ep_relato_itens(tarefa_id,tarefa_texto,tokens)').eq('usuario_id', u.id),
      ])
      const itens = (rel || []).flatMap(r => (r.ep_relato_itens || []).map(i => ({ ...i, data: r.data })))
      if (vivo) setDados(montarPessoa(u.nome, cat || [], itens, hoje()))
    })()
    return () => { vivo = false }
  }, [u])
  if (!dados) return <p className="mu">Carregando…</p>
  const L = dados.tarefas, c = contar(L)
  const dots = x => { if (x == null) return null; const n = Math.min(5, Math.round(x)); return <span className="fq" title={f1(x) + ' por semana'}>{[0, 1, 2, 3, 4].map(i => <i key={i} className={i < n ? 'f' : ''} />)}</span> }
  const card = x => <div key={x.id} className="r" style={{ '--c': COR[x.n] }}>
    <div className="tt">{x.titulo} <small>{x.fs != null ? <>{f1(x.fs)}×/sem observada{dots(x.fs)}</> : 'sem registro'} · declarada: {x.frequencia || '—'}</small></div>
    {x.como && <div className="d">{x.como}</div>}
    <div className="st">{x.n !== 'n' && <><b>Quanto a IA faz:</b> {x.pcTxt} · <b>Ferramenta:</b> {x.ftTxt}</>}{x.tk && <> · <b>Tokens:</b> {x.tk}</>}{x.auto && <> · <b>No artefato:</b> {x.auto}</>}</div>
    {x.potencial && <div className="d" style={{ color: 'var(--g)' }}><b>Potencial de automação:</b> {x.potencial}</div>}
    {x.nota && <div className="dv">{x.nota}</div>}
  </div>
  return <>
    <p className="st">{dados.periodo}</p>
    <div className="kp">
      <div className="k ok"><b>{c.i + c.a}</b><span>de {c.t} tarefas com IA</span><i>{pct(c.i + c.a, c.t)}</i></div>
      <div className={'k ' + (c.a ? 'ok' : 'al')}><b>{c.a}</b><span>automatizada sem mão humana</span><i>{c.a ? '' : 'nenhuma ainda'}</i></div>
      <div className="k al"><b>{c.n}</b><span>sem IA</span><i>{pct(c.n, c.t)}</i></div>
    </div>
    <div className="leg">{Object.keys(NOME_NIVEL).map(k => <span key={k} style={{ '--c': COR[k] }}>{NOME_NIVEL[k]}</span>)}</div>
    {c.t > 0 && <div className="bar">{['a', 'i', 'n'].map(k => c[k] ? <div key={k} style={{ width: c[k] / c.t * 100 + '%', background: COR[k] }}>{c[k]}</div> : null)}</div>}
    {['a', 'i', 'n'].map(k => { const S = L.filter(x => x.n === k).sort((a, b) => (b.fs ?? -1) - (a.fs ?? -1)); return S.length ? <div key={k}><h3>{NOME_NIVEL[k]} ({S.length})</h3>{S.map(card)}</div> : null })}
    {!c.t && <p className="mu">Nenhuma tarefa ainda. Elas aparecem aqui conforme os relatos do dia são salvos.</p>}
  </>
}

// ── Minhas tarefas (fora da tela desde 17/12/2026; mantido para consulta futura) ──
// eslint-disable-next-line no-unused-vars
function Tarefas({ pessoa, aviso }) {
  const [lista, setLista] = useState([])
  const [nova, setNova] = useState('')
  const carregar = useCallback(async () => {
    const { data } = await supabase.from('ep_tarefas_catalogo').select('*').eq('usuario_id', pessoa).order('ativo', { ascending: false }).order('familia').order('titulo')
    setLista(data || [])
  }, [pessoa])
  useEffect(() => { carregar() }, [carregar])
  async function salvarCampo(id, campo, valor) {
    const v = valor === '' ? null : (campo === 'pc' ? +valor : valor)
    const { error } = await supabase.from('ep_tarefas_catalogo').update({ [campo]: v, atualizado_em: new Date().toISOString() }).eq('id', id)
    if (error) aviso('Não consegui salvar: ' + error.message, true); else setLista(l => l.map(t => t.id === id ? { ...t, [campo]: v } : t))
  }
  async function adicionar() {
    if (!nova.trim()) return
    const { error } = await supabase.from('ep_tarefas_catalogo').insert([{ usuario_id: pessoa, titulo: nova.trim() }])
    if (error) aviso('Não consegui incluir: ' + error.message, true); else { setNova(''); carregar() }
  }
  const campo = (t, k, props = {}) => <input defaultValue={t[k] ?? ''} onBlur={e => { if ((e.target.value || '') !== String(t[k] ?? '')) salvarCampo(t.id, k, e.target.value) }} {...props} />
  return <section><h2>Minhas tarefas · {lista.filter(t => t.ativo).length}</h2>
    <p className="mu">As alterações são salvas ao sair de cada campo. Tarefa que você não faz mais: desmarque "Ativa" (ela não é apagada).</p>
    <div className="row"><input style={{ flex: 1, minWidth: 220 }} placeholder="Nova tarefa" value={nova} onChange={e => setNova(e.target.value)} /><button className="btn-n" onClick={adicionar}>Incluir</button></div>
    <div style={{ overflowX: 'auto' }}><table><tbody>
      <tr><th>Tarefa</th><th>Família</th><th>Frequência</th><th>Uso de IA</th><th>% IA</th><th>Ferramenta</th><th>O que falta para automatizar</th><th>Ideia</th><th>Ativa</th></tr>
      {lista.map(t => <tr key={t.id} style={{ opacity: t.ativo ? 1 : .55 }}>
        <td style={{ minWidth: 200 }}>{campo(t, 'titulo')}{t.observacao && <div className="mu" style={{ marginTop: 4 }}>{t.observacao}</div>}</td>
        <td style={{ width: 120 }}>{campo(t, 'familia')}</td>
        <td style={{ width: 110 }}>{campo(t, 'frequencia', { placeholder: 'Diária, Semanal…' })}</td>
        <td style={{ width: 125 }}><select value={t.nivel} onChange={e => salvarCampo(t.id, 'nivel', e.target.value)}>{Object.entries(NIVEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
        <td style={{ width: 70 }}>{campo(t, 'pc', { type: 'number', min: 0, max: 100 })}</td>
        <td style={{ width: 120 }}>{campo(t, 'ferramenta')}</td>
        <td style={{ minWidth: 160 }}>{campo(t, 'falta')}</td>
        <td style={{ minWidth: 140 }}>{campo(t, 'ideia')}</td>
        <td style={{ width: 50, textAlign: 'center' }}><input type="checkbox" checked={t.ativo} onChange={e => salvarCampo(t.id, 'ativo', e.target.checked)} /></td>
      </tr>)}
    </tbody></table></div>
    {!lista.length && <p className="mu">Nenhuma tarefa cadastrada ainda.</p>}
  </section>
}

// ── Inovações e dificuldades ──
function Inovacoes({ pessoa, aviso, supervisao, equipe }) {
  const [inov, setInov] = useState([]), [dif, setDif] = useState([])
  const [fi, setFi] = useState({ titulo: '', descricao: '', beneficio: '', status: 'Ideia', precisa: '' })
  const [fd, setFd] = useState({ titulo: '', tarefa: '', descricao: '' })
  const carregar = useCallback(async () => {
    const [{ data: a }, { data: b }] = await Promise.all([
      supabase.from('ep_inovacoes').select('*').order('criado_em', { ascending: false }),
      supabase.from('ep_dificuldades').select('*').order('criado_em', { ascending: false }),
    ])
    setInov(a || []); setDif(b || [])
  }, [])
  useEffect(() => { carregar() }, [carregar])
  async function addInov() {
    if (!fi.titulo.trim()) return
    const { error } = await supabase.from('ep_inovacoes').insert([{ ...fi, usuario_id: pessoa }])
    if (error) aviso('Não consegui registrar: ' + error.message, true); else { setFi({ titulo: '', descricao: '', beneficio: '', status: 'Ideia', precisa: '' }); carregar() }
  }
  async function addDif() {
    if (!fd.titulo.trim()) return
    const { error } = await supabase.from('ep_dificuldades').insert([{ ...fd, usuario_id: pessoa }])
    if (error) aviso('Não consegui registrar: ' + error.message, true); else { setFd({ titulo: '', tarefa: '', descricao: '' }); carregar() }
  }
  async function statusInov(id, status) { await supabase.from('ep_inovacoes').update({ status, atualizado_em: new Date().toISOString() }).eq('id', id); carregar() }
  async function resolver(id, resolvida) { await supabase.from('ep_dificuldades').update({ status: resolvida ? 'resolvida' : 'aberta', resolvida_em: resolvida ? new Date().toISOString() : null }).eq('id', id); carregar() }
  const quem = id => primeiroNome(equipe.find(u => u.id === id)?.nome) || (supervisao ? '—' : 'Você')
  const abertas = dif.filter(d => d.status === 'aberta')
  return <>
    <section><h2>Inovações e aperfeiçoamentos</h2>
      {inov.length ? <table><tbody><tr><th>Quem</th><th>O quê</th><th>Quando</th><th>Situação</th></tr>
        {inov.map(x => <tr key={x.id}><td>{quem(x.usuario_id)}</td><td>{x.titulo}{x.descricao && !/^Situa[cç][aã]o registrada:/i.test(x.descricao) && <div className="mu">{x.descricao}</div>}</td><td>{fmt(x.criado_em).slice(0, 5)}</td>
          <td>{/^Situa[cç][aã]o registrada:/i.test(x.descricao || '') && <div>{x.descricao.replace(/^Situa[cç][aã]o registrada:\s*/i, '')}</div>}<select value={x.status} onChange={e => statusInov(x.id, e.target.value)} style={{ fontSize: 12, padding: '1px 4px' }}>{STATUS_INOV.map(s => <option key={s}>{s}</option>)}</select></td></tr>)}
      </tbody></table> : <p className="mu">Nenhuma registrada.</p>}
    </section>
    <section><h2>Pontos de dificuldade em aberto · {abertas.length}</h2>
      {abertas.map(d => <div key={d.id} className="r" style={{ '--c': '#B23B2E' }}><div className="tt"><label style={{ fontWeight: 600 }}><input type="checkbox" title="Marcar como resolvida" onChange={() => resolver(d.id, true)} /> {d.titulo}</label><small>{/^Registrado para:/i.test(d.descricao || '') ? d.descricao.replace(/^Registrado para:\s*/i, '') : quem(d.usuario_id)}</small></div>{(d.tarefa || (d.descricao && !/^Registrado para:/i.test(d.descricao))) && <div className="st">{[d.tarefa, /^Registrado para:/i.test(d.descricao || '') ? '' : d.descricao].filter(Boolean).join(' · ')}</div>}</div>)}
      {!abertas.length && <p className="mu">Nenhuma em aberto.</p>}
      {dif.some(d => d.status === 'resolvida') && <details><summary className="mu">Resolvidas ({dif.filter(d => d.status === 'resolvida').length})</summary>
        {dif.filter(d => d.status === 'resolvida').map(d => <div key={d.id} className="note bom"><label><input type="checkbox" checked onChange={() => resolver(d.id, false)} /> {d.titulo}</label> <small className="mu">resolvida em {fmt(d.resolvida_em)}</small></div>)}</details>}
    </section>
  <div className="g2">
    <section><h2>Registrar inovação</h2>
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="O que você criou ou está criando" value={fi.titulo} onChange={e => setFi({ ...fi, titulo: e.target.value })} />
      <textarea rows={2} style={{ width: '100%', marginBottom: 6 }} placeholder="Como funciona (opcional)" value={fi.descricao} onChange={e => setFi({ ...fi, descricao: e.target.value })} />
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="Benefício (opcional)" value={fi.beneficio} onChange={e => setFi({ ...fi, beneficio: e.target.value })} />
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="O que precisa para avançar (opcional)" value={fi.precisa} onChange={e => setFi({ ...fi, precisa: e.target.value })} />
      <div className="row"><select value={fi.status} onChange={e => setFi({ ...fi, status: e.target.value })}>{STATUS_INOV.map(s => <option key={s}>{s}</option>)}</select><button className="btn-n" onClick={addInov}>Registrar</button></div>
    </section>
    <section><h2>Registrar dificuldade</h2>
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="O que está travando" value={fd.titulo} onChange={e => setFd({ ...fd, titulo: e.target.value })} />
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="Em qual tarefa (opcional)" value={fd.tarefa} onChange={e => setFd({ ...fd, tarefa: e.target.value })} />
      <textarea rows={2} style={{ width: '100%', marginBottom: 6 }} placeholder="Detalhes (opcional)" value={fd.descricao} onChange={e => setFd({ ...fd, descricao: e.target.value })} />
      <div className="row"><button className="btn-n" onClick={addDif}>Registrar</button></div>
    </section>
  </div>
  </>
}

// ── Artefatos e tarefas agendadas (todos podem incluir) ──
function Artefatos({ aviso }) {
  const [lista, setLista] = useState([])
  const [f, setF] = useState({ tipo: 'artefato', nome: '', objetivo: '', link: '', frequencia: '', status: '' })
  const carregar = useCallback(async () => { const { data } = await supabase.from('ep_artefatos').select('*').order('tipo').order('nome'); setLista(data || []) }, [])
  useEffect(() => { carregar() }, [carregar])
  async function add() {
    if (!f.nome.trim()) return
    const { error } = await supabase.from('ep_artefatos').insert([f])
    if (error) aviso('Não consegui incluir: ' + error.message, true); else { setF({ tipo: 'artefato', nome: '', objetivo: '', link: '', frequencia: '', status: '' }); carregar() }
  }
  const tabela = tipo => { const l = lista.filter(x => x.tipo === tipo); return l.length ? <table><tbody>
    <tr><th>Nome</th><th>Para que serve</th>{tipo === 'tarefa agendada' && <th>Quando roda</th>}<th>Situação</th></tr>
    {l.map(x => <tr key={x.id}><td>{x.link ? <a href={x.link} target="_blank" rel="noreferrer">{x.nome}</a> : x.nome}</td><td>{x.objetivo}</td>{tipo === 'tarefa agendada' && <td>{x.frequencia}</td>}<td>{x.status}</td></tr>)}
  </tbody></table> : <p className="mu">Nenhum cadastrado.</p> }
  const ag = lista.filter(x => x.tipo === 'tarefa agendada'), ativa = x => /ativ/i.test(x.status || '')
  const pausadas = ag.filter(x => /pausad/i.test(x.status || ''))
  return <>
    <div className="kp" style={{ marginBottom: 16 }}>
      <div className="k ok"><b>{ag.filter(ativa).length}</b><span>tarefas agendadas ativas</span><i>{ag.filter(ativa).map(x => x.nome).join(' · ')}</i></div>
      <div className="k"><b>{lista.filter(x => x.tipo === 'artefato').length}</b><span>artefatos</span></div>
      <div className={'k ' + (pausadas.length ? 'al' : 'ok')}><b>{pausadas.length}</b><span>tarefas agendadas pausadas</span><i>{pausadas.map(x => x.nome).join(' · ') || 'nenhuma'}</i></div>
    </div>
    <section><h2>Tarefas agendadas</h2>{tabela('tarefa agendada')}</section>
    <section><h2>Artefatos</h2>{tabela('artefato')}</section>
    {<section><h2>Incluir</h2>
      <div className="row">
        <select value={f.tipo} onChange={e => setF({ ...f, tipo: e.target.value })}><option value="artefato">Artefato</option><option value="tarefa agendada">Tarefa agendada</option></select>
        <input placeholder="Nome" value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} />
        <input placeholder="Para que serve" style={{ flex: 1, minWidth: 200 }} value={f.objetivo} onChange={e => setF({ ...f, objetivo: e.target.value })} />
        <input placeholder="Link" value={f.link} onChange={e => setF({ ...f, link: e.target.value })} />
        <input placeholder="Quando roda" value={f.frequencia} onChange={e => setF({ ...f, frequencia: e.target.value })} />
        <input placeholder="Situação" value={f.status} onChange={e => setF({ ...f, status: e.target.value })} />
        <button className="btn-n" onClick={add}>Incluir</button>
      </div>
    </section>}
  </>
}
