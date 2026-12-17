import { useEffect, useMemo, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase, getUsuarios } from '../lib/supabase'
import { getTarefas } from '../lib/tarefas'
import { useAuth } from '../context/AuthContext'
import { COR as COR_NIV, NOME_NIVEL, primeiroNome, f1, pct as pctIA, montarPessoa, contar, maiorToken } from '../lib/rotinaIA'

// ── Panorama · Editoras Parceiras ────────────────────────────────
// Abas: Resumo, Metas, Livrarias, IA, Semana.
// Vendas: gravadas pela rotina automática (7h, 10h, 13h, 15h e 17h) a partir dos
// relatórios "Comparativo" do portal. Fora desses horários, o botão
// "Solicitar atualização" registra um pedido que a rotina atende.

const PERFIS_PARCEIRAS = ['supervisor_parceiras', 'analista_parceiras', 'estagiario_parceiras']
const PERFIS_SUPERVISAO = ['administrador', 'gerente', 'supervisor_parceiras']
const ABAS = [['resumo', 'Resumo'], ['metas', 'Metas'], ['livrarias', 'Livrarias'], ['ia', 'IA'], ['semana', 'Semana']]
const STATUS_LOJA = { F: 'Funcionando', A: 'Em avaliação para fechar', C: 'Fechamento confirmado', X: 'Fechada' }

const CSS = `
.pnr{--t:#B23B2E;--o:#C27C12;--g:#8A6A1F;--n:#202938;--bg:#F6F4EF;--hl:#F8F4E9;--ln:#E3DCCD;--mu:#6E6658;--ok:#6F7A4E;background:var(--bg);color:var(--n);min-height:100%;font:15px/1.45 "Segoe UI",system-ui,sans-serif}
.pnr header{background:var(--n);color:var(--bg);padding:18px 24px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.pnr header h1{margin:0;font-size:22px;color:var(--bg);font-family:inherit}.pnr header p{margin:2px 0 0;opacity:.8;font-size:13px}
.pnr .atu{margin-left:auto;text-align:right;font-size:12px;opacity:.9}
.pnr .atu button{background:var(--t);color:#fff;border:0;border-radius:6px;padding:7px 14px;cursor:pointer;font:inherit;font-size:13px;margin-bottom:4px}
.pnr .atu button:disabled{opacity:.6;cursor:default}
.pnr nav{display:flex;gap:4px;padding:8px 24px;background:#2c3646;flex-wrap:wrap}
.pnr nav button{color:#F6F4EF;background:transparent;border:0;padding:6px 12px;border-radius:6px;font:inherit;font-size:14px;cursor:pointer}.pnr nav button.on{background:var(--t)}
.pnr main{max-width:1150px;margin:0 auto;padding:20px}
.pnr .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:18px}
.pnr .k{background:#fff;border:1px solid var(--ln);border-top:4px solid var(--g);border-radius:8px;padding:14px}.pnr .k.al{border-top-color:var(--t)}
.pnr .k b{display:block;font-size:30px;line-height:1.1}.pnr .k span{font-size:13px;color:var(--mu)}.pnr .k i{display:block;font-style:normal;font-size:12px;color:var(--mu);margin-top:6px}
.pnr section{background:#fff;border:1px solid var(--ln);border-radius:8px;padding:16px 18px;margin-bottom:16px}
.pnr h2{margin:0 0 10px;font-size:17px;color:var(--n);font-family:inherit}.pnr h3{font-size:14px;margin:14px 0 6px;color:var(--g);text-transform:uppercase;letter-spacing:.04em}
.pnr .bar{height:12px;background:var(--hl);border-radius:6px;overflow:hidden;position:relative}.pnr .bar>div{height:100%;background:var(--g)}.pnr .bar .ex{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--n)}
.pnr .g2{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:760px){.pnr .g2{grid-template-columns:1fr}}
.pnr table{width:100%;border-collapse:collapse;font-size:14px}.pnr th{background:var(--n);color:#fff;text-align:left;padding:6px 8px;font-weight:600}.pnr td{padding:6px 8px;border-bottom:1px solid var(--ln);color:var(--n)}
.pnr td.n,.pnr th.n{text-align:right;font-variant-numeric:tabular-nums}.pnr .neg{color:var(--t);font-weight:600}.pnr .pos{color:var(--ok);font-weight:600}
.pnr details{margin-top:8px}.pnr summary{cursor:pointer;font-weight:600;color:var(--mu)}
.pnr .note{background:var(--hl);border-left:4px solid var(--o);padding:8px 12px;border-radius:4px;font-size:13.5px;margin:8px 0}.pnr .note.al{border-left-color:var(--t)}.pnr .note.bom{border-left-color:var(--ok)}
.pnr .row{display:flex;gap:8px;flex-wrap:wrap;align-items:end}
.pnr input,.pnr select,.pnr textarea{font:inherit;border:1px solid var(--ln);border-radius:6px;padding:6px 8px;background:#fff;color:var(--n)}
.pnr .btn-n{font:inherit;background:var(--n);color:#fff;border:0;border-radius:6px;padding:7px 14px;cursor:pointer}.pnr .btn-l{background:transparent;color:var(--mu);border:0;padding:2px 6px;cursor:pointer}
.pnr .txs{margin:6px 0 2px;font-size:14px;line-height:1.5}.pnr .txs ul{margin:4px 0 8px;padding-left:20px}.pnr .txs li{margin:3px 0}.pnr .txs .st{margin:10px 0 2px;font-weight:600}.pnr .txs .st:first-child{margin-top:2px}
.pnr .it{border:1px solid var(--ln);border-radius:6px;padding:8px 10px;margin:6px 0;display:flex;gap:10px;align-items:flex-start}.pnr .it .tx{flex:1}.pnr .it small{color:var(--mu)}
.pnr .mu{color:var(--mu);font-size:13px}
.pnr .sel-st{font-size:12px;padding:2px 4px}
`

