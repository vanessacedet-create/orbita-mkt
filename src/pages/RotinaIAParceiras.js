import { useEffect, useState, useCallback } from 'react'
import { supabase, getUsuarios } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

// ── Rotina e IA · Editoras Parceiras ─────────────────────────────
// Relato do dia, Minhas tarefas, Inovações e dificuldades, Artefatos e tarefas agendadas.
// Cada pessoa vê só o que é dela; a supervisão vê tudo (garantido no Supabase).

const PERFIS_SUPERVISAO = ['administrador', 'gerente', 'supervisor_parceiras']
const PERFIS_PARCEIRAS = ['supervisor_parceiras', 'analista_parceiras', 'estagiario_parceiras']
const NIVEL = { n: 'Sem IA', i: 'Com IA', a: 'Automatizada' }
const STATUS_INOV = ['Ideia', 'Em desenvolvimento', 'Em teste', 'Em uso']
const ABAS = [['relato', 'Relato do dia'], ['tarefas', 'Minhas tarefas'], ['inovacoes', 'Inovações e dificuldades'], ['artefatos', 'Artefatos e tarefas agendadas']]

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

  return (
    <div className="rti">
      <style>{CSS}</style>
      <header>
        <div><h1>Rotina e IA · Editoras Parceiras</h1><p>{supervisao ? `Vendo: ${nomePessoa}` : 'Seus registros são vistos só por você e pela supervisão'}</p></div>
        {supervisao && <select value={pessoa || ''} onChange={e => setPessoa(e.target.value)}>
          <option value={usuario?.id}>{usuario?.nome} (você)</option>
          {equipe.filter(u => u.id !== usuario?.id).map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </select>}
      </header>
      <nav>{ABAS.map(([k, l]) => <button key={k} className={aba === k ? 'on' : ''} onClick={() => setAba(k)}>{l}</button>)}</nav>
      <main>
        {erro && <div className="note al">{erro}</div>}
        {ok && <div className="note bom">{ok}</div>}
        {pessoa && aba === 'relato' && <Relato pessoa={pessoa} aviso={aviso} />}
        {pessoa && aba === 'tarefas' && <Tarefas pessoa={pessoa} aviso={aviso} />}
        {pessoa && aba === 'inovacoes' && <Inovacoes pessoa={pessoa} aviso={aviso} />}
        {aba === 'artefatos' && <Artefatos aviso={aviso} />}
      </main>
    </div>
  )
}

