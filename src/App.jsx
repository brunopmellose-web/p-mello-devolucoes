import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { supabase } from './supabase'
import './App.css'

const motivos = [
  'Insucesso na entrega',
  'Cliente recusou',
  'Mudança de endereço',
  'Erro de triagem - Cidade errada',
  'Endereço incorreto ou incompleto',
  'Pacote avariado',
  'Solicitação da operação',
  'Outro',
]

const minimoOcorrencias = (motivo) => ['Insucesso na entrega', 'Endereço incorreto ou incompleto', 'Outro'].includes(motivo) ? 3 : 1

const formatarData = (data) => {
  if (!data) return 'Não informado'
  return new Date(data).toLocaleString('pt-BR')
}

function DistribuicaoCidades({ dados }) {
  const maiorVolume = Math.max(1, ...dados.map((item) => item.total))

  return (
    <div style={{ display: 'grid', gap: '20px', marginTop: '20px' }}>
      {dados.length === 0 ? (
        <p className="notice">Nenhuma cidade cadastrada.</p>
      ) : (
        dados.map((item) => (
          <div key={item.id}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '8px',
                flexWrap: 'wrap',
              }}
            >
              <strong style={{ fontSize: '14px' }}>{item.nome}</strong>
              <strong style={{ fontSize: '15px', color: '#ffd400' }}>
                {item.total} devoluções
              </strong>
            </div>

            <div
              style={{
                height: '12px',
                width: '100%',
                background: '#292929',
                borderRadius: '20px',
                overflow: 'hidden',
                display: 'flex',
              }}
            >
              {item.recebidas > 0 && (
                <div
                  style={{
                    width: `${(item.recebidas / maiorVolume) * 100}%`,
                    background: '#22c55e',
                    height: '100%',
                  }}
                />
              )}

              {item.pendentes > 0 && (
                <div
                  style={{
                    width: `${(item.pendentes / maiorVolume) * 100}%`,
                    background: '#ffd400',
                    height: '100%',
                  }}
                />
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
                marginTop: '8px',
                fontSize: '12px',
                color: '#aaa',
              }}
            >
              <span>
                <span style={{ color: '#22c55e' }}>●</span> {item.recebidas} recebidas
              </span>
              <span>
                <span style={{ color: '#ffd400' }}>●</span> {item.pendentes} pendentes
              </span>
              <strong style={{ color: '#fff' }}>
                {item.percentual}% concluído
              </strong>
            </div>
          </div>
        ))
      )}
    </div>
  )
}

function DistribuicaoMotivos({ dados }) {
  const maiorVolume = Math.max(1, ...dados.map((item) => item[1]))

  return (
    <div
      style={{
        display: 'grid',
        gap: '22px',
        marginTop: '24px',
        width: '100%',
      }}
    >
      {dados.length === 0 ? (
        <p className="notice">Nenhum motivo registrado.</p>
      ) : (
        dados.map(([nomeMotivo, quantidade]) => {
          const percentual = (quantidade / maiorVolume) * 100

          return (
            <div
              key={nomeMotivo}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
                width: '100%',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ color: '#f5f5f5', fontSize: '14px', fontWeight: 500 }}>
                  {nomeMotivo}
                </span>
                <strong style={{ color: '#ffd400', fontSize: '15px' }}>
                  {quantidade} {quantidade === 1 ? 'devolução' : 'devoluções'}
                </strong>
              </div>

              <div
                style={{
                  width: '100%',
                  height: '13px',
                  background: '#292929',
                  borderRadius: '20px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${percentual}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #d6a900 0%, #ffd400 100%)',
                    borderRadius: '20px',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>

              <span style={{ color: '#999', fontSize: '12px', textAlign: 'right' }}>
                {Math.round(percentual)}% do maior volume
              </span>
            </div>
          )
        })
      )}
    </div>
  )
}

function correspondePeriodo(data, periodo) {
  if (!periodo.inicio && !periodo.fim) return true
  if (!data) return false
  const d = new Date(data)
  if (Number.isNaN(d.getTime())) return false
  const dia = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
  return (!periodo.inicio || dia >= periodo.inicio) && (!periodo.fim || dia <= periodo.fim)
}

function FiltroPeriodo({ periodo, onChange }) {
  const estilo = { width: '100%', minWidth: 0, boxSizing: 'border-box', minHeight: '46px', padding: '10px 14px', border: '1px solid #41454b', borderRadius: '10px', background: '#15191d', color: '#f5f5f5', colorScheme: 'dark' }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px', alignItems: 'end', margin: '12px 0 18px' }}>
      <p className="notice" style={{ gridColumn: '1 / -1', margin: 0 }}>Período de registro das devoluções</p>
      <label style={{ display: 'grid', gap: '6px', textAlign: 'left' }}>
        Data inicial
        <input type="date" style={estilo} value={periodo.inicio} max={periodo.fim || undefined} onChange={(e) => onChange({ ...periodo, inicio: e.target.value })} />
      </label>
      <label style={{ display: 'grid', gap: '6px', textAlign: 'left' }}>
        Data final
        <input type="date" style={estilo} value={periodo.fim} min={periodo.inicio || undefined} onChange={(e) => onChange({ ...periodo, fim: e.target.value })} />
      </label>
      <button type="button" className="refresh-button" onClick={() => onChange({ inicio: '', fim: '' })}>Limpar datas</button>
      {periodo.inicio && periodo.fim && periodo.inicio > periodo.fim && <p className="error-message" style={{ gridColumn: '1 / -1' }}>A data inicial deve ser anterior ou igual à data final.</p>}
    </div>
  )
}