// ── utilitários ──
const nf = n => Math.round(n || 0).toLocaleString('pt-BR')
const p2 = n => (n || 0).toFixed(2).replace('.', ',')
const pf = n => (n > 0 ? '+' : '') + p2(n) + '%'
const dd = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const fmt = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
const dataHora = iso => iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''

function trimestreAtual(ref) {
  const [y, m] = ref.split('-').map(Number)
  const q = Math.floor((m - 1) / 3) + 1
  const mi = (q - 1) * 3 + 1, mf = mi + 2
  const ultimo = new Date(Date.UTC(y, mf, 0)).getUTCDate()
  return { chave: `${y}-T${q}`, q, ano: y, ini: `${y}-${String(mi).padStart(2, '0')}-01`, fim: `${y}-${String(mf).padStart(2, '0')}-${ultimo}` }
}

function calcMeta(meta, atual, ant, base, tri) {
  const t = hoje(), fimMs = dd(tri.fim), iniMs = dd(tri.ini), baseMs = dd(base)
  const totalDias = Math.round((fimMs - iniMs) / 864e5) + 1
  const restam = Math.max(0, Math.round((fimMs - Math.max(dd(t), baseMs)) / 864e5) + (dd(t) > baseMs ? 1 : 0))
  const dias = Math.round((baseMs - iniMs) / 864e5) + 1
  const ritmo = atual / dias, falta = Math.max(0, meta - atual)
  const porDia = restam ? falta / restam : 0
  const proj = atual + ritmo * Math.round((fimMs - baseMs) / 864e5)
  return { meta, atual, ant, pct: meta ? atual / meta * 100 : 0, falta, restam, porDia, ritmo, proj, varAno: ant ? (atual / ant - 1) * 100 : 0, dias, totalDias }
}