// ── Relato do dia ──
const ITEM_VAZIO = { tarefa_id: '', tarefa_texto: '', minutos: '', nivel: 'n', pc: '', ferramenta: '', tokens: '', nota: '' }
function Relato({ pessoa, aviso }) {
  const [data, setData] = useState(hoje())
  const [catalogo, setCatalogo] = useState([])
  const [relatoId, setRelatoId] = useState(null)
  const [obs, setObs] = useState('')
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }])
  const [historico, setHistorico] = useState([])
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    const { data: cat } = await supabase.from('ep_tarefas_catalogo').select('id,titulo,nivel,pc,ferramenta').eq('usuario_id', pessoa).eq('ativo', true).order('titulo')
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
  useEffect(() => { carregar() }, [carregar])

  const mudar = (i, campo, valor) => setItens(l => l.map((it, j) => {
    if (j !== i) return it
    const novo = { ...it, [campo]: valor }
    if (campo === 'tarefa_id' && valor) {
      const c = catalogo.find(x => String(x.id) === String(valor))
      if (c) Object.assign(novo, { tarefa_texto: c.titulo, nivel: c.nivel || 'n', pc: c.pc ?? '', ferramenta: c.ferramenta || '' })
    }
    return novo
  }))

  async function salvar() {
    const validos = itens.filter(i => (i.tarefa_texto || '').trim())
    if (!validos.length && !obs.trim()) { aviso('Inclua ao menos uma tarefa ou uma observação.', true); return }
    setSalvando(true)
    try {
      let id = relatoId
      if (id) {
        const { error } = await supabase.from('ep_relatos').update({ observacoes: obs || null }).eq('id', id); if (error) throw error
      } else {
        const { data: novo, error } = await supabase.from('ep_relatos').insert([{ usuario_id: pessoa, data, observacoes: obs || null }]).select('id').single(); if (error) throw error
        id = novo.id
      }
      // novas tarefas digitadas entram no catálogo da pessoa
      for (const it of validos) {
        if (!it.tarefa_id) {
          const { data: c, error } = await supabase.from('ep_tarefas_catalogo').insert([{ usuario_id: pessoa, titulo: it.tarefa_texto.trim(), nivel: it.nivel, pc: it.pc === '' ? null : +it.pc, ferramenta: it.ferramenta || null }]).select('id').single()
          if (error) throw error
          it.tarefa_id = c.id
        }
      }
      const { error: eDel } = await supabase.from('ep_relato_itens').delete().eq('relato_id', id); if (eDel) throw eDel
      if (validos.length) {
        const linhas = validos.map(i => ({ relato_id: id, tarefa_id: i.tarefa_id || null, tarefa_texto: i.tarefa_texto.trim(), minutos: i.minutos === '' ? null : +i.minutos, nivel: i.nivel, pc: i.pc === '' ? null : +i.pc, ferramenta: i.ferramenta || null, tokens: i.tokens === '' ? null : +String(i.tokens).replace(/\D/g, ''), nota: i.nota || null }))
        const { error } = await supabase.from('ep_relato_itens').insert(linhas); if (error) throw error
      }
      aviso('Relato salvo.'); carregar()
    } catch (e) { aviso('Não consegui salvar o relato: ' + (e.message || 'erro'), true) }
    setSalvando(false)
  }

  return <>
    <section><h2>Relato do dia</h2>
      <div className="row"><label>Dia<br /><input type="date" value={data} onChange={e => setData(e.target.value)} /></label>
        <span className="mu">{relatoId ? 'Relato já registrado neste dia: as mudanças substituem o anterior.' : 'Novo relato.'}</span></div>
      <table><tbody>
        <tr><th>Tarefa</th><th>Minutos</th><th>Uso de IA</th><th>% que a IA fez</th><th>Ferramenta</th><th>Tokens</th><th>Nota</th><th></th></tr>
        {itens.map((it, i) => <tr key={i}>
          <td style={{ minWidth: 220 }}>
            <select value={it.tarefa_id || ''} onChange={e => mudar(i, 'tarefa_id', e.target.value)}>
              <option value="">Tarefa nova (digite abaixo)</option>
              {catalogo.map(c => <option key={c.id} value={c.id}>{c.titulo}</option>)}
            </select>
            {!it.tarefa_id && <input style={{ marginTop: 4 }} placeholder="Nome da tarefa" value={it.tarefa_texto} onChange={e => mudar(i, 'tarefa_texto', e.target.value)} />}
          </td>
          <td style={{ width: 80 }}><input type="number" min="0" value={it.minutos} onChange={e => mudar(i, 'minutos', e.target.value)} /></td>
          <td style={{ width: 130 }}><select value={it.nivel} onChange={e => mudar(i, 'nivel', e.target.value)}>{Object.entries(NIVEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
          <td style={{ width: 80 }}><input type="number" min="0" max="100" value={it.pc} disabled={it.nivel === 'n'} onChange={e => mudar(i, 'pc', e.target.value)} /></td>
          <td style={{ width: 130 }}><input value={it.ferramenta} onChange={e => mudar(i, 'ferramenta', e.target.value)} placeholder="Claude, Canva…" /></td>
          <td style={{ width: 110 }}><input value={it.tokens} onChange={e => mudar(i, 'tokens', e.target.value)} placeholder="—" /></td>
          <td><input value={it.nota} onChange={e => mudar(i, 'nota', e.target.value)} /></td>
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

// ── Minhas tarefas ──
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
function Inovacoes({ pessoa, aviso }) {
  const [inov, setInov] = useState([]), [dif, setDif] = useState([])
  const [fi, setFi] = useState({ titulo: '', descricao: '', beneficio: '', status: 'Ideia', precisa: '' })
  const [fd, setFd] = useState({ titulo: '', tarefa: '', descricao: '' })
  const carregar = useCallback(async () => {
    const [{ data: a }, { data: b }] = await Promise.all([
      supabase.from('ep_inovacoes').select('*').eq('usuario_id', pessoa).order('criado_em', { ascending: false }),
      supabase.from('ep_dificuldades').select('*').eq('usuario_id', pessoa).order('criado_em', { ascending: false }),
    ])
    setInov(a || []); setDif(b || [])
  }, [pessoa])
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
  return <div className="g2">
    <section><h2>Inovações · {inov.length}</h2>
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="O que você criou ou está criando" value={fi.titulo} onChange={e => setFi({ ...fi, titulo: e.target.value })} />
      <textarea rows={2} style={{ width: '100%', marginBottom: 6 }} placeholder="Como funciona (opcional)" value={fi.descricao} onChange={e => setFi({ ...fi, descricao: e.target.value })} />
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="Benefício (opcional)" value={fi.beneficio} onChange={e => setFi({ ...fi, beneficio: e.target.value })} />
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="O que precisa para avançar (opcional)" value={fi.precisa} onChange={e => setFi({ ...fi, precisa: e.target.value })} />
      <div className="row"><select value={fi.status} onChange={e => setFi({ ...fi, status: e.target.value })}>{STATUS_INOV.map(s => <option key={s}>{s}</option>)}</select><button className="btn-n" onClick={addInov}>Registrar</button></div>
      {inov.map(x => <div key={x.id} className={'note' + (x.status === 'Em uso' ? ' bom' : '')}>
        <b>{x.titulo}</b> <select value={x.status} onChange={e => statusInov(x.id, e.target.value)} style={{ fontSize: 12, padding: '1px 4px' }}>{STATUS_INOV.map(s => <option key={s}>{s}</option>)}</select>
        {x.descricao && <><br />{x.descricao}</>}{x.beneficio && <><br /><i>Benefício:</i> {x.beneficio}</>}{x.precisa && <><br /><i>Precisa para avançar:</i> {x.precisa}</>}
        <br /><small className="mu">{fmt(x.criado_em)}</small></div>)}
    </section>
    <section><h2>Dificuldades · {dif.filter(d => d.status === 'aberta').length} em aberto</h2>
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="O que está travando" value={fd.titulo} onChange={e => setFd({ ...fd, titulo: e.target.value })} />
      <input style={{ width: '100%', marginBottom: 6 }} placeholder="Em qual tarefa (opcional)" value={fd.tarefa} onChange={e => setFd({ ...fd, tarefa: e.target.value })} />
      <textarea rows={2} style={{ width: '100%', marginBottom: 6 }} placeholder="Detalhes (opcional)" value={fd.descricao} onChange={e => setFd({ ...fd, descricao: e.target.value })} />
      <div className="row"><button className="btn-n" onClick={addDif}>Registrar</button></div>
      {dif.filter(d => d.status === 'aberta').map(d => <div key={d.id} className="note al"><label><input type="checkbox" onChange={() => resolver(d.id, true)} /> <b>{d.titulo}</b></label>{d.tarefa && <> · {d.tarefa}</>}{d.descricao && <><br />{d.descricao}</>}<br /><small className="mu">desde {fmt(d.criado_em)}</small></div>)}
      {dif.some(d => d.status === 'resolvida') && <details><summary className="mu">Resolvidas ({dif.filter(d => d.status === 'resolvida').length})</summary>
        {dif.filter(d => d.status === 'resolvida').map(d => <div key={d.id} className="note bom"><label><input type="checkbox" checked onChange={() => resolver(d.id, false)} /> {d.titulo}</label> <small className="mu">resolvida em {fmt(d.resolvida_em)}</small></div>)}</details>}
    </section>
  </div>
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
  return <>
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