function App() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [usuario, setUsuario] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [atualizando, setAtualizando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const query = new URLSearchParams(window.location.search)
    return [params, query].some(p => p.get('error_code') === 'otp_expired')
      ? 'O link de confirmação expirou. Informe seu e-mail e solicite um novo link.' : ''
  })
  const [sucesso, setSucesso] = useState('')
  const [modo, setModo] = useState('login')

  const [cidades, setCidades] = useState([])
  const [cidadeCadastro, setCidadeCadastro] = useState('')
  const [carregandoCidades, setCarregandoCidades] = useState(true)
  const [erroCidades, setErroCidades] = useState('')
  const [devolucoes, setDevolucoes] = useState([])
  const [pendentes, setPendentes] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [buscaUsuario, setBuscaUsuario] = useState('')
  const [filtroCidadeUsuario, setFiltroCidadeUsuario] = useState('todas')
  const [paginaUsuarios, setPaginaUsuarios] = useState(1)
  useEffect(() => { setPaginaUsuarios(1) }, [buscaUsuario, filtroCidadeUsuario])
  const [filtroPerfilUsuario, setFiltroPerfilUsuario] = useState('todos')
  const [filtroSituacaoUsuario, setFiltroSituacaoUsuario] = useState('todos')
  const [dataInicialUsuario, setDataInicialUsuario] = useState('')
  const [dataFinalUsuario, setDataFinalUsuario] = useState('')
  const [perfisEscolhidos, setPerfisEscolhidos] = useState({})
  const [nomesEntregadores, setNomesEntregadores] = useState({})
  const [recebendoId, setRecebendoId] = useState(null)
  const [rejeitandoId, setRejeitandoId] = useState(null)
  const [alterandoStatusId, setAlterandoStatusId] = useState(null)
  const [editarCidadeUsuario, setEditarCidadeUsuario] = useState(null)
  const [novaCidadeUsuario, setNovaCidadeUsuario] = useState('')
  const [salvandoCidadeUsuario, setSalvandoCidadeUsuario] = useState(false)
  const [contaSuspensa, setContaSuspensa] = useState(false)

  // CAMPOS DO PACOTE QUE ESTÁ SENDO ADICIONADO À TAREFA
  const [codigo, setCodigo] = useState('')
  const [motivo, setMotivo] = useState('')
  const [ocorrencias, setOcorrencias] = useState('')
  const [cidadeDestino, setCidadeDestino] = useState('')
  const [detalhes, setDetalhes] = useState('')

  // PACOTES QUE FORMARÃO A TAREFA
  const [pacotesTarefa, setPacotesTarefa] = useState([])

  const [senhaNova, setSenhaNova] = useState('')
  const [sessaoRecuperacao, setSessaoRecuperacao] = useState(false)
  const [paginaAtiva, setPaginaAtiva] = useState('inicio')
  const [periodos, setPeriodos] = useState({
    inicio: { inicio: '', fim: '' },
    central: { inicio: '', fim: '' },
    historico: { inicio: '', fim: '' },
    relatorios: { inicio: '', fim: '' },
  })
  const alterarPeriodo = (pagina, periodo) => setPeriodos((anterior) => ({ ...anterior, [pagina]: periodo }))

  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [filtroCidade, setFiltroCidade] = useState('todas')
  const [filtroMotivo, setFiltroMotivo] = useState('todos')

  const [buscaCentral, setBuscaCentral] = useState('')
  const [filtroCidadeCentral, setFiltroCidadeCentral] = useState('todas')
  const [filtroMotivoCentral, setFiltroMotivoCentral] = useState('todos')

  const [cameraAtiva, setCameraAtiva] = useState(false)
  const videoRef = useRef(null)
  const leitorRef = useRef(null)
  const controlesCameraRef = useRef(null)
  const iniciandoCameraRef = useRef(false)

  const pararCamera = useCallback(() => {
    try {
      controlesCameraRef.current?.stop()
    } catch {
      // A câmera pode já estar encerrada.
    }

    controlesCameraRef.current = null
    iniciandoCameraRef.current = false

    const video = videoRef.current

    if (video?.srcObject) {
      video.srcObject.getTracks().forEach((track) => track.stop())
      video.srcObject = null
    }

    setCameraAtiva(false)
  }, [])

  async function iniciarCamera() {
    if (iniciandoCameraRef.current || cameraAtiva) return

    setErro('')
    setSucesso('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setErro(
        'Seu navegador não permite acessar a câmera. Abra o sistema pelo Chrome ou Safari atualizado, utilizando o endereço HTTPS.'
      )
      return
    }

    iniciandoCameraRef.current = true
    let stream = null

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })

      const video = videoRef.current

      if (!video) {
        stream.getTracks().forEach((track) => track.stop())
        iniciandoCameraRef.current = false
        setErro('Não foi possível abrir a visualização da câmera.')
        return
      }

      setCameraAtiva(true)
      await new Promise((resolve) => requestAnimationFrame(resolve))

      video.srcObject = stream
      video.muted = true
      video.playsInline = true
      await video.play()

      const leitor = new BrowserMultiFormatReader()
      leitorRef.current = leitor

      const controles = await leitor.decodeFromStream(stream, video, (resultado) => {
        if (!resultado) return

        const codigoLido = resultado.getText().trim()

        if (codigoLido) {
          setCodigo(codigoLido)
          setSucesso('Código lido com sucesso! Confira os dados antes de adicionar.')
          pararCamera()
        }
      })

      controlesCameraRef.current = controles
      iniciandoCameraRef.current = false
    } catch (erroCamera) {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop())
      }

      pararCamera()

      if (
        erroCamera?.name === 'NotAllowedError' ||
        erroCamera?.name === 'PermissionDeniedError' ||
        erroCamera?.name === 'SecurityError'
      ) {
        setErro('Permissão da câmera bloqueada. Autorize o acesso nas configurações do navegador.')
      } else if (erroCamera?.name === 'NotFoundError') {
        setErro('Nenhuma câmera foi encontrada neste celular.')
      } else if (erroCamera?.name === 'NotReadableError') {
        setErro('A câmera está sendo utilizada por outro aplicativo.')
      } else {
        setErro('Não foi possível iniciar a câmera. Verifique as permissões e tente novamente.')
      }
    } finally {
      iniciandoCameraRef.current = false
    }
  }

  useEffect(() => {
    if (paginaAtiva !== 'registrar' && cameraAtiva) {
      pararCamera()
    }
  }, [paginaAtiva, cameraAtiva, pararCamera])

  useEffect(() => {
    return () => {
      try {
        controlesCameraRef.current?.stop()
      } catch {
        // Câmera já encerrada.
      }

      const video = videoRef.current

      if (video?.srcObject) {
        video.srcObject.getTracks().forEach((track) => track.stop())
        video.srcObject = null
      }
    }
  }, [])

  const carregarPerfil = useCallback(async (sessao) => {
    if (!sessao) {
      setUsuario(null)
      setPerfil(null)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('nome, perfil, ativo, cidade_id')
      .eq('id', sessao.user.id)
      .maybeSingle()

    setUsuario(sessao.user)

    if (error) {
      setErro('Não foi possível consultar seu perfil. Verifique as permissões do Supabase.')
      setPerfil(null)
      return
    }

    if (!data) {
      setContaSuspensa(false)
      setPerfil(null)
      return
    }

    if (!data.ativo) {
      setContaSuspensa(true)
      setPerfil(null)
      setErro('Sua conta está sem acesso ativo. Aguarde a aprovação ou procure a equipe responsável.')
      return
    }

    setContaSuspensa(false)
    setErro('')
    setPerfil(data)
  }, [])

  const carregarDevolucoes = useCallback(async () => {
    const { data, error } = await supabase
      .from('returns')
      .select(`
        id,
        codigo_rastreio,
        cidade_id,
        entregador_id,
        motivo,
        detalhes_motivo,
        quantidade_ocorrencias,
        cidade_destino_id,
        status,
        criado_em,
        recebido_por,
        recebido_em,
        tarefa_id
      `)
      .order('criado_em', { ascending: false })
      .limit(200)

    if (error) {
      setErro(`Não foi possível carregar as devoluções: ${error.message}`)
      return
    }

    const lista = data || []
    setDevolucoes(lista)

    const idsEntregadores = [
      ...new Set(lista.map((item) => item.entregador_id).filter(Boolean)),
    ]

    if (idsEntregadores.length === 0) {
      setNomesEntregadores({})
      return
    }

    const { data: perfisEntregadores, error: erroPerfis } = await supabase
      .from('profiles')
      .select('id, nome')
      .in('id', idsEntregadores)

    if (erroPerfis) {
      setNomesEntregadores({})
      setErro('As devoluções foram carregadas, mas não foi possível consultar os nomes dos entregadores.')
      return
    }

    setNomesEntregadores(
      Object.fromEntries(
        (perfisEntregadores || []).map((item) => [item.id, item.nome])
      )
    )
  }, [])

  const carregarPendentes = useCallback(async () => {
    const { data, error } = await supabase.rpc('listar_cadastros_pendentes')

    if (error) {
      setErro('Não foi possível consultar os cadastros pendentes. Confirme as funções de aprovação no Supabase.')
      return
    }

    setPendentes(data || [])
  }, [])

  const carregarUsuarios = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, nome, perfil, ativo, criado_em, cidade_id')
      .order('criado_em', { ascending: false })

    if (error) {
      setErro(`Não foi possível carregar os usuários: ${error.message}`)
      return
    }

    setUsuarios(data || [])
  }, [])

  const atualizarDados = useCallback(async () => {
    setAtualizando(true)
    setErro('')

    await carregarDevolucoes()

    if (['admin', 'base'].includes(perfil?.perfil)) {
      await carregarPendentes()
      await carregarUsuarios()
    }

    setAtualizando(false)
  }, [carregarDevolucoes, carregarPendentes, carregarUsuarios, perfil])

  async function confirmarRecebimento(devolucaoId) {
    const confirmar = window.confirm(
      'Confirma que este pacote foi recebido fisicamente pela base?'
    )

    if (!confirmar) return

    setErro('')
    setSucesso('')
    setRecebendoId(devolucaoId)

    try {
      const { error } = await supabase.rpc(
        'confirmar_recebimento_devolucao',
        { p_devolucao_id: devolucaoId }
      )

      if (error) {
        setErro(`Não foi possível confirmar o recebimento: ${error.message}`)
        return
      }

      setSucesso('Recebimento confirmado com sucesso!')
      await carregarDevolucoes()
    } catch {
      setErro('Ocorreu um erro ao confirmar o recebimento.')
    } finally {
      setRecebendoId(null)
    }
  }

  useEffect(() => {
    let ativo = true

    async function iniciar() {
      const { data, error } = await supabase.auth.getSession()

      if (!ativo) return
      if (error) setErro('Não foi possível verificar a sessão.')

      if (data.session) {
        await carregarPerfil(data.session)
      }

      if (ativo) setCarregando(false)
    }

    iniciar()

    const { data: listener } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (evento === 'PASSWORD_RECOVERY') {
        setSessaoRecuperacao(true)
        setModo('redefinir')
      }

      Promise.resolve().then(() => {
        if (ativo) carregarPerfil(sessao)
      })
    })

    return () => {
      ativo = false
      listener.subscription.unsubscribe()
    }
  }, [carregarPerfil])

  useEffect(() => {
    let ativo = true

    async function carregarCidadesPublicas() {
      setCarregandoCidades(true)
      setErroCidades('')

      const { data, error } = await supabase
        .from('cities')
        .select('id, nome')
        .eq('ativa', true)
        .order('nome')

      if (!ativo) return

      if (error) {
        setCidades([])
        setErroCidades('Não foi possível carregar a lista de cidades. Atualize a página e tente novamente.')
      } else {
        setCidades(data || [])
      }

      setCarregandoCidades(false)
    }

    carregarCidadesPublicas()

    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    if (!usuario || !perfil) return

    async function carregarDados() {
      await carregarDevolucoes()

      if (['admin', 'base'].includes(perfil.perfil)) {
        await carregarPendentes()
        await carregarUsuarios()
      }
    }

    carregarDados()
  }, [usuario, perfil, carregarDevolucoes, carregarPendentes, carregarUsuarios])

  function mudarModo(novoModo) {
    setErro('')
    setSucesso('')
    setModo(novoModo)
  }

  async function entrar(evento) {
    evento.preventDefault()
    setErro('')
    setSucesso('')
    setEnviando(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })

    setEnviando(false)

    if (error) {
      setErro(error.code === 'email_not_confirmed'
        ? 'Seu e-mail ainda não foi confirmado. Solicite um novo link abaixo e confira a caixa de entrada e o spam.'
        : error.code === 'invalid_credentials'
          ? 'E-mail ou senha incorretos. Confira os dados ou use Esqueci minha senha.'
          : error.status === 429
            ? 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.'
            : 'Não foi possível entrar. Tente novamente mais tarde.')
    } else {
      setSenha('')
    }
  }

  async function reenviarConfirmacao() {
    setErro('')
    setSucesso('')
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErro('Informe um e-mail válido para receber a confirmação.')
      return
    }
    setEnviando(true)
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) {
        setErro(error.status === 429 || error.code === 'over_email_send_rate_limit'
          ? 'Limite de envio atingido. Aguarde antes de solicitar outro link.'
          : 'Não foi possível reenviar a confirmação. Tente novamente mais tarde.')
        return
      }
      setSucesso('Se houver confirmação pendente, você receberá um novo link. Confira a caixa de entrada e o spam e use o e-mail mais recente.')
    } catch {
      setErro('Falha de conexão. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  async function cadastrar(evento) {
    evento.preventDefault()
    setErro('')
    setSucesso('')

    if (senha.length < 8) {
      setErro('Crie uma senha com pelo menos 8 caracteres.')
      return
    }

    if (!/[a-zA-Z]/.test(senha) || !/[0-9]/.test(senha)) {
      setErro('A senha deve conter pelo menos uma letra e um número.')
      return
    }

    if (!cidadeCadastro) {
      setErro('Selecione a cidade onde você mora ou presta serviço.')
      return
    }

    setEnviando(true)

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: {
        data: {
          nome: nome.trim(),
          cidade_id: String(cidadeCadastro),
        },
        emailRedirectTo: window.location.origin,
      },
    })

    setEnviando(false)

    if (error) {
      setErro(
        error.code === 'over_email_send_rate_limit' || error.status === 429
          ? 'Limite temporário de envio atingido. Aguarde e tente novamente mais tarde.'
          : error.code === 'weak_password' || /password/i.test(error.message)
            ? 'Crie uma senha com pelo menos 8 caracteres, incluindo letras e números.'
            : error.message.toLowerCase().includes('already registered')
              ? 'Este e-mail já possui cadastro. Tente entrar ou recuperar a senha.'
              : 'Não foi possível criar a conta. Confira os dados e tente novamente.'
      )
      return
    }

    if (data.session) {
      await supabase.auth.signOut()
    }

    setSenha('')
    setNome('')
    setCidadeCadastro('')
    setModo('login')
    setSucesso('Solicitação enviada! Confira sua caixa de entrada e o spam, confirme seu e-mail e aguarde a aprovação da equipe responsável.')
  }

  async function recuperarSenha(evento) {
    evento.preventDefault()
    setErro('')
    setSucesso('')

    if (!email.trim()) {
      setErro('Informe seu e-mail cadastrado.')
      return
    }

    setEnviando(true)

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    })

    setEnviando(false)

    if (error) {
      setErro(
        error.message.toLowerCase().includes('rate limit')
          ? 'O limite de envio de e-mails foi atingido. Aguarde antes de tentar novamente.'
          : 'Não foi possível enviar o link. Verifique as configurações de autenticação do Supabase.'
      )
      return
    }

    setSucesso('Se o e-mail estiver cadastrado, você receberá um link de redefinição. Confira também o spam.')
  }

  async function atualizarSenha(evento) {
    evento.preventDefault()
    setErro('')
    setSucesso('')

    if (senhaNova.length < 8) {
      setErro('A nova senha precisa ter pelo menos 8 caracteres.')
      return
    }

    setEnviando(true)

    const { error } = await supabase.auth.updateUser({
      password: senhaNova,
    })

    setEnviando(false)

    if (error) {
      setErro('Não foi possível atualizar a senha. Solicite um novo link de recuperação.')
      return
    }

    setSenhaNova('')
    setSessaoRecuperacao(false)
    setModo('login')
    setSucesso('Senha atualizada com sucesso! Entre com sua nova senha.')

    await supabase.auth.signOut()
  }

  async function sair() {
    pararCamera()

    const { error } = await supabase.auth.signOut()

    if (error) {
      setErro('Não foi possível encerrar a sessão.')
    } else {
      setPerfil(null)
      setUsuario(null)
      setModo('login')
      setPaginaAtiva('inicio')
      setErro('')
      setSucesso('')
      setPacotesTarefa([])
    }
  }

  async function aprovarUsuario(id) {
    const perfilEscolhido = perfisEscolhidos[id] || 'entregador'

    setErro('')
    setSucesso('')
    setEnviando(true)

    const { error } = await supabase.rpc('aprovar_cadastro', {
      p_usuario_id: id,
      p_perfil: perfilEscolhido,
    })

    setEnviando(false)

    if (error) {
      setErro(error.message || 'Não foi possível aprovar o cadastro. Verifique suas permissões.')
      return
    }

    setPerfisEscolhidos((anterior) => {
      const atualizado = { ...anterior }
      delete atualizado[id]
      return atualizado
    })

    setSucesso('Cadastro aprovado com sucesso.')
    await carregarPendentes()
    await carregarUsuarios()
  }

  async function rejeitarUsuario(id, nomeUsuario) {
    const confirmar = window.confirm(
      `Tem certeza que deseja rejeitar o cadastro de ${nomeUsuario}? A conta será excluída permanentemente se não possuir vínculos operacionais.`
    )

    if (!confirmar) return

    setErro('')
    setSucesso('')
    setRejeitandoId(id)

    try {
      const { error } = await supabase.rpc('rejeitar_cadastro', {
        p_usuario_id: id,
      })

      if (error) {
        setErro(error.message || 'Não foi possível rejeitar o cadastro.')
        return
      }

      setPerfisEscolhidos((anterior) => {
        const atualizado = { ...anterior }
        delete atualizado[id]
        return atualizado
      })

      setSucesso('Cadastro rejeitado e conta excluída com sucesso.')
      await carregarPendentes()
      await carregarUsuarios()
    } catch {
      setErro('Ocorreu um erro ao rejeitar o cadastro.')
    } finally {
      setRejeitandoId(null)
    }
  }

  async function salvarCidadeUsuario() {
    if (perfil?.perfil !== 'admin' || !editarCidadeUsuario || salvandoCidadeUsuario) return
    const destino = cidades.find(c => String(c.id) === novaCidadeUsuario)
    if (!destino || String(editarCidadeUsuario.cidade_id) === novaCidadeUsuario) return
    if (!window.confirm('Confirma alterar a cidade de '+editarCidadeUsuario.nome+' para '+destino.nome+'?')) return
    setErro(''); setSucesso(''); setSalvandoCidadeUsuario(true)
    try {
      const {error} = await supabase.rpc('alterar_cidade_entregador', {p_usuario_id:editarCidadeUsuario.id,p_cidade_id:destino.id})
      if (error) {setErro(error.message);return}
      setEditarCidadeUsuario(null);setNovaCidadeUsuario('')
      setSucesso('Cidade do entregador atualizada com sucesso!')
      await carregarUsuarios()
    } catch (e) {setErro(e.message || 'Não foi possível alterar a cidade.')}
    finally {setSalvandoCidadeUsuario(false)}
  }

  async function alterarStatusUsuario(item) {
    const novoStatus = !item.ativo
    const acao = novoStatus ? 'reativar' : 'suspender'

    const confirmar = window.confirm(
      novoStatus
        ? `Deseja reativar a conta de ${item.nome || 'este usuário'}?`
        : `Deseja suspender a conta de ${item.nome || 'este usuário'}? O histórico operacional será mantido.`
    )

    if (!confirmar) return

    setErro('')
    setSucesso('')
    setAlterandoStatusId(item.id)

    try {
      const { error } = await supabase.rpc('alterar_status_usuario', {
        p_usuario_id: item.id,
        p_ativo: novoStatus,
      })

      if (error) {
        setErro(error.message || `Não foi possível ${acao} esta conta.`)
        return
      }

      setSucesso(novoStatus ? 'Conta reativada com sucesso!' : 'Conta suspensa com sucesso!')
      await carregarUsuarios()
    } catch {
      setErro(`Ocorreu um erro ao ${acao} esta conta.`)
    } finally {
      setAlterandoStatusId(null)
    }
  }

  // ADICIONA UM PACOTE À LISTA DA TAREFA
  function adicionarPacoteTarefa() {
    setErro('')
    setSucesso('')

    if (!codigo.trim() || !motivo) {
      setErro('Informe o código de rastreio e o motivo do pacote.')
      return
    }

    if (motivo === 'Erro de triagem - Cidade errada' && (!cidadeDestino || String(perfil.cidade_id) === cidadeDestino || !cidades.some(c => String(c.id) === cidadeDestino))) {
      setErro('Selecione a cidade correta de destino, diferente da sua cidade.')
      return
    }
    if (!Number.isInteger(Number(ocorrencias)) || Number(ocorrencias) < minimoOcorrencias(motivo) || Number(ocorrencias) > 2147483647) {
      setErro(`Informe pelo menos ${minimoOcorrencias(motivo)} ocorrência(s) válida(s) para este pacote.`)
      return
    }

    if (motivo === 'Outro' && !detalhes.trim()) {
      setErro('Explique o motivo da devolução.')
      return
    }

    const codigoNormalizado = codigo.trim()

    const jaExisteNaLista = pacotesTarefa.some(
      (item) => item.codigo_rastreio.toLowerCase() === codigoNormalizado.toLowerCase()
    )

    const jaExisteNoHistorico = devolucoes.some(
      (item) => item.codigo_rastreio.toLowerCase() === codigoNormalizado.toLowerCase()
    )

    if (jaExisteNaLista || jaExisteNoHistorico) {
      setErro('Este código de rastreio já foi adicionado ou já está registrado no sistema.')
      return
    }

    setPacotesTarefa((anterior) => [
      ...anterior,
      {
        codigo_rastreio: codigoNormalizado,
        motivo,
        detalhes_motivo: motivo === 'Outro' ? detalhes.trim() : null,
        quantidade_ocorrencias: Number(ocorrencias),
        cidade_destino_id: motivo === 'Erro de triagem - Cidade errada' ? cidadeDestino : null,
      },
    ])

    setCodigo('')
    setMotivo('')
    setOcorrencias('')
    setCidadeDestino('')
    setDetalhes('')
    setSucesso('Pacote adicionado à tarefa. Você pode incluir outros pacotes.')
  }

  function removerPacoteTarefa(indice) {
    setPacotesTarefa((anterior) => anterior.filter((_, index) => index !== indice))
    setSucesso('Pacote removido da lista.')
    setErro('')
  }

  // CRIA UMA TAREFA COM TODOS OS PACOTES ADICIONADOS
  async function registrarDevolucao(evento) {
    evento.preventDefault()
    setErro('')
    setSucesso('')

    if (!perfil?.cidade_id) {
      setErro('Seu usuário ainda não possui uma cidade vinculada. Solicite ao administrador que configure sua cidade no cadastro.')
      return
    }

    let pacotesParaEnviar = [...pacotesTarefa]

    // Se houver um pacote preenchido no formulário, ele também entra na tarefa.
    if (codigo.trim() || motivo || detalhes.trim() || ocorrencias) {
      if (!codigo.trim() || !motivo) {
        setErro('Complete o código e o motivo do pacote atual ou adicione-o à lista antes de criar a tarefa.')
        return
      }

      if (motivo === 'Erro de triagem - Cidade errada' && (!cidadeDestino || String(perfil.cidade_id) === cidadeDestino || !cidades.some(c => String(c.id) === cidadeDestino))) {
      setErro('Selecione a cidade correta de destino, diferente da sua cidade.')
      return
    }
    if (!Number.isInteger(Number(ocorrencias)) || Number(ocorrencias) < minimoOcorrencias(motivo) || Number(ocorrencias) > 2147483647) {
      setErro(`Informe pelo menos ${minimoOcorrencias(motivo)} ocorrência(s) válida(s) para este pacote.`)
      return
    }

    if (motivo === 'Outro' && !detalhes.trim()) {
        setErro('Explique o motivo da devolução.')
        return
      }

      const codigoNormalizado = codigo.trim()

      const duplicadoNaLista = pacotesParaEnviar.some(
        (item) => item.codigo_rastreio.toLowerCase() === codigoNormalizado.toLowerCase()
      )

      const duplicadoNoHistorico = devolucoes.some(
        (item) => item.codigo_rastreio.toLowerCase() === codigoNormalizado.toLowerCase()
      )

      if (duplicadoNaLista || duplicadoNoHistorico) {
        setErro('Este código de rastreio já foi adicionado ou já está registrado no sistema.')
        return
      }

      pacotesParaEnviar.push({
        codigo_rastreio: codigoNormalizado,
        motivo,
        detalhes_motivo: motivo === 'Outro' ? detalhes.trim() : null,
        quantidade_ocorrencias: Number(ocorrencias),
        cidade_destino_id: motivo === 'Erro de triagem - Cidade errada' ? cidadeDestino : null,
      })
    }

    if (pacotesParaEnviar.length === 0) {
      setErro('Adicione pelo menos um pacote antes de criar a tarefa.')
      return
    }

    const codigos = pacotesParaEnviar.map((item) =>
      item.codigo_rastreio.toLowerCase()
    )

    if (new Set(codigos).size !== codigos.length) {
      setErro('Existem códigos repetidos na lista. Revise os pacotes antes de continuar.')
      return
    }

    const confirmar = window.confirm(
      `Confirma a criação de uma tarefa com ${pacotesParaEnviar.length} pacote(s)?`
    )

    if (!confirmar) return

    setEnviando(true)

    try {
      const { data, error } = await supabase.rpc('criar_tarefa_devolucao', {
        p_pacotes: pacotesParaEnviar,
      })

      if (error) {
        if (error.code === '23505') {
          setErro('Um ou mais códigos de rastreio já estão cadastrados. Confira os pacotes.')
        } else {
          setErro(`Não foi possível criar a tarefa: ${error.message}`)
        }
        return
      }

      setPacotesTarefa([])
      setCodigo('')
      setMotivo('')
    setOcorrencias('')
    setCidadeDestino('')
      setDetalhes('')

      setSucesso(
        `Tarefa criada com sucesso! ${pacotesParaEnviar.length} pacote(s) registrado(s). Identificador: ${String(data).slice(0, 8).toUpperCase()}`
      )

      await carregarDevolucoes()
    } catch (erroRegistro) {
      setErro(`Ocorreu um erro ao criar a tarefa: ${erroRegistro.message || 'Tente novamente.'}`)
    } finally {
      setEnviando(false)
    }
  }

  const nomesCidades = useMemo(
    () => Object.fromEntries(cidades.map((cidade) => [cidade.id, cidade.nome])),
    [cidades]
  )

  const periodoIndicadores = paginaAtiva === 'relatorios' ? periodos.relatorios : periodos.inicio
  const devolucoesPeriodo = useMemo(() => devolucoes.filter((item) => correspondePeriodo(item.criado_em, periodoIndicadores)), [devolucoes, periodoIndicadores])
  const totalDevolucoes = devolucoesPeriodo.length

  const aguardandoRecebimento = devolucoesPeriodo.filter(
    (item) => item.status !== 'recebido'
  ).length

  const recebidas = devolucoesPeriodo.filter(
    (item) => item.status === 'recebido'
  ).length

  const devolucoesFiltradas = useMemo(() => {
    const normalizar = (valor) =>
      String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()

    const termo = normalizar(busca)

    return devolucoes.filter((item) => {
      const codigoItem = normalizar(item.codigo_rastreio)
      const entregador = normalizar(nomesEntregadores[item.entregador_id])
      const cidade = normalizar(nomesCidades[item.cidade_id])
      const motivoItem = normalizar(item.motivo)

      const correspondeBusca =
        !termo ||
        codigoItem.includes(termo) ||
        entregador.includes(termo) ||
        cidade.includes(termo) ||
        motivoItem.includes(termo) ||
        String(item.tarefa_id || '').toLowerCase().includes(termo)

      const correspondeStatus =
        filtroStatus === 'todos' ||
        (filtroStatus === 'pendente' && item.status !== 'recebido') ||
        (filtroStatus === 'recebido' && item.status === 'recebido')

      const correspondeCidade =
        filtroCidade === 'todas' ||
        String(item.cidade_id) === String(filtroCidade)

      const correspondeMotivo =
        filtroMotivo === 'todos' ||
        normalizar(item.motivo) === normalizar(filtroMotivo)

      return (
        correspondeBusca &&
        correspondeStatus &&
        correspondeCidade &&
        correspondeMotivo && correspondePeriodo(item.criado_em, periodos.historico)
      )
    })
  }, [
    devolucoes,
    busca,
    filtroStatus,
    filtroCidade,
    filtroMotivo,
    periodos.historico,
    nomesEntregadores,
    nomesCidades,
  ])

  const devolucoesCentralFiltradas = useMemo(() => {
    const normalizar = (valor) =>
      String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()

    const termo = normalizar(buscaCentral)

    return devolucoes.filter((item) => {
      if (item.status === 'recebido') return false

      const codigoItem = normalizar(item.codigo_rastreio)
      const entregador = normalizar(nomesEntregadores[item.entregador_id])
      const cidade = normalizar(nomesCidades[item.cidade_id])
      const motivoItem = normalizar(item.motivo)

      const correspondeBusca =
        !termo ||
        codigoItem.includes(termo) ||
        entregador.includes(termo) ||
        cidade.includes(termo) ||
        motivoItem.includes(termo) ||
        String(item.tarefa_id || '').toLowerCase().includes(termo)

      const correspondeCidade =
        filtroCidadeCentral === 'todas' ||
        String(item.cidade_id) === String(filtroCidadeCentral)

      const correspondeMotivo =
        filtroMotivoCentral === 'todos' ||
        motivoItem === normalizar(filtroMotivoCentral)

      return correspondeBusca && correspondeCidade && correspondeMotivo && correspondePeriodo(item.criado_em, periodos.central)
    })
  }, [
    devolucoes,
    buscaCentral,
    filtroCidadeCentral,
    filtroMotivoCentral,
    periodos.central,
    nomesEntregadores,
    nomesCidades,
  ])

  const dadosPorCidade = useMemo(() => {
    const contagem = {}

    cidades.forEach((cidade) => {
      contagem[cidade.id] = {
        id: cidade.id,
        nome: cidade.nome,
        total: 0,
        recebidas: 0,
        pendentes: 0,
        percentual: 0,
      }
    })

    devolucoesPeriodo.forEach((item) => {
      const id = item.cidade_id

      if (!contagem[id]) {
        contagem[id] = {
          id: id || 'nao-identificada',
          nome: 'Não identificada',
          total: 0,
          recebidas: 0,
          pendentes: 0,
          percentual: 0,
        }
      }

      contagem[id].total += 1

      if (item.status === 'recebido') {
        contagem[id].recebidas += 1
      } else {
        contagem[id].pendentes += 1
      }
    })

    return Object.values(contagem)
      .map((item) => ({
        ...item,
        percentual:
          item.total > 0
            ? Math.round((item.recebidas / item.total) * 100)
            : 0,
      }))
      .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome))
  }, [devolucoesPeriodo, cidades])

  const dadosPorMotivo = useMemo(() => {
    const contagem = {}

    devolucoesPeriodo.forEach((item) => {
      const motivoItem = item.motivo || 'Não informado'
      contagem[motivoItem] = (contagem[motivoItem] || 0) + 1
    })

    return Object.entries(contagem).sort((a, b) => b[1] - a[1])
  }, [devolucoesPeriodo])

  if (carregando) {
    return (
      <main className="app">
        <p>Carregando aplicativo...</p>
      </main>
    )
  }

  if (sessaoRecuperacao) {
    return (
      <main className="app">
        <header className="topbar">
          <div className="brand">
            <img className="brand-logo" src="/logo-pmello.png" alt="P. MELLO Transportes" />
            <div>
              <h1>P. MELLO</h1>
              <span>TRANSPORTES</span>
            </div>
          </div>
          <span className="status">REDEFINIR SENHA</span>
        </header>

        <section className="welcome">
          <span className="eyebrow">CONTROLE DE DEVOLUÇÕES</span>
          <h2>Crie uma nova senha.</h2>
          <p>Escolha uma senha segura com pelo menos 8 caracteres.</p>
        </section>

        <section className="login-panel">
          <h3>Nova senha</h3>
          <form onSubmit={atualizarSenha}>
            <label htmlFor="senhaNova">Nova senha</label>
            <input
              id="senhaNova"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={senhaNova}
              onChange={(e) => setSenhaNova(e.target.value)}
              required
            />

            {erro && <p className="error-message">{erro}</p>}
            {sucesso && <p className="success-message">{sucesso}</p>}

            <button className="login-button" disabled={enviando}>
              {enviando ? 'Salvando...' : 'Salvar nova senha'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  if (usuario && !perfil) {
    return (
      <main className="app">
        <header className="topbar">
          <div className="brand">
            <img className="brand-logo" src="/logo-pmello.png" alt="P. MELLO Transportes" />
            <div>
              <h1>P. MELLO</h1>
              <span>TRANSPORTES</span>
            </div>
          </div>
          <button className="logout" onClick={sair}>Sair</button>
        </header>

        <section className="welcome">
          <span className="eyebrow">CONTROLE DE ACESSO</span>
          <h2>{contaSuspensa ? 'Acesso suspenso.' : 'Aguardando aprovação.'}</h2>
          <p>
            {contaSuspensa
              ? 'Sua conta está temporariamente sem acesso à operação. Entre em contato com o administrador da P. MELLO Transportes.'
              : 'Sua conta ainda não tem acesso à operação. Aguarde a liberação da equipe responsável.'}
          </p>

          {erro && <p className="error-message">{erro}</p>}

          <button
            className="login-button"
            onClick={() => carregarPerfil({ user: usuario })}
          >
            Verificar meu acesso novamente
          </button>
        </section>
      </main>
    )
  }

  if (usuario && perfil) {
    const nomePerfil =
      perfil.perfil === 'admin'
        ? 'Administrador'
        : perfil.perfil === 'base'
          ? 'Equipe da base'
          : 'Entregador'

    const podeRegistrar = perfil.perfil === 'entregador'
    const podeConferir = ['base', 'admin'].includes(perfil.perfil)
    const ehAdmin = perfil.perfil === 'admin'

    const menu = [
      { id: 'inicio', titulo: 'Visão geral', icone: '⌂' },
      ...(podeRegistrar
        ? [{ id: 'registrar', titulo: 'Criar tarefa de devolução', icone: '+' }]
        : []),
      ...(podeConferir
        ? [
            { id: 'central', titulo: 'Central de devoluções', icone: '▤' },
            { id: 'usuarios', titulo: 'Gestão de usuários', icone: '♙' },
          ]
        : []),
      { id: 'historico', titulo: 'Histórico de devoluções', icone: '◷' },
      ...(ehAdmin
        ? [
            { id: 'relatorios', titulo: 'Relatórios e indicadores', icone: '▥' },
            { id: 'configuracoes', titulo: 'Configurações', icone: '⚙' },
          ]
        : []),
    ]

    const paginaPermitida = menu.some((item) => item.id === paginaAtiva)
    const paginaAtual = paginaPermitida ? paginaAtiva : 'inicio'

    const tituloPagina =
      menu.find((item) => item.id === paginaAtual)?.titulo || 'Visão geral'

    const listaHistorico = devolucoesFiltradas
    const listaCentral = devolucoesCentralFiltradas

    const listaExibida =
      paginaAtual === 'central' ? listaCentral : listaHistorico

    const cidadeDoEntregador = cidades.find(
      (cidade) => String(cidade.id) === String(perfil.cidade_id)
    )

    return (
      <main className="dashboard">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <img className="brand-logo" src="/logo-pmello.png" alt="P. MELLO Transportes" />
            <div>
              <h1>P. MELLO</h1>
              <span>TRANSPORTES</span>
            </div>
          </div>

          <div className="sidebar-user">
            <div className="user-avatar">
              {(perfil.nome || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{perfil.nome}</strong>
              <small>{nomePerfil}</small>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Navegação principal">
            <span className="nav-caption">MENU PRINCIPAL</span>

            {menu.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`menu-button ${paginaAtual === item.id ? 'active' : ''}`}
                onClick={() => {
                  pararCamera()
                  setPaginaAtiva(item.id)
                  setErro('')
                  setSucesso('')
                }}
              >
                <span className="menu-icon">{item.icone}</span>
                {item.titulo}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-status">
              <span className="status-dot" />
              Sistema operacional
            </div>
            <button className="sidebar-logout" onClick={sair} type="button">
              Sair da conta
            </button>
          </div>
        </aside>

        <section className="dashboard-main">
          <header className="dashboard-topbar">
            <div>
              <span className="eyebrow">P. MELLO TRANSPORTES</span>
              <h2>{tituloPagina}</h2>
            </div>
            <div className="topbar-user">
              <span>{perfil.nome}</span>
              <div className="user-avatar small">
                {(perfil.nome || 'U').charAt(0).toUpperCase()}
              </div>
            </div>
          </header>

          <div className="dashboard-content">
            {erro && <p className="error-message">{erro}</p>}
            {sucesso && <p className="success-message">{sucesso}</p>}

            {paginaAtual === 'inicio' && (
              <>
                <section className="dashboard-heading">
                  <div>
                    <span className="eyebrow">
                      {ehAdmin
                        ? 'PAINEL DE GESTÃO'
                        : podeConferir
                          ? 'PAINEL DA BASE'
                          : 'PAINEL DO ENTREGADOR'}
                    </span>
                    <h3>Olá, {perfil.nome}!</h3>
                    <p>
                      {ehAdmin
                        ? 'Acompanhe os indicadores e a movimentação geral das devoluções.'
                        : podeConferir
                          ? 'Acompanhe os pacotes que aguardam conferência física.'
                          : 'Acompanhe suas devoluções registradas e seus respectivos status.'}
                    </p>
                  </div>

                  <button
                    className="refresh-button"
                    type="button"
                    disabled={atualizando}
                    onClick={atualizarDados}
                  >
                    {atualizando ? 'Atualizando...' : '↻ Atualizar dados'}
                  </button>
                </section>

                <section className="content-panel">
                  <FiltroPeriodo periodo={periodos.inicio} onChange={(periodo) => alterarPeriodo('inicio', periodo)} />
                </section>

                <section className="dashboard-cards">
                  <article className="metric-card">
                    <span className="metric-label">Total de devoluções</span>
                    <strong>{totalDevolucoes}</strong>
                    <small>Registros disponíveis no seu perfil</small>
                  </article>

                  <article className="metric-card warning">
                    <span className="metric-label">Aguardando recebimento</span>
                    <strong>{aguardandoRecebimento}</strong>
                    <small>Pendentes de conferência pela base</small>
                  </article>

                  <article className="metric-card success">
                    <span className="metric-label">Recebidas pela base</span>
                    <strong>{recebidas}</strong>
                    <small>Recebimento físico confirmado</small>
                  </article>

                  {podeConferir && (
                    <article className="metric-card">
                      <span className="metric-label">Cadastros pendentes</span>
                      <strong>{pendentes.length}</strong>
                      <small>Aguardando aprovação de acesso</small>
                    </article>
                  )}
                </section>

                {ehAdmin && (
                  <section className="content-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Distribuição por cidade</h3>
                        <p>Volume, recebimentos e pendências de cada cidade.</p>
                      </div>
                    </div>
                    <DistribuicaoCidades dados={dadosPorCidade} />
                  </section>
                )}

                <section className="content-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Movimentações recentes</h3>
                      <p>Últimas devoluções registradas no sistema.</p>
                    </div>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => setPaginaAtiva('historico')}
                    >
                      Ver histórico
                    </button>
                  </div>

                  {devolucoesPeriodo.length === 0 ? (
                    <p className="notice">Nenhuma devolução encontrada até o momento.</p>
                  ) : (
                    devolucoesPeriodo.slice(0, 5).map((item) => (
                      <article className="return-row" key={item.id}>
                        <div className="return-main">
                          <strong>{item.codigo_rastreio}</strong>
                          <span>
                            {nomesCidades[item.cidade_id] || 'Cidade não identificada'}
                            {' · '}
                            {item.motivo} — Ocorrências: {item.quantidade_ocorrencias ?? 'Não informada'}{item.cidade_destino_id && ` — Destino: ${cidades.find(c => String(c.id) === String(item.cidade_destino_id))?.nome || item.cidade_destino_id}`}
                          </span>
                          {item.tarefa_id && (
                            <small>
                              Tarefa: {String(item.tarefa_id).slice(0, 8).toUpperCase()}
                            </small>
                          )}
                        </div>
                        <span className={`return-status ${item.status === 'recebido' ? 'received' : 'pending'}`}>
                          {item.status === 'recebido' ? 'Recebido' : 'Pendente'}
                        </span>
                      </article>
                    ))
                  )}
                </section>

                {podeConferir && (
                  <section className="content-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Solicitações de acesso</h3>
                        <p>Cadastros que aguardam aprovação da equipe responsável.</p>
                      </div>
                      <span className="count-pill">{pendentes.length} pendente(s)</span>
                    </div>

                    {pendentes.length === 0 ? (
                      <p className="notice">Nenhum cadastro pendente.</p>
                    ) : (
                      pendentes.map((item) => (
                        <article className="action-card" key={item.id}>
                          <span className="action-icon">?</span>
                          <span className="action-text">
                            <strong>{item.nome}</strong>
                            <small>{item.email}</small>
                            <small>Solicitado em: {formatarData(item.criado_em)}</small>
                            <label htmlFor={`perfil-${item.id}`}>Perfil para liberar</label>
                            <select
                              id={`perfil-${item.id}`}
                              value={perfisEscolhidos[item.id] || 'entregador'}
                              onChange={(e) =>
                                setPerfisEscolhidos((anterior) => ({
                                  ...anterior,
                                  [item.id]: e.target.value,
                                }))
                              }
                            >
                              <option value="entregador">Entregador</option>
                              <option value="base">Equipe da base</option>
                            </select>
                            <button
                              className="login-button"
                              disabled={enviando || rejeitandoId !== null}
                              onClick={() => aprovarUsuario(item.id)}
                              type="button"
                            >
                              {enviando ? 'Aprovando...' : 'Aprovar acesso'}
                            </button>
                            <button
                              className="logout"
                              style={{
                                width: '100%',
                                marginTop: '8px',
                                borderColor: '#dc5555',
                                color: '#ff7777',
                              }}
                              disabled={enviando || rejeitandoId !== null}
                              onClick={() => rejeitarUsuario(item.id, item.nome)}
                              type="button"
                            >
                              {rejeitandoId === item.id ? 'Rejeitando...' : 'Rejeitar cadastro'}
                            </button>
                          </span>
                        </article>
                      ))
                    )}
                  </section>
                )}
              </>
            )}

            {paginaAtual === 'registrar' && podeRegistrar && (
              <section className="content-panel form-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Criar tarefa de devolução</h3>
                    <p>
                      Adicione todos os pacotes que serão entregues à base em uma única tarefa.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    background: '#202020',
                    border: '1px solid #383838',
                    borderRadius: '12px',
                    padding: '15px',
                    marginBottom: '20px',
                  }}
                >
                  <small style={{ color: '#aaa' }}>Cidade vinculada ao seu cadastro</small>
                  <strong style={{ display: 'block', color: '#ffd400', marginTop: '5px' }}>
                    {cidadeDoEntregador?.nome || 'Cidade não vinculada'}
                  </strong>
                  {!perfil.cidade_id && (
                    <p className="error-message">
                      Seu cadastro ainda não possui cidade vinculada. Peça ao administrador para configurar seu perfil.
                    </p>
                  )}
                </div>

                <form onSubmit={registrarDevolucao}>
                  <label htmlFor="codigo">Código de rastreio</label>
                  <input
                    id="codigo"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    placeholder="Digite ou escaneie o código"
                    autoComplete="off"
                  />

                  <button
                    type="button"
                    className="refresh-button"
                    onClick={cameraAtiva ? pararCamera : iniciarCamera}
                    disabled={iniciandoCameraRef.current}
                    style={{
                      width: '100%',
                      marginTop: '10px',
                      marginBottom: '15px',
                    }}
                  >
                    {cameraAtiva
                      ? '✕ Fechar câmera'
                      : iniciandoCameraRef.current
                        ? 'Solicitando acesso à câmera...'
                        : '▣ Ler código pela câmera'}
                  </button>

                  <div
                    style={{
                      display: cameraAtiva ? 'block' : 'none',
                      width: '100%',
                      marginBottom: '18px',
                      background: '#000',
                      borderRadius: '12px',
                      overflow: 'hidden',
                    }}
                  >
                    <video
                      ref={videoRef}
                      muted
                      playsInline
                      autoPlay
                      style={{
                        width: '100%',
                        maxHeight: '320px',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                    <p
                      style={{
                        color: '#ffd400',
                        textAlign: 'center',
                        padding: '10px',
                        margin: 0,
                        fontSize: '13px',
                      }}
                    >
                      Aponte a câmera para o código de barras ou QR Code do pacote.
                    </p>
                  </div>

                  <label htmlFor="motivo">Motivo da devolução</label>
                  <select
                    id="motivo"
                    value={motivo}
                    onChange={(e) => { setMotivo(e.target.value); setOcorrencias(''); setCidadeDestino('') }}
                  >
                    <option value="">Selecione o motivo</option>
                    {motivos.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>

                  {motivo === 'Erro de triagem - Cidade errada' && (
                    <>
                      <label htmlFor="cidadeDestino">Cidade correta de destino</label>
                      <select id="cidadeDestino" value={cidadeDestino} onChange={e => setCidadeDestino(e.target.value)}>
                        <option value="">Selecione a cidade</option>
                        {cidades.filter(c => String(c.id) !== String(perfil.cidade_id)).map(c => <option key={c.id} value={String(c.id)}>{c.nome}</option>)}
                      </select>
                    </>
                  )}
                  <label>Quantidade de ocorrências</label>
                  <div role="group" aria-label="Quantidade de ocorrências" style={{display:'flex',gap:12,margin:'8px 0'}}>
                    {[1,2,3].map(n => <button key={n} type="button" aria-pressed={Number(ocorrencias) === n} onClick={() => setOcorrencias(String(n))} style={{flex:1,padding:12,borderRadius:10,border:'1px solid #555',background:Number(ocorrencias)===n?'#ffd400':'#242424',color:Number(ocorrencias)===n?'#111':'#fff'}}>{n}ª</button>)}
                  </div>
                  {motivo && <div style={{display:'flex',gap:8,margin:'12px 0'}}>{Array.from({length:minimoOcorrencias(motivo)},(_,i) => <span key={i} style={{flex:1,height:7,borderRadius:8,background:Number(ocorrencias)>i?'#ffd400':'#444'}} />)}</div>}
                  {motivo === 'Erro de triagem - Cidade errada' && <div style={{background:'#252525',padding:14,borderRadius:10,margin:'12px 0'}}><small>Encaminhamento incorreto</small><div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',marginTop:8}}><span>Cidade que recebeu<br/><strong>{cidades.find(c => String(c.id)===String(perfil.cidade_id))?.nome || 'Não informada'}</strong></span><strong style={{color:'#ffd400'}}>→</strong><span>Destino correto<br/><strong style={{color:'#ffd400'}}>{cidades.find(c => String(c.id)===cidadeDestino)?.nome || 'Selecione a cidade'}</strong></span></div></div>}
                  {motivo && <p role="status" style={{color:Number(ocorrencias)>=minimoOcorrencias(motivo)&&(motivo!=='Erro de triagem - Cidade errada'||cidadeDestino)?'#22c55e':'#ffd400'}}>{Number(ocorrencias)<minimoOcorrencias(motivo)?(ocorrencias||0)+' de '+minimoOcorrencias(motivo)+' ocorrências — devolução não permitida':motivo==='Erro de triagem - Cidade errada'&&!cidadeDestino?'Informe a cidade correta.':'✓ Pacote apto para devolução.'}</p>}
                  {motivo === 'Outro' && (
                    <>
                      <label htmlFor="detalhes">Descreva o motivo</label>
                      <textarea
                        id="detalhes"
                        value={detalhes}
                        onChange={(e) => setDetalhes(e.target.value)}
                        placeholder="Explique o motivo da devolução"
                      />
                    </>
                  )}

                  <button
                    type="button"
                    className="refresh-button"
                    onClick={adicionarPacoteTarefa}
                    disabled={enviando || !codigo.trim() || !motivo || Number(ocorrencias) < minimoOcorrencias(motivo) || (motivo === 'Erro de triagem - Cidade errada' && !cidadeDestino)}
                    style={{ width: '100%', marginTop: '12px' }}
                  >
                    + Adicionar pacote à tarefa
                  </button>

                  <section
                    style={{
                      marginTop: '25px',
                      padding: '16px',
                      border: '1px solid #383838',
                      borderRadius: '12px',
                      background: '#171717',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                        marginBottom: '15px',
                      }}
                    >
                      <strong>Pacotes adicionados</strong>
                      <span className="count-pill">
                        {pacotesTarefa.length} pacote(s)
                      </span>
                    </div>

                    {pacotesTarefa.length === 0 ? (
                      <p className="notice">
                        Nenhum pacote adicionado. Informe o código e o motivo acima.
                      </p>
                    ) : (
                      pacotesTarefa.map((item, index) => (
                        <article
                          key={`${item.codigo_rastreio}-${index}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px',
                            marginBottom: '10px',
                            background: '#252525',
                            borderRadius: '9px',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', overflowWrap: 'anywhere' }}>
                              {item.codigo_rastreio}
                            </strong>
                            <small style={{ color: '#aaa' }}>{item.motivo} — {item.quantidade_ocorrencias} ocorrência(s){item.cidade_destino_id && ` — Destino: ${cidades.find(c => String(c.id) === String(item.cidade_destino_id))?.nome || item.cidade_destino_id}`}</small>
                            {item.detalhes_motivo && (
                              <small style={{ display: 'block', color: '#aaa' }}>
                                {item.detalhes_motivo}
                              </small>
                            )}
                          </div>
                          <button
                            type="button"
                            className="logout"
                            onClick={() => removerPacoteTarefa(index)}
                            disabled={enviando}
                            style={{
                              color: '#ff7777',
                              borderColor: '#dc5555',
                              flexShrink: 0,
                            }}
                          >
                            Remover
                          </button>
                        </article>
                      ))
                    )}
                  </section>

                  <button
                    className="login-button"
                    type="submit"
                    disabled={enviando || !perfil.cidade_id || pacotesTarefa.length === 0 && !codigo.trim()}
                    style={{ marginTop: '18px' }}
                  >
                    {enviando
                      ? 'Criando tarefa...'
                      : `Criar tarefa (${pacotesTarefa.length + (codigo.trim() ? 1 : 0)} pacote(s))`}
                  </button>
                </form>
              </section>
            )}

            {(paginaAtual === 'central' || paginaAtual === 'historico') && (
              <section className="content-panel">
                <div className="panel-heading">
                  <div>
                    <h3>
                      {paginaAtual === 'central'
                        ? 'Devoluções aguardando conferência'
                        : 'Histórico de devoluções'}
                    </h3>
                    <p>{listaExibida.length} registro(s) encontrado(s).</p>
                  </div>

                  <button
                    className="refresh-button"
                    type="button"
                    disabled={atualizando}
                    onClick={atualizarDados}
                  >
                    {atualizando ? 'Atualizando...' : '↻ Atualizar'}
                  </button>
                </div>

                <div className="history-filters">
                  <input
                    type="search"
                    placeholder="Pesquisar código, tarefa, entregador, cidade ou motivo..."
                    value={paginaAtual === 'central' ? buscaCentral : busca}
                    onChange={(e) =>
                      paginaAtual === 'central'
                        ? setBuscaCentral(e.target.value)
                        : setBusca(e.target.value)
                    }
                  />

                  {paginaAtual === 'historico' && (
                    <select
                      value={filtroStatus}
                      onChange={(e) => setFiltroStatus(e.target.value)}
                    >
                      <option value="todos">Todos os status</option>
                      <option value="pendente">Aguardando recebimento</option>
                      <option value="recebido">Recebidos</option>
                    </select>
                  )}

                  <select
                    value={
                      paginaAtual === 'central'
                        ? filtroCidadeCentral
                        : filtroCidade
                    }
                    onChange={(e) =>
                      paginaAtual === 'central'
                        ? setFiltroCidadeCentral(e.target.value)
                        : setFiltroCidade(e.target.value)
                    }
                  >
                    <option value="todas">Todas as cidades</option>
                    {cidades.map((cidade) => (
                      <option key={cidade.id} value={cidade.id}>
                        {cidade.nome}
                      </option>
                    ))}
                  </select>

                  <select
                    value={
                      paginaAtual === 'central'
                        ? filtroMotivoCentral
                        : filtroMotivo
                    }
                    onChange={(e) =>
                      paginaAtual === 'central'
                        ? setFiltroMotivoCentral(e.target.value)
                        : setFiltroMotivo(e.target.value)
                    }
                  >
                    <option value="todos">Todos os motivos</option>
                    {motivos.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <FiltroPeriodo periodo={periodos[paginaAtual]} onChange={(periodo) => alterarPeriodo(paginaAtual, periodo)} />

                {listaExibida.length === 0 ? (
                  <p className="notice">
                    Nenhuma devolução encontrada com os filtros selecionados.
                  </p>
                ) : (
                  listaExibida.map((item) => (
                    <article className="return-detail-card" key={item.id}>
                      <div className="return-detail-heading">
                        <strong>{item.codigo_rastreio}</strong>
                        <span className={`return-status ${item.status === 'recebido' ? 'received' : 'pending'}`}>
                          {item.status === 'recebido'
                            ? 'Recebido pela base'
                            : 'Aguardando recebimento'}
                        </span>
                      </div>

                      {item.tarefa_id && (
                        <div
                          style={{
                            background: '#292929',
                            borderRadius: '8px',
                            padding: '9px 12px',
                            marginBottom: '12px',
                          }}
                        >
                          <small style={{ color: '#aaa' }}>Tarefa vinculada</small>
                          <strong
                            style={{
                              display: 'block',
                              color: '#ffd400',
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {String(item.tarefa_id).slice(0, 8).toUpperCase()}
                          </strong>
                        </div>
                      )}

                      <div className="return-detail-grid">
                        <span>
                          <small>Entregador</small>
                          {nomesEntregadores[item.entregador_id] || 'Nome não identificado'}
                        </span>
                        <span>
                          <small>Cidade</small>
                          {nomesCidades[item.cidade_id] || 'Não identificada'}
                        </span>
                        <span>
                          <small>Motivo</small>
                          {item.motivo} — Ocorrências: {item.quantidade_ocorrencias ?? 'Não informada'}{item.cidade_destino_id && ` — Destino: ${cidades.find(c => String(c.id) === String(item.cidade_destino_id))?.nome || item.cidade_destino_id}`}
                        </span>
                        <span>
                          <small>Registrado em</small>
                          {formatarData(item.criado_em)}
                        </span>
                      </div>

                      {item.detalhes_motivo && (
                        <p className="notice">Detalhes: {item.detalhes_motivo}</p>
                      )}

                      {item.status !== 'recebido' && podeConferir && (
                        <button
                          className="login-button"
                          type="button"
                          disabled={recebendoId !== null}
                          onClick={() => confirmarRecebimento(item.id)}
                        >
                          {recebendoId === item.id
                            ? 'Confirmando...'
                            : 'Confirmar recebimento físico'}
                        </button>
                      )}

                      {item.status === 'recebido' && (
                        <small className="received-date">
                          Recebido em: {formatarData(item.recebido_em)}
                        </small>
                      )}
                    </article>
                  ))
                )}
              </section>
            )}

            {paginaAtual === 'relatorios' && ehAdmin && (
              <>
                <section className="dashboard-heading">
                  <div>
                    <span className="eyebrow">ACOMPANHAMENTO</span>
                    <h3>Relatórios e indicadores</h3>
                    <p>Análise dos registros disponíveis no sistema.</p>
                  </div>

                  <button
                    className="refresh-button"
                    type="button"
                    disabled={atualizando}
                    onClick={atualizarDados}
                  >
                    {atualizando ? 'Atualizando...' : '↻ Atualizar dados'}
                  </button>
                </section>

                <section className="content-panel">
                  <FiltroPeriodo periodo={periodos.relatorios} onChange={(periodo) => alterarPeriodo('relatorios', periodo)} />
                </section>

                <section className="dashboard-cards">
                  <article className="metric-card">
                    <span className="metric-label">Registros no histórico</span>
                    <strong>{totalDevolucoes}</strong>
                    <small>Até 200 registros mais recentes</small>
                  </article>
                  <article className="metric-card warning">
                    <span className="metric-label">Pendentes</span>
                    <strong>{aguardandoRecebimento}</strong>
                    <small>Aguardando confirmação da base</small>
                  </article>
                  <article className="metric-card success">
                    <span className="metric-label">Concluídas</span>
                    <strong>{recebidas}</strong>
                    <small>Recebimento confirmado</small>
                  </article>
                </section>

                <section className="content-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Devoluções por cidade</h3>
                      <p>Comparativo de recebimentos e pendências por localidade.</p>
                    </div>
                  </div>
                  <DistribuicaoCidades dados={dadosPorCidade} />
                </section>

                <section className="content-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Devoluções por motivo</h3>
                      <p>Distribuição dos principais motivos registrados pela equipe.</p>
                    </div>
                  </div>
                  <DistribuicaoMotivos dados={dadosPorMotivo} />
                </section>

                <section className="content-panel">
                  <h3>Limite dos indicadores</h3>
                  <p className="notice">
                    Os relatórios são calculados com base nos registros que o sistema
                    disponibiliza para seu perfil, limitados aos 200 registros mais
                    recentes. Eles não representam volume total da operação fora do aplicativo.
                  </p>
                </section>
              </>
            )}

            {paginaAtual === 'usuarios' && podeConferir && (() => {
              const idsPendentes = new Set(pendentes.map((item) => item.id))
              const ativos = usuarios.filter((item) => item.ativo && !idsPendentes.has(item.id)).length
              const suspensos = usuarios.filter((item) => !item.ativo && !idsPendentes.has(item.id)).length

              const normalizarUsuario = (valor) =>
                String(valor ?? '')
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .trim()
                  .toLowerCase()

              const nomeCidadeUsuario = item => cidades.find(c => String(c.id) === String(item.cidade_id))?.nome || 'Não informada'
              const usuariosFiltrados = usuarios.filter((item) => {
                const termo = normalizarUsuario(buscaUsuario)

                const correspondeBusca =
                  !termo ||
                  normalizarUsuario(item.nome).includes(termo) ||
                  normalizarUsuario(item.id).includes(termo) || normalizarUsuario(nomeCidadeUsuario(item)).includes(termo)

                const correspondePerfil =
                  filtroPerfilUsuario === 'todos' ||
                  item.perfil === filtroPerfilUsuario

                const situacao = idsPendentes.has(item.id)
                  ? 'pendente'
                  : item.ativo
                    ? 'ativo'
                    : 'suspenso'

                const correspondeSituacao =
                  filtroSituacaoUsuario === 'todos' ||
                  situacao === filtroSituacaoUsuario

                const dataCadastro = new Date(item.criado_em)
                const dataValida = item.criado_em && !Number.isNaN(dataCadastro.getTime())
                const diaCadastro = dataValida
                  ? [dataCadastro.getFullYear(), String(dataCadastro.getMonth() + 1).padStart(2, '0'), String(dataCadastro.getDate()).padStart(2, '0')].join('-')
                  : ''
                const correspondeData =
                  (!dataInicialUsuario && !dataFinalUsuario) ||
                  (diaCadastro &&
                    (!dataInicialUsuario || diaCadastro >= dataInicialUsuario) &&
                    (!dataFinalUsuario || diaCadastro <= dataFinalUsuario))

                return correspondeBusca && correspondePerfil && correspondeSituacao && correspondeData && (filtroCidadeUsuario === 'todas' || String(item.cidade_id) === filtroCidadeUsuario)
              }).sort((a,b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'))
              const totalPaginasUsuarios = Math.max(1, Math.ceil(usuariosFiltrados.length / 15))
              const paginaVisivelUsuarios = Math.min(paginaUsuarios, totalPaginasUsuarios)

              return (
                <>
                  <section className="dashboard-heading">
                    <div>
                      <span className="eyebrow">CONTROLE DE ACESSOS</span>
                      <h3>Gestão de usuários</h3>
                      <p>Consulte solicitações, perfis e situação das contas da operação.</p>
                    </div>
                    <button
                      className="refresh-button"
                      type="button"
                      disabled={atualizando}
                      onClick={async () => {
                        setAtualizando(true)
                        await carregarPendentes()
                        await carregarUsuarios()
                        setAtualizando(false)
                      }}
                    >
                      {atualizando ? 'Atualizando...' : '↻ Atualizar'}
                    </button>
                  </section>

                  <section className="dashboard-cards">
                    <article className="metric-card success">
                      <span className="metric-label">Usuários ativos</span>
                      <strong>{ativos}</strong>
                      <small>Contas liberadas para acessar</small>
                    </article>
                    <article className="metric-card warning">
                      <span className="metric-label">Cadastros pendentes</span>
                      <strong>{pendentes.length}</strong>
                      <small>Aguardando análise da equipe</small>
                    </article>
                    <article className="metric-card">
                      <span className="metric-label">Usuários suspensos</span>
                      <strong>{suspensos}</strong>
                      <small>Contas sem acesso ativo</small>
                    </article>
                  </section>

                  <section className="content-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Solicitações de acesso</h3>
                        <p>A base e o administrador podem aprovar ou rejeitar novos cadastros.</p>
                      </div>
                    </div>

                    {pendentes.length === 0 ? (
                      <p className="notice">Nenhum cadastro pendente.</p>
                    ) : (
                      pendentes.map((item) => (
                        <article className="action-card" key={item.id}>
                          <span className="action-icon">?</span>
                          <span className="action-text">
                            <strong>{item.nome}</strong>
                            <small>{item.email}</small>
                            <small>Solicitado em: {formatarData(item.criado_em)}</small>
                            <label htmlFor={`perfil-usuario-${item.id}`}>Perfil para liberar</label>
                            <select
                              id={`perfil-usuario-${item.id}`}
                              value={perfisEscolhidos[item.id] || 'entregador'}
                              onChange={(e) =>
                                setPerfisEscolhidos((anterior) => ({
                                  ...anterior,
                                  [item.id]: e.target.value,
                                }))
                              }
                            >
                              <option value="entregador">Entregador</option>
                              <option value="base">Equipe da base</option>
                            </select>
                            <button
                              className="login-button"
                              disabled={enviando || rejeitandoId !== null}
                              onClick={() => aprovarUsuario(item.id)}
                              type="button"
                            >
                              {enviando ? 'Aprovando...' : 'Aprovar acesso'}
                            </button>
                            <button
                              className="logout"
                              style={{
                                width: '100%',
                                marginTop: '8px',
                                borderColor: '#dc5555',
                                color: '#ff7777',
                              }}
                              disabled={enviando || rejeitandoId !== null}
                              onClick={() => rejeitarUsuario(item.id, item.nome)}
                              type="button"
                            >
                              {rejeitandoId === item.id ? 'Rejeitando...' : 'Rejeitar cadastro'}
                            </button>
                          </span>
                        </article>
                      ))
                    )}
                  </section>

                  <section className="content-panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Usuários cadastrados</h3>
                        <p>Lista de contas e respectivos níveis de acesso.</p>
                      </div>
                      <span className="notice">{usuariosFiltrados.length} registro(s)</span>
                    </div>

                    <div className="filters" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px', marginBottom: '18px', alignItems: 'end' }}>
                      <input
                        type="search"
                        style={{ gridColumn: '1 / -1', width: '100%', minWidth: 0, boxSizing: 'border-box' }}
                        aria-label="Buscar usuário"
                        placeholder="Buscar por nome, cidade ou ID"
                        value={buscaUsuario}
                        onChange={(e) => setBuscaUsuario(e.target.value)}
                      />

                      <select aria-label="Filtrar por cidade" value={filtroCidadeUsuario} onChange={e => {setFiltroCidadeUsuario(e.target.value);setPaginaUsuarios(1)}}>
                        <option value="todas">Todas as cidades</option>
                        {cidades.map(c => <option key={c.id} value={String(c.id)}>{c.nome}</option>)}
                      </select>
                      <select
                        aria-label="Filtrar por perfil"
                        value={filtroPerfilUsuario}
                        onChange={(e) => {setFiltroPerfilUsuario(e.target.value);setPaginaUsuarios(1)}}
                      >
                        <option value="todos">Todos os perfis</option>
                        <option value="admin">Administrador</option>
                        <option value="base">Equipe da base</option>
                        <option value="entregador">Entregador</option>
                      </select>

                      <select
                        aria-label="Filtrar por situação"
                        value={filtroSituacaoUsuario}
                        onChange={(e) => {setFiltroSituacaoUsuario(e.target.value);setPaginaUsuarios(1)}}
                      >
                        <option value="todos">Todas as situações</option>
                        <option value="ativo">Ativos</option>
                        <option value="pendente">Pendentes</option>
                        <option value="suspenso">Suspensos</option>
                      </select>

                      <label style={{ display: 'grid', gap: '6px', textAlign: 'left' }}>
                        Data inicial
                        <input type="date" aria-label="Data inicial de cadastro"
                          value={dataInicialUsuario} max={dataFinalUsuario || undefined}
                          onChange={(e) => setDataInicialUsuario(e.target.value)}
                          style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', minHeight: '46px', padding: '10px 14px', border: '1px solid #41454b', borderRadius: '10px', background: '#15191d', color: '#f5f5f5', colorScheme: 'dark' }}
                        />
                      </label>
                      <label style={{ display: 'grid', gap: '6px', textAlign: 'left' }}>
                        Data final
                        <input type="date" aria-label="Data final de cadastro"
                          value={dataFinalUsuario} min={dataInicialUsuario || undefined}
                          onChange={(e) => setDataFinalUsuario(e.target.value)}
                          style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', minHeight: '46px', padding: '10px 14px', border: '1px solid #41454b', borderRadius: '10px', background: '#15191d', color: '#f5f5f5', colorScheme: 'dark' }}
                        />
                      </label>
                      <button type="button" className="refresh-button" style={{ gridColumn: '1 / -1', justifySelf: 'end' }}
                        onClick={() => {
                          setBuscaUsuario('')
                          setFiltroCidadeUsuario('todas')
                          setPaginaUsuarios(1)
                          setFiltroPerfilUsuario('todos')
                          setFiltroSituacaoUsuario('todos')
                          setDataInicialUsuario('')
                          setDataFinalUsuario('')
                        }}>
                        Limpar filtros
                      </button>
                      {dataInicialUsuario && dataFinalUsuario && dataInicialUsuario > dataFinalUsuario && (
                        <p className="error-message" style={{ gridColumn: '1 / -1' }}>A data inicial deve ser anterior ou igual à data final.</p>
                      )}
                    </div>

                    {ehAdmin && editarCidadeUsuario && <section style={{background:'#252a30',padding:18,borderRadius:12,marginBottom:16,border:'1px solid #555'}}>
                      <h3>Alterar cidade do entregador</h3>
                      <p><strong>{editarCidadeUsuario.nome}</strong></p>
                      <p>Cidade atual: {nomeCidadeUsuario(editarCidadeUsuario)}</p>
                      <label htmlFor="novaCidadeUsuario">Nova cidade</label>
                      <select id="novaCidadeUsuario" value={novaCidadeUsuario} disabled={salvandoCidadeUsuario} onChange={e => setNovaCidadeUsuario(e.target.value)}>
                        <option value="">Selecione a cidade</option>
                        {cidades.filter(c => String(c.id) !== String(editarCidadeUsuario.cidade_id)).map(c => <option key={c.id} value={String(c.id)}>{c.nome}</option>)}
                      </select>
                      {novaCidadeUsuario && <p style={{color:'#ffd400'}}>{nomeCidadeUsuario(editarCidadeUsuario)} → {cidades.find(c => String(c.id)===novaCidadeUsuario)?.nome}</p>}
                      <div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:12}}><button type="button" className="login-button" disabled={!novaCidadeUsuario || salvandoCidadeUsuario} onClick={salvarCidadeUsuario}>{salvandoCidadeUsuario?'Salvando...':'Salvar alteração'}</button><button type="button" className="refresh-button" disabled={salvandoCidadeUsuario} onClick={() => {setEditarCidadeUsuario(null);setNovaCidadeUsuario('')}}>Cancelar</button></div>
                    </section>}
                    {usuariosFiltrados.length === 0 ? (
                      <p className="notice">
                        Nenhum usuário encontrado com esses filtros. Se houver erro de permissão, confira as políticas de leitura da tabela profiles no Supabase.
                      </p>
                    ) : (
                      <>
                        <div style={{overflowX:'auto',width:'100%',border:'1px solid #343940',borderRadius:12}}>
                          <table style={{width:'100%',minWidth:650,borderCollapse:'collapse',textAlign:'left',fontSize:13}}>
                            <thead style={{background:'#252a30',color:'#aaa'}}><tr>{['Usuário','Cidade','Perfil','Situação','Cadastro','Ações'].map(h => <th key={h} scope="col" style={{padding:'12px 10px'}}>{h}</th>)}</tr></thead>
                            <tbody>{usuariosFiltrados.slice((paginaVisivelUsuarios-1)*15,paginaVisivelUsuarios*15).map(item => {
                              const pendente = idsPendentes.has(item.id)
                              const situacao = pendente ? 'Pendente' : item.ativo ? 'Ativo' : 'Suspenso'
                              const perfilTexto = item.perfil === 'admin' ? 'Administrador' : item.perfil === 'base' ? 'Equipe da base' : 'Entregador'
                              const iniciais = (item.nome || '?').trim().split(/\s+/).slice(0,2).map(n => n[0]).join('').toUpperCase()
                              return <tr key={item.id} style={{borderTop:'1px solid #343940'}}>
                                <td style={{padding:'12px 10px'}}><div style={{display:'flex',alignItems:'center',gap:10}}><span style={{background:'#37321b',color:'#ffd400',borderRadius:'50%',width:34,height:34,display:'grid',placeItems:'center',flexShrink:0}}>{iniciais}</span><strong>{item.nome || 'Usuário sem nome'}</strong></div></td>
                                <td style={{padding:10,color:'#ffd400'}}>{nomeCidadeUsuario(item)}</td>
                                <td style={{padding:10}}>{perfilTexto}</td>
                                <td style={{padding:10,color:pendente?'#ffd400':item.ativo?'#22c55e':'#ff7777',whiteSpace:'nowrap'}}>● {situacao}</td>
                                <td style={{padding:10,color:'#aaa'}}>{formatarData(item.criado_em)}</td>
                                <td style={{padding:10}}>{ehAdmin && item.id !== usuario.id && !pendente ? <details><summary aria-label={'Ações de '+item.nome} style={{cursor:'pointer',fontSize:20,listStyle:'none'}}>⋮</summary>{item.perfil === 'entregador' && <button type="button" className="refresh-button" onClick={() => {setEditarCidadeUsuario(item);setNovaCidadeUsuario('')}} style={{color:'#ffd400',whiteSpace:'nowrap',display:'block',marginBottom:8}}>Alterar cidade</button>}<button type="button" className="refresh-button" disabled={alterandoStatusId !== null} onClick={() => alterarStatusUsuario(item)} style={{color:item.ativo?'#ff7777':'#ffd400',whiteSpace:'nowrap'}}>{alterandoStatusId === item.id ? 'Processando...' : item.ativo ? 'Suspender conta' : 'Ativar conta'}</button></details> : '—'}</td>
                              </tr>
                            })}</tbody>
                          </table>
                        </div>
                        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap',marginTop:14}}>
                          <small>Exibindo {(paginaVisivelUsuarios-1)*15+1}–{Math.min(paginaVisivelUsuarios*15,usuariosFiltrados.length)} de {usuariosFiltrados.length} usuários</small>
                          <div style={{display:'flex',alignItems:'center',gap:10}}><button type="button" className="refresh-button" disabled={paginaVisivelUsuarios<=1} onClick={() => setPaginaUsuarios(paginaVisivelUsuarios-1)}>Anterior</button><small>{paginaVisivelUsuarios} / {totalPaginasUsuarios}</small><button type="button" className="refresh-button" disabled={paginaVisivelUsuarios>=totalPaginasUsuarios} onClick={() => setPaginaUsuarios(paginaVisivelUsuarios+1)}>Próxima</button></div>
                        </div>
                      </>
                    )}
                  </section>
                </>
              )
            })()}

            {paginaAtual === 'configuracoes' && ehAdmin && (
              <section className="content-panel">
                <h3>Configurações da conta</h3>
                <div className="settings-row">
                  <span><small>Nome</small>{perfil.nome}</span>
                  <span><small>E-mail</small>{usuario.email}</span>
                  <span><small>Perfil de acesso</small>{nomePerfil}</span>
                </div>
              </section>
            )}

            <footer className="dashboard-footer">
              <span>P. MELLO TRANSPORTES</span>
              <span>CONTROLE • RASTREABILIDADE • RESULTADO</span>
            </footer>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand-logo" src="/logo-pmello.png" alt="P. MELLO Transportes" />
          <div>
            <h1>P. MELLO</h1>
            <span>TRANSPORTES</span>
          </div>
        </div>
        <span className="status">ACESSO RESTRITO</span>
      </header>

      <section className="welcome">
        <span className="eyebrow">CONTROLE DE DEVOLUÇÕES</span>
        <h2>Bem-vindo<br />à operação.</h2>
        <p>Entre com seu e-mail e senha para acessar o sistema de devoluções.</p>
      </section>

      <section className="login-panel">
        {modo === 'login' && (
          <>
            <h3>Entrar no sistema</h3>
            <p className="notice" style={{ textAlign: 'center', lineHeight: 1.5 }}>
              <strong style={{ color: '#ffd400' }}>Primeiro acesso?</strong> Confirme seu e-mail pelo link recebido após o cadastro e aguarde a aprovação da equipe responsável. Confira também a pasta de spam. Se o link expirou ou não chegou, informe seu e-mail e clique em Reenviar e-mail de confirmação.
            </p>
            <form onSubmit={entrar}>
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="seuemail@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label htmlFor="senha">Senha</label>
              <input
                id="senha"
                type="password"
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginTop: '-10px',
                  marginBottom: '18px',
                }}
              >
                <button
                  type="button"
                  onClick={() => mudarModo('recuperar')}
                  style={{
                    background: 'none',
                    border: 0,
                    color: '#ffd400',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Esqueci minha senha
                </button>
              </div>

              {erro && <p className="error-message">{erro}</p>}
              {sucesso && <p className="success-message">{sucesso}</p>}

              <button className="login-button" type="submit" disabled={enviando}>
                {enviando ? 'Aguarde...' : 'Entrar'}
              </button>
              <button className="logout" type="button" disabled={enviando} onClick={reenviarConfirmacao} style={{ width: '100%', marginTop: '12px' }}>
                Reenviar e-mail de confirmação
              </button>
            </form>

            <p className="notice" style={{ textAlign: 'center', marginTop: '22px' }}>
              Ainda não tem acesso?
            </p>

            <button
              className="logout"
              style={{ width: '100%' }}
              onClick={() => mudarModo('cadastro')}
            >
              Criar minha conta
            </button>
          </>
        )}

        {modo === 'cadastro' && (
          <>
            <h3>Solicitar acesso</h3>
            <p className="notice">
              Preencha seus dados. Após solicitar o cadastro, confirme seu e-mail pelo link enviado à sua caixa de entrada (confira também o spam). O acesso à operação depende da confirmação do e-mail e da aprovação da equipe responsável.
            </p>

            <form onSubmit={cadastrar}>
              <label htmlFor="nome">Nome completo</label>
              <input
                id="nome"
                autoComplete="name"
                placeholder="Seu nome completo"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />

              <label htmlFor="cidadeCadastro">Cidade onde mora/presta serviço</label>
              <select
                id="cidadeCadastro"
                name="cidadeCadastro"
                value={cidadeCadastro}
                onChange={(e) => setCidadeCadastro(e.target.value)}
                required
                disabled={carregandoCidades || cidades.length === 0 || enviando}
                style={{
                  display: 'block',
                  width: '100%',
                  minHeight: '48px',
                  marginBottom: '18px',
                  padding: '12px 14px',
                  color: '#f5f5f5',
                  backgroundColor: '#11151a',
                  border: '1px solid #3a424d',
                  borderRadius: '11px',
                  fontSize: '14px',
                  fontWeight: 500,
                  colorScheme: 'dark',
                  cursor: carregandoCidades || cidades.length === 0 ? 'wait' : 'pointer',
                }}
              >
                <option value="">
                  {carregandoCidades ? 'Carregando cidades...' : 'Selecione sua cidade'}
                </option>
                {cidades.map((cidade) => (
                  <option key={cidade.id} value={String(cidade.id)}>
                    {cidade.nome}
                  </option>
                ))}
              </select>
              {erroCidades && <p className="error-message">{erroCidades}</p>}
              {!carregandoCidades && !erroCidades && cidades.length === 0 && (
                <p className="error-message">Nenhuma cidade ativa disponível para cadastro.</p>
              )}

              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seuemail@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label htmlFor="senha">Criar senha</label>
              <p style={{ fontSize: '0.85rem', color: '#aaa', margin: '4px 0 10px' }}>Use pelo menos 8 caracteres, incluindo letras e números.</p>
              <input
                id="senha"
                type="password"
                autoComplete="new-password"
                minLength={8}
                placeholder="Mínimo de 8 caracteres"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />

              {erro && <p className="error-message">{erro}</p>}
              {sucesso && <p className="success-message">{sucesso}</p>}

              <button className="login-button" type="submit" disabled={enviando || carregandoCidades || cidades.length === 0}>
                {enviando ? 'Enviando solicitação...' : 'Solicitar cadastro'}
              </button>
            </form>

            <button
              className="logout"
              style={{ width: '100%', marginTop: '12px' }}
              onClick={() => mudarModo('login')}
            >
              Voltar para entrar
            </button>
          </>
        )}

        {modo === 'recuperar' && (
          <>
            <h3>Recuperar senha</h3>
            <p className="notice">
              Informe seu e-mail cadastrado. Se a conta existir, enviaremos um link de redefinição.
            </p>

            <form onSubmit={recuperarSenha}>
              <label htmlFor="email">E-mail cadastrado</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seuemail@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {erro && <p className="error-message">{erro}</p>}
              {sucesso && <p className="success-message">{sucesso}</p>}

              <button className="login-button" type="submit" disabled={enviando}>
                {enviando ? 'Enviando...' : 'Enviar link de recuperação'}
              </button>
            </form>

            <button
              className="logout"
              style={{ width: '100%', marginTop: '12px' }}
              onClick={() => mudarModo('login')}
            >
              Voltar para entrar
            </button>
          </>
        )}
      </section>

      <footer>
        <span>P. MELLO TRANSPORTES</span>
        <span>CONTROLE • RASTREABILIDADE • RESULTADO</span>
      </footer>
    </main>
  )
}

export default App