export default function PanoramaParceiras() {
  const { usuario } = useAuth()
  const supervisao = PERFIS_SUPERVISAO.includes(usuario?.perfil)
  const abas = ABAS.filter(([k]) => k !== 'ia' || supervisao)
  const { aba: abaUrl } = useParams()
  const navigate = useNavigate()
  const aba = abas.some(([k]) => k === abaUrl) ? abaUrl : 'resumo'
  const setAba = k => navigate('/panorama-parceiras/' + k)
  const [ia, setIa] = useState(null)
  const [vendas, setVendas] = useState(null)
  const [lojasVendas, setLojasVendas] = useState([])
  const [statusLojas, setStatusLojas] = useState({})
  const [metas, setMetas] = useState(null)
  const [semana, setSemana] = useState([])
  const [pedido, setPedido] = useState(null)
  const [pendencias, setPendencias] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const tri = useMemo(() => trimestreAtual(vendas?.base || hoje()), [vendas])

  const carregar = useCallback(async () => {
    setErro('')
    try {
      const { data: v } = await supabase.from('panorama_vendas').select('*').order('criado_em', { ascending: false }).limit(1)
      const ult = v && v[0] ? v[0] : null
      setVendas(ult)
      if (ult) {
        const { data: lv } = await supabase.from('panorama_livrarias_vendas').select('livraria,atual,anterior').eq('sincronizacao_id', ult.id)
        setLojasVendas(lv || [])
      }
      const { data: st } = await supabase.from('panorama_livrarias_status').select('livraria,status')
      setStatusLojas(Object.fromEntries((st || []).map(s => [s.livraria, s.status])))
      const tr = trimestreAtual(ult?.base || hoje())
      const { data: mt } = await supabase.from('panorama_metas').select('*').eq('trimestre', tr.chave).maybeSingle()
      setMetas(mt || null)
      const { data: sm } = await supabase.from('panorama_semana').select('*').order('data', { ascending: false })
      setSemana(sm || [])
      const { data: pd } = await supabase.from('panorama_pedidos_atualizacao').select('*').order('pedido_em', { ascending: false }).limit(1)
      setPedido(pd && pd[0] ? pd[0] : null)
    } catch (e) { setErro('Não consegui carregar o Panorama.') }
    try {
      const [tarefas, usuarios, projs] = await Promise.all([getTarefas(), getUsuarios(), supabase.from('projetos_parceiras').select('*').then(r => r.data || [], () => [])])
      const nomeProj = Object.fromEntries(projs.map(p => [p.id, p.nome || p.titulo || 'Projeto']))
      const daEquipe = new Set((usuarios || []).filter(u => PERFIS_PARCEIRAS.includes(u.perfil)).map(u => u.id))
      const nomes = Object.fromEntries((usuarios || []).map(u => [u.id, u.nome]))
      const h = hoje()
      const lista = (tarefas || []).filter(t => {
        if (t.status === 'concluido') return false
        const ids = [t.responsavel_id, ...(t.tarefa_responsaveis || []).map(r => r.usuario_id)].filter(Boolean)
        if (!ids.some(id => daEquipe.has(id))) return false
        const atrasada = t.data_prazo && t.data_prazo < h
        return atrasada || t.prioridade === 'urgente'
      }).map(t => {
        const ids = [...new Set([t.responsavel_id, ...(t.tarefa_responsaveis || []).filter(r => !r.concluido).map(r => r.usuario_id)].filter(Boolean))]
        const grupo = t.projeto_id && nomeProj[t.projeto_id] ? nomeProj[t.projeto_id] : (/\bPOPs?\b/i.test(t.titulo || '') ? 'Desenvolvimento de POP' : 'Outras tarefas')
        return { id: t.id, titulo: t.titulo, prazo: t.data_prazo, urgente: t.prioridade === 'urgente', atrasada: !!(t.data_prazo && t.data_prazo < h), grupo, pessoas: ids.map(i => (nomes[i] || '').split(' ')[0]).filter(Boolean) }
      }).sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999'))
      setPendencias(lista)
    } catch (e) { /* tarefas indisponíveis: o bloco some */ }
    if (PERFIS_SUPERVISAO.includes(usuario?.perfil)) {
      try {
        const [{ data: tar }, { data: inov }, { data: dif }, us, { data: rel }] = await Promise.all([
          supabase.from('ep_tarefas_catalogo').select('id,usuario_id,titulo,familia,frequencia,nivel,pc,ferramenta,observacao,ocorrencias_hist,potencial').eq('ativo', true),
          supabase.from('ep_inovacoes').select('*').order('criado_em', { ascending: false }),
          supabase.from('ep_dificuldades').select('*').order('criado_em', { ascending: false }),
          getUsuarios(),
          supabase.from('ep_relatos').select('usuario_id,data,ep_relato_itens(tarefa_id,tarefa_texto,tokens)'),
        ])
        const nomes = Object.fromEntries((us || []).map(u => [u.id, (u.nome || '').split(' ')[0]]))
        // visão da equipe: tarefas de cada pessoa com frequência observada e tokens
        const equipeIA = (us || []).filter(u => ['analista_parceiras', 'estagiario_parceiras'].includes(u.perfil)).sort((a, b) => (a.nome || '').localeCompare(b.nome || '')).map(u => {
          const itens = (rel || []).filter(r => r.usuario_id === u.id).flatMap(r => (r.ep_relato_itens || []).map(i => ({ ...i, data: r.data })))
          return { nome: primeiroNome(u.nome), ...montarPessoa(u.nome, (tar || []).filter(t => t.usuario_id === u.id), itens, hoje()) }
        })
        setIa({ equipe: equipeIA, tarefas: tar || [], inov: (inov || []).map(x => ({ ...x, autor: nomes[x.usuario_id] })), dif: (dif || []).map(x => ({ ...x, autor: nomes[x.usuario_id] })) })
      } catch (e) { setIa(null) }
    }
    setCarregando(false)
  }, [usuario])

  useEffect(() => { carregar() }, [carregar])
  useEffect(() => { const i = setInterval(carregar, 60000); return () => clearInterval(i) }, [carregar])

  // Ponto de entrada da rotina automática (só funciona com o login da supervisão)
  useEffect(() => {
    window.orbitaPanorama = {
      registrar: async (payload) => { const { data, error } = await supabase.rpc('panorama_registrar_sincronizacao', { p: payload }); if (error) throw error; carregar(); return data },
      falhou: async (mensagem) => { const { error } = await supabase.rpc('panorama_pedido_falhou', { p_mensagem: mensagem }); if (error) throw error; carregar() },
      baixarCopia: async () => {
        const tabelas = ['panorama_vendas', 'panorama_livrarias_vendas', 'panorama_livrarias_status', 'panorama_metas', 'panorama_semana', 'panorama_pedidos_atualizacao',
          'ep_tarefas_catalogo', 'ep_relatos', 'ep_relato_itens', 'ep_inovacoes', 'ep_dificuldades', 'ep_artefatos', 'ep_historico']
        const copia = { gerado_em: new Date().toISOString(), tabelas: {} }
        for (const t of tabelas) {
          const linhas = []
          for (let de = 0; ; de += 1000) {
            const { data, error } = await supabase.from(t).select('*').order('id', { ascending: true, nullsFirst: true }).range(de, de + 999)
            if (error) {
              if (/column .*id/.test(error.message)) { const r = await supabase.from(t).select('*').range(de, de + 999); if (r.error) throw r.error; linhas.push(...(r.data || [])); if (!r.data || r.data.length < 1000) break; continue }
              throw error
            }
            linhas.push(...(data || []))
            if (!data || data.length < 1000) break
          }
          copia.tabelas[t] = linhas
        }
        const blob = new Blob([JSON.stringify(copia)], { type: 'application/json' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = `Orbita Editoras Parceiras - copia ${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())}.json`
        document.body.appendChild(a); a.click(); a.remove()
        return Object.fromEntries(Object.entries(copia.tabelas).map(([k, v]) => [k, v.length]))
      },
      pedidosPendentes: async () => { const { data, error } = await supabase.from('panorama_pedidos_atualizacao').select('id,pedido_em').eq('status', 'pendente'); if (error) throw error; return data || [] },
    }
    return () => { delete window.orbitaPanorama }
  }, [carregar])

  async function solicitarAtualizacao() {
    const { error } = await supabase.from('panorama_pedidos_atualizacao').insert([{}])
    if (error) { setErro('Não consegui registrar o pedido de atualização.'); return }
    carregar()
  }

  const g = useMemo(() => {
    if (!vendas || !metas) return null
    return {
      ed: calcMeta(metas.meta_ed, vendas.ed, vendas.ed_ant, vendas.base, tri),
      lv: calcMeta(metas.meta_lv, vendas.lv, vendas.lv_ant, vendas.base, tri),
    }
  }, [vendas, metas, tri])

  const S = useMemo(() => {
    const out = { F: [], A: [], C: [], X: [] }
    const vistos = new Set()
    lojasVendas.forEach(l => {
      vistos.add(l.livraria)
      const st = statusLojas[l.livraria] || (l.atual > 0 ? 'F' : 'X')
      out[st].push([l.livraria, l.anterior, l.atual, st])
    })
    Object.entries(statusLojas).forEach(([nome, st]) => { if (!vistos.has(nome)) out[st].push([nome, 0, 0, st]) })
    return out
  }, [lojasVendas, statusLojas])

  async function mudarStatus(livraria, status) {
    setStatusLojas(s => ({ ...s, [livraria]: status }))
    const { error } = await supabase.from('panorama_livrarias_status').upsert([{ livraria, status, atualizado_por: usuario?.id, atualizado_em: new Date().toISOString() }])
    if (error) { setErro('Não consegui salvar a situação da livraria.'); carregar() }
  }

  async function salvarMetas(meta_ed, meta_lv, ed_ant_tri) {
    const { error } = await supabase.from('panorama_metas').upsert([{ trimestre: tri.chave, meta_ed, meta_lv, ed_ant_tri, atualizado_em: new Date().toISOString() }])
    if (error) { setErro('Não consegui salvar a meta.'); return false }
    carregar(); return true
  }

  async function addSemana(tipo, titulo, det, data) {
    const { error } = await supabase.from('panorama_semana').insert([{ tipo, titulo, det: det || null, data }])
    if (error) { setErro('Não consegui registrar.'); return false }
    carregar(); return true
  }
  async function marcarSemana(id, feito) { await supabase.from('panorama_semana').update({ feito }).eq('id', id); carregar() }
  async function apagarSemana(id) { if (!window.confirm('Excluir este registro?')) return; await supabase.from('panorama_semana').delete().eq('id', id); carregar() }

  const sub = vendas ? `${tri.q}º trimestre de ${tri.ano} · vendas até ${fmt(vendas.base)} · hoje ${fmt(hoje())}` : 'Aguardando a primeira sincronização com o portal'
  const pedidoPendente = pedido && pedido.status === 'pendente'

  return (
    <div className="pnr">
      <style>{CSS}</style>
      <header>
        <div><h1>Panorama · Editoras Parceiras</h1><p>{sub}</p></div>
        <div className="atu">
          <button onClick={solicitarAtualizacao} disabled={pedidoPendente}>{pedidoPendente ? 'Atualização solicitada' : 'Solicitar atualização'}</button>
          <div>{vendas ? `Última sincronização: ${dataHora(vendas.criado_em)}` : ''}</div>
          {pedidoPendente && <div>Pedido feito às {dataHora(pedido.pedido_em)}; entra na próxima verificação</div>}
          {pedido && pedido.status === 'falhou' && <div>Última solicitação falhou: {pedido.mensagem}</div>}
        </div>
      </header>
      <nav>{abas.map(([k, l]) => <button key={k} className={aba === k ? 'on' : ''} onClick={() => setAba(k)}>{l}</button>)}</nav>
      <main>
        {erro && <div className="note al">{erro}</div>}
        {carregando ? <p className="mu">Carregando…</p> : <>
          {aba === 'resumo' && <Resumo g={g} S={S} tri={tri} ia={supervisao ? ia : null} pendencias={pendencias} semana={semana} irSemana={() => setAba('semana')} marcar={marcarSemana} />}
          {aba === 'metas' && <Metas g={g} base={vendas?.base} metas={metas} tri={tri} salvar={salvarMetas} />}
          {aba === 'livrarias' && <Livrarias S={S} base={vendas?.base} mudar={mudarStatus} />}
          {aba === 'ia' && supervisao && <IA ia={ia} />}
          {aba === 'semana' && <Semana itens={semana} add={addSemana} marcar={marcarSemana} apagar={apagarSemana} />}
        </>}
      </main>
    </div>
  )
}

// ── Resumo ──
function Resumo({ g, S, tri, ia, pendencias, semana, irSemana, marcar }) {
  if (!g) return <SemDados />
  const a = ia && ia.tarefas.length ? statsIA(ia.tarefas) : null
  const inovIA = ia ? ia.inov.filter(x => x.status === 'Em uso' || x.status === 'Em teste') : []
  const lvAl = g.lv.proj < g.lv.meta || g.lv.varAno < 0
  const edAl = g.ed.proj < g.ed.meta || g.ed.varAno < 0
  const bons = [], atr = []
  if (g.ed.varAno > 0) bons.push(<>Editoras parceiras <b>{pf(g.ed.varAno)}</b> acima do mesmo período do ano anterior, já em {p2(g.ed.pct)}% da meta do trimestre.</>)
  if (g.lv.varAno > 0) bons.push(<>Livrarias parceiras <b>{pf(g.lv.varAno)}</b> acima do mesmo período do ano anterior, em {p2(g.lv.pct)}% da meta.</>)
  const al = S.F.filter(l => l[2] > l[1]).sort((x, y) => (y[2] - y[1]) - (x[2] - x[1]))
  if (al.length) bons.push(<>{al.length} livrarias crescendo frente ao ano anterior. Destaques: {al.slice(0, 4).map((l, i) => <span key={l[0]}>{i ? ', ' : ''}<b>{l[0]}</b> ({nf(l[1])}→{nf(l[2])})</span>)}.</>)

  if (g.lv.varAno < 0) atr.push({ al: true, t: <>Livrarias parceiras estão <b>{pf(g.lv.varAno)}</b> abaixo do mesmo período do ano anterior, enquanto as editoras {g.ed.varAno >= 0 ? 'crescem' : 'variam'} {pf(g.ed.varAno)}.</> })
  if (g.ed.varAno < 0) atr.push({ al: true, t: <>Editoras parceiras estão <b>{pf(g.ed.varAno)}</b> abaixo do mesmo período do ano anterior.</> })
  if (g.lv.proj < g.lv.meta) atr.push({ al: true, t: <>No ritmo médio do trimestre ({nf(g.lv.ritmo)}/dia), as livrarias fecham em ~{nf(g.lv.proj)} livros, {nf(g.lv.meta - g.lv.proj)} abaixo da meta. É preciso {nf(g.lv.porDia)}/dia.</> })
  if (g.ed.proj < g.ed.meta) atr.push({ al: true, t: <>No ritmo médio do trimestre ({nf(g.ed.ritmo)}/dia), as editoras fecham em ~{nf(g.ed.proj)} livros, {nf(g.ed.meta - g.ed.proj)} abaixo da meta. É preciso {nf(g.ed.porDia)}/dia.</> })
  const q = S.F.filter(l => l[1] >= 40 && l[2] < l[1] * 0.6).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]))
  if (q.length) atr.push({ t: <>Funcionando, mas com queda acima de 40%: {q.map((l, i) => <span key={l[0]}>{i ? ', ' : ''}<b>{l[0]}</b> ({nf(l[1])}→{nf(l[2])})</span>)}.</> })
  const xv = S.X.filter(l => l[2] > 0)
  if (xv.length) atr.push({ t: <>Marcadas como fechadas, mas ainda com vendas no trimestre: {xv.map(l => `${l[0]} (${l[2]})`).join(', ')}. Confirmar a data de fechamento.</> })

  const casos = semana.filter(w => w.tipo === 'caso' && !w.feito)
  const urgentes = pendencias.filter(p => p.urgente)
  const outras = pendencias.filter(p => !p.urgente && p.atrasada)
  const gMap = {}
  outras.forEach(p => { const g = (gMap[p.grupo] = gMap[p.grupo] || { nome: p.grupo, n: 0, pessoas: {} }); g.n++; (p.pessoas.length ? p.pessoas : ['Sem responsável']).forEach(n => { g.pessoas[n] = (g.pessoas[n] || 0) + 1 }) })
  const grupos = Object.values(gMap).sort((a, b) => b.n - a.n)
  return <>
    <div className="kp">
      <div className={'k' + (edAl ? ' al' : '')}><b>{p2(g.ed.pct)}%</b><span>meta do {tri.q}º tri · livros das editoras parceiras</span><i>{nf(g.ed.atual)} de {nf(g.ed.meta)} · {pf(g.ed.varAno)} vs. ano anterior</i></div>
      <div className={'k' + (lvAl ? ' al' : '')}><b>{p2(g.lv.pct)}%</b><span>meta do {tri.q}º tri · livros nas livrarias parceiras</span><i>{nf(g.lv.atual)} de {nf(g.lv.meta)} · {pf(g.lv.varAno)} vs. ano anterior</i></div>
      <div className={'k' + (lvAl ? ' al' : '')}><b>{nf(g.lv.porDia)}/dia</b><span>livros nas livrarias até o fim do trimestre para bater a meta</span><i>faltam {nf(g.lv.falta)} em {g.lv.restam} dias · editoras: {nf(g.ed.porDia)}/dia</i></div>
      {a && <div className="k"><b>{a.c.A + a.c.P} de {a.n}</b><span>tarefas com uso de IA (total ou parcial)</span><i>{a.c.A} automatizadas · {a.c.P} parciais · {a.c.N} sem IA</i></div>}
    </div>
    <section><h2>O que vai bem</h2>{bons.length ? bons.map((b, i) => <div key={i} className="note bom">{b}</div>) : <p className="mu">Nada a destacar nesta atualização.</p>}</section>
    <section><h2>Onde há atrito</h2>{atr.length ? atr.map((a, i) => <div key={i} className={'note' + (a.al ? ' al' : '')}>{a.t}</div>) : <p className="mu">Nenhum atrito nas vendas.</p>}</section>
    {urgentes.length > 0 && <section><h2>Pendências urgentes de tarefas · {urgentes.length}</h2>
      {urgentes.map(p => <div key={p.id} className="note al"><b>{p.titulo}</b>{p.atrasada ? ` · atrasada desde ${fmt(p.prazo)}` : p.prazo ? ` · prazo ${fmt(p.prazo)}` : ''}{p.pessoas.length ? ` · ${p.pessoas.join(', ')}` : ''}</div>)}
    </section>}
    {grupos.length > 0 && <section><details><summary>Outras pendências atrasadas · {outras.length}: {grupos.map(g => `${g.nome} ${g.n}`).join(' · ')}</summary>
      <table><tbody><tr><th>Grupo</th><th className="n">Atrasadas</th><th>Por pessoa</th></tr>
        {grupos.map(g => <tr key={g.nome}><td>{g.nome}</td><td className="n">{g.n}</td><td>{Object.entries(g.pessoas).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n} ${c}`).join(' · ')}</td></tr>)}
      </tbody></table></details></section>}
    {inovIA.length > 0 && <section><h2>Inovações IA · {inovIA.length}</h2>{inovIA.slice(0, 6).map(x => <div key={x.id} className="note bom"><b>{x.titulo}</b> · {x.status}{x.autor ? ` · ${x.autor}` : ''}{x.beneficio ? <><br /><i>Benefício:</i> {x.beneficio}</> : null}</div>)}</section>}
    {casos.length > 0 && <section><h2>Casos para discutir</h2>{casos.map(w => <ItemSemana key={w.id} w={w} marcar={marcar} />)}<p className="mu"><button className="btn-l" onClick={irSemana}>Ver e registrar na aba Semana →</button></p></section>}
  </>
}

// ── Metas ──
function Metas({ g, base, metas, tri, salvar }) {
  const [ed, setEd] = useState(metas?.meta_ed || '')
  const [lv, setLv] = useState(metas?.meta_lv || '')
  const [edAntTri, setEdAntTri] = useState(metas?.ed_ant_tri || '')
  const [ok, setOk] = useState('')
  const card = (t, x, extra) => <section><h2>{t}</h2>
    <div className="bar"><div style={{ width: Math.min(100, x.pct) + '%' }} /><div className="ex" style={{ left: Math.min(100, x.dias / x.totalDias * 100) + '%' }} title="tempo decorrido" /></div>
    <p className="mu">Barra: realizado. Traço: tempo decorrido do trimestre ({p2(x.dias / x.totalDias * 100)}%).</p>
    <table><tbody>
      <tr><th>Indicador</th><th className="n">Valor</th></tr>
      <tr><td>Meta do trimestre</td><td className="n">{nf(x.meta)}</td></tr>
      <tr><td>Realizado (até {fmt(base)})</td><td className="n">{nf(x.atual)} · {p2(x.pct)}%</td></tr>
      <tr><td>Falta</td><td className="n">{nf(x.falta)} livros · {p2(Math.max(0, 100 - x.pct))}%</td></tr>
      <tr><td>Dias restantes (corridos)</td><td className="n">{x.restam}</td></tr>
      <tr><td><b>Livros por dia necessários</b></td><td className="n"><b>{nf(x.porDia)}</b></td></tr>
      <tr><td>Ritmo médio no trimestre</td><td className="n">{nf(x.ritmo)}/dia</td></tr>
      <tr><td>Projeção no ritmo atual</td><td className={'n ' + (x.proj < x.meta ? 'neg' : 'pos')}>{nf(x.proj)}</td></tr>
      <tr><td>Mesmo período do ano anterior</td><td className="n">{nf(x.ant)} · <span className={x.varAno < 0 ? 'neg' : 'pos'}>{pf(x.varAno)}</span></td></tr>
      {extra}
    </tbody></table></section>
  return <>
    {g ? <div className="g2">
      {card('Livros vendidos · editoras parceiras', g.ed, metas?.ed_ant_tri ? <tr><td>Mesmo trimestre do ano anterior completo</td><td className="n">{nf(metas.ed_ant_tri)}</td></tr> : null)}
      {card('Livros vendidos · livrarias parceiras', g.lv)}
    </div> : <SemDados semMeta={!metas} />}
    <section><h2>Metas do {tri.q}º trimestre de {tri.ano}</h2>
      <div className="row">
        <label>Editoras<br /><input type="number" value={ed} onChange={e => setEd(e.target.value)} /></label>
        <label>Livrarias<br /><input type="number" value={lv} onChange={e => setLv(e.target.value)} /></label>
        <label>Editoras · trimestre do ano anterior completo<br /><input type="number" value={edAntTri} onChange={e => setEdAntTri(e.target.value)} /></label>
        <button className="btn-n" onClick={async () => { if (!ed || !lv) return; if (await salvar(+ed, +lv, edAntTri ? +edAntTri : null)) setOk('Salvo.') }}>Salvar</button>
        <span className="mu">{ok}</span>
      </div>
    </section>
  </>
}

// ── Livrarias ──
function Livrarias({ S, base, mudar }) {
  if (!base) return <SemDados />
  const ano = +base.slice(0, 4), pp = base.slice(8, 10) + '/' + base.slice(5, 7)
  const by = a => a.slice().sort((x, y) => y[2] - x[2])
  const sum = (a, i) => a.reduce((s, l) => s + l[i], 0)
  const fq = by(S.F).filter(l => l[2] < l[1]), fu = by(S.F).filter(l => l[2] >= l[1])
  const row = l => { const v = l[1] ? (l[2] / l[1] - 1) * 100 : null
    return <tr key={l[0]}><td>{l[0]}</td><td className="n">{nf(l[1])}</td><td className="n">{nf(l[2])}</td>
      <td className={'n ' + (v == null ? '' : v < 0 ? 'neg' : 'pos')}>{v == null ? (l[2] ? 'nova' : '—') : pf(v)}</td>
      <td><select className="sel-st" value={l[3]} onChange={e => mudar(l[0], e.target.value)}>{Object.entries(STATUS_LOJA).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></td></tr> }
  const tb = arr => <table><tbody><tr><th>Livraria</th><th className="n">Até {pp}/{ano - 1}</th><th className="n">Até {pp}/{ano}</th><th className="n">Variação</th><th>Situação</th></tr>{arr.map(row)}</tbody></table>
  return <>
    <div className="kp">
      <div className="k"><b>{S.F.length}</b><span>funcionando</span><i>{fu.length} com alta ou estáveis · {nf(sum(S.F, 2))} livros no tri ({nf(sum(S.F, 1))} no ano anterior)</i></div>
      <div className={'k' + (S.A.length ? ' al' : '')}><b>{S.A.length}</b><span>em avaliação para fechar</span><i>{S.C.length} com fechamento confirmado · {nf(sum(S.A, 2))} livros no tri ({nf(sum(S.A, 1))} no ano anterior)</i></div>
      <div className="k"><b>{S.X.length}</b><span>fechadas</span><i>{nf(sum(S.X, 1))} livros vendiam no mesmo período do ano anterior</i></div>
    </div>
    <section><h2>Funcionando com alta ou estáveis ({fu.length})</h2>{tb(fu)}</section>
    {fq.length > 0 && <section><h2>Funcionando com queda ({fq.length})</h2>{tb(fq)}</section>}
    {S.A.length > 0 && <section><h2>Em avaliação para fechar</h2>{tb(by(S.A))}</section>}
    {S.C.length > 0 && <section><h2>Fechamento confirmado</h2>{tb(by(S.C))}</section>}
    <section><details><summary>Fechadas ({S.X.length}) · perda frente ao ano anterior: {nf(sum(S.X, 1) - sum(S.X, 2))} livros</summary>{tb(by(S.X))}</details></section>
    <p className="mu">Fonte: portal, "Comparativo vendas por livraria – parceiras" (notas emitidas, devoluções descontadas), do início do trimestre até {fmt(base)} de cada ano. A situação de cada livraria é definida pela equipe na coluna "Situação".</p>
  </>
}

// ── IA (dados da sessão Rotina e IA; visível só para a supervisão) ──
function nivelPN(t) { return t.nivel === 'a' ? 'A' : t.nivel === 'i' ? 'P' : 'N' }
function statsIA(tarefas) {
  const c = { A: 0, P: 0, N: 0 }; let w = 0
  tarefas.forEach(t => { const k = nivelPN(t); c[k]++; w += k === 'A' ? 1 : k === 'P' ? ((t.pc ?? 50) / 100) : 0 })
  return { c, n: tarefas.length, idx: tarefas.length ? w / tarefas.length * 100 : 0 }
}
function IA({ ia }) {
  if (!ia) return <section><p className="mu">Carregando…</p></section>
  const P = ia.equipe || []
  const all = P.flatMap(p => p.tarefas.map(t => ({ ...t, p: p.nome })))
  if (!all.length) return <section><h2>IA e automação</h2><p className="mu">Ainda não há tarefas na sessão Rotina e IA. Os números aparecem aqui assim que a equipe salvar os primeiros relatos do dia.</p></section>
  const c = contar(all)
  const autos = all.filter(t => t.n === 'a')
  const top = all.map(t => ({ t, v: maiorToken(t) })).sort((a, b) => b.v - a.v)[0]
  const semIA = all.filter(t => t.n === 'n' && t.fs).sort((a, b) => b.fs - a.fs).slice(0, 8)
  const bar = k => <div style={{ display: 'flex', height: 22, borderRadius: 5, overflow: 'hidden', background: '#F8F4E9', margin: '6px 0', fontSize: 12, color: '#fff' }}>{['a', 'i', 'n'].map(x => k[x] ? <div key={x} style={{ width: k[x] / k.t * 100 + '%', background: COR_NIV[x], display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{k[x]}</div> : null)}</div>
  return <>
    <div className="kp">
      <div className="k"><b>{c.i + c.a}</b><span>tarefas já rodam com IA</span><i>{pctIA(c.i + c.a, c.t)} das {c.t} mapeadas</i></div>
      <div className="k"><b>{ia.inov.length}</b><span>inovações e aperfeiçoamentos registrados</span><i><a href="/rotina-ia-parceiras">ver lista em Rotina e IA</a></i></div>
      <div className="k al"><b>{c.a}</b><span>{c.a === 1 ? 'tarefa realmente automatizada' : 'tarefas realmente automatizadas'}</span><i>{autos.map(t => `${t.titulo} (${t.p})`).join(' · ') || 'nenhuma ainda'}</i></div>
      {all.some(t => t.potencial) && <div className="k"><b>{all.filter(t => t.potencial).length}</b><span>tarefas que podem ser automatizadas</span><i>{all.filter(t => /100%/.test(t.potencial || '')).length} delas com potencial de 100%</i></div>}
      {top && top.v > 0 && <div className="k al"><b>{f1(top.v)} mi</b><span>maior gasto de tokens registrado</span><i>{top.t.titulo} · {top.t.p}</i></div>}
    </div>
    <section><h2>Nível de IA por pessoa</h2>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13, margin: '8px 0' }}>{Object.keys(NOME_NIVEL).map(k => <span key={k}><span style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 2, marginRight: 5, verticalAlign: -1, background: COR_NIV[k] }} />{NOME_NIVEL[k]}</span>)}</div>
      {P.map(p => <div key={p.nome} style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 10, alignItems: 'center', fontSize: 14 }}><b>{p.nome}</b><div>{bar(contar(p.tarefas))}</div></div>)}
      <div className="note"><b>Automatizada</b> = roda sozinha, sem mão humana. <b>Com IA</b> = a IA faz a maior parte, mas alguém aciona, confere ou corrige.</div>
    </section>
    {semIA.length > 0 && <section><h2>Tarefas mais frequentes sem IA</h2><p className="mu">Onde mais tempo manual se repete por semana (frequência observada nos relatos).</p>
      <table><tbody><tr><th>Tarefa</th><th>Quem</th><th className="n">Vezes/semana</th></tr>{semIA.map(t => <tr key={t.id}><td>{t.titulo}</td><td>{t.p}</td><td className="n">{f1(t.fs)}</td></tr>)}</tbody></table>
    </section>}
    <section><h2>Como li cada fonte</h2>
      <table><tbody><tr><th>Pessoa</th><th>Período e fontes</th></tr>{P.map(p => <tr key={p.nome}><td>{p.nome}</td><td>{p.periodo}</td></tr>)}</tbody></table>
      <p className="mu">Vezes por semana = dias em que a tarefa aparece nos relatos ÷ semanas do período. Como nem todo dia é relatado, é um piso. A frequência declarada é a que a pessoa informou.</p>
    </section>
  </>
}

// ── Semana ──
// Texto dos detalhes organizado: cada linha vira um tópico; "Rótulo: texto" ganha o rótulo em negrito;
// linha que termina com ":" ou começa com número ("1 - ...") vira subtítulo; **texto** fica em negrito.
function negrito(t) {
  return String(t).replace(/->/g, '→').split(/(\*\*[^*]+\*\*)/g).map((p, i) => /^\*\*[^*]+\*\*$/.test(p) ? <b key={i}>{p.slice(2, -2)}</b> : p)
}
function TextoSemana({ texto }) {
  const linhas = String(texto || '').split(/\r?\n/).filter(l => l.trim())
  if (linhas.length === 1) return <div className="txs"><p style={{ margin: 0 }}>{negrito(linhas[0].trim())}</p></div>
  const blocos = []; let lista = null
  String(texto || '').split(/\r?\n/).forEach((bruta, i) => {
    const l = bruta.trim()
    if (!l) { lista = null; return }
    const semMarca = l.replace(/^[-•*]\s+/, '')
    const subtitulo = /:$/.test(semMarca) || /^\d+\s*[-.)]\s+/.test(semMarca)
    if (subtitulo) { lista = null; blocos.push(<p key={i} className="st">{negrito(semMarca)}</p>); return }
    const m = semMarca.match(/^([^:]{2,60}):\s+(.+)$/)
    const conteudo = m && !/https?$/i.test(m[1]) ? <><b>{negrito(m[1])}:</b> {negrito(m[2])}</> : negrito(semMarca)
    if (!lista) { lista = []; blocos.push(<ul key={i}>{lista}</ul>) }
    lista.push(<li key={i}>{conteudo}</li>)
  })
  return <div className="txs">{blocos}</div>
}
function ItemSemana({ w, marcar, apagar }) {
  const [aberto, setAberto] = useState(true)
  return <div className="it"><div className="tx">
    {w.tipo === 'caso' && <input type="checkbox" checked={w.feito} onChange={e => marcar(w.id, e.target.checked)} title="Discutido" />} <b>{w.titulo}</b>
    {w.det && (aberto
      ? <><TextoSemana texto={w.det} /><button className="btn-l" onClick={() => setAberto(false)}>ver menos</button></>
      : <> <button className="btn-l" onClick={() => setAberto(true)}>ver mais</button></>)}<br /><small>{fmt(w.data)}{w.feito ? ' · discutido' : ''}</small></div>
    {apagar && <button className="btn-l" onClick={() => apagar(w.id)} title="Excluir">✕</button>}</div>
}
function FormSemana({ tipo, add }) {
  const [t, setT] = useState(''), [x, setX] = useState(''), [d, setD] = useState(hoje())
  return <div style={{ marginBottom: 10 }}>
    <div className="row" style={{ marginBottom: 8 }}><input value={t} onChange={e => setT(e.target.value)} placeholder={tipo === 'caso' ? 'Caso (ex.: livraria X pediu exceção)' : 'Acontecimento da semana'} style={{ flex: 1, minWidth: 200 }} /><input type="date" value={d} onChange={e => setD(e.target.value)} /></div>
    <textarea rows={4} style={{ width: '100%', boxSizing: 'border-box' }} value={x} onChange={e => setX(e.target.value)} placeholder={'Detalhes (opcional). Uma informação por linha; "Rótulo: texto" deixa o rótulo em negrito.'} />
    <div style={{ marginTop: 6 }}><button className="btn-n" onClick={async () => { if (!t.trim()) return; if (await add(tipo, t.trim(), x.trim(), d || hoje())) { setT(''); setX('') } }}>Registrar</button></div>
  </div>
}
function Semana({ itens, add, marcar, apagar }) {
  const lista = tipo => { const l = itens.filter(w => w.tipo === tipo); return l.length ? l.map(w => <ItemSemana key={w.id} w={w} marcar={marcar} apagar={apagar} />) : <p className="mu">Nada registrado.</p> }
  return <div className="g2">
    <section><h2>Casos para discutir</h2><FormSemana tipo="caso" add={add} />{lista('caso')}</section>
    <section><h2>Principais acontecimentos</h2><FormSemana tipo="evento" add={add} />{lista('evento')}</section>
  </div>
}

function SemDados({ semMeta }) {
  return <section><p className="mu">{semMeta ? 'Cadastre a meta do trimestre abaixo para ver os indicadores.' : 'Ainda não há sincronização com o portal. Clique em "Solicitar atualização" ou aguarde o próximo horário (7h, 10h, 13h, 15h ou 17h).'}</p></section>
}
