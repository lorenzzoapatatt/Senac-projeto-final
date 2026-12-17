
"use client";

import { UserButton } from "@clerk/nextjs";
import { alterarInventario } from "../inventario";
import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./componentes.module.css";
import Detalhes from "./Detalhes";

const situacaoNaRede = {
    reachable: "Responde ao ping",
    unreachable: "Sem resposta ao ping",
    unknown: "Sem teste recente",
};

export default function Painel({ usuarios, computadores, rede }) {
    const router = useRouter();

    const [modalAberto, setModalAberto] = useState(false);
    const [editando, setEditando] = useState(null);
    const [pesquisa, setPesquisa] = useState("");
    const [detalhesId, setDetalhesId] = useState(null);

    const [formulario, setFormulario] = useState({
        nome: "",
        setor: "",
        usuarioId: "",
        descricao: ""
    });

    // Abrir cadastro
    function abrirCadastro() {
        setEditando(null);

        setFormulario({
            nome: "",
            setor: "",
            usuarioId: "",
            descricao: ""
        });

        setModalAberto(true);
    }

    // Atualizar formulário
    function atualizarCampo(evento) {
        const { name, value } = evento.target;

        setFormulario(anterior => ({
            ...anterior,
            [name]: value
        }));
    }

    // Salvar computador
    async function salvarComponente(evento) {
        evento.preventDefault();
        const erro = await alterarInventario({
            ...formulario, type: "computador", id: editando,
            usuarioId: formulario.usuarioId || null,
        });
        if (erro) return alert(erro);
        setModalAberto(false);
        setEditando(null);
    }

    // Editar computador
    function editarComponente(pc) {
        setEditando(pc.id);

        setFormulario({
            nome: pc.nome,
            setor: pc.setor,
            usuarioId: pc.usuarioId ?? "",
            descricao: pc.descricao
        });

        setModalAberto(true);
    }

    // Excluir computador
    async function excluirComponente(id) {
        if (!window.confirm("Excluir este computador e seus periféricos?")) return;
        const erro = await alterarInventario({ type: "excluirComputador", id });
        if (erro) alert(erro);
    }

    async function salvarPerifericos(id, perifericos) {
        const erro = await alterarInventario({ type: "perifericos", id, perifericos });
        if (erro) return alert(erro);
        setDetalhesId(null);
    }

    // Computador selecionado
    const computadorSelecionado = computadores.find(
        pc => pc.id === detalhesId
    );

    const busca = pesquisa.trim().toLowerCase();
    const computadoresFiltrados = computadores.filter(pc =>
        [pc.nome, pc.setor, pc.usuario, pc.modelo]
            .some(campo => campo.toLowerCase().includes(busca))
    );
    const computadoresDaRede = rede.status === "ready"
        ? rede.computers.filter(pc => pc.name.toLowerCase().includes(busca))
        : [];

    return (
        <div className={styles.container}>

            {/* Menu lateral */}
            <aside className={styles.sidebar}>
                <h2>PROGRAMA</h2>

                <nav className={styles.menu}>
                    <button>Componentes</button>
                    <button onClick={() => router.push("/usuarios")}>Usuários</button>
                    <button onClick={() => router.push("/projetos")}>Projetos</button>
                </nav>

                <button className={styles.settings}>
                    Configurações
                </button>
            </aside>

            <main className={styles.main}>

                {/* Cabeçalho */}
                <header className={styles.header}>

                    <input
                        type="search"
                        placeholder="Pesquisar..."
                        className={styles.search}
                        aria-label="Pesquisar componentes"
                        value={pesquisa}
                        onChange={e => setPesquisa(e.target.value)}
                    />

                    <button
                        className={styles.iconButton}
                        aria-label="Ajuda">
                        ?
                    </button>

                    <button
                        className={styles.iconButton}
                        aria-label="Notificações">
                        🔔
                    </button>

                    <UserButton />

                </header>

                {/* Conteúdo */}
                <section className={styles.content}>

                    <h1>Componentes</h1>
                    <p>Gerencie os computadores e seus periféricos.</p>

                    <div className={styles.cards}>

                        {computadoresFiltrados.map(pc => (

                            <article key={pc.id}
                                className={styles.card}>

                                <div className={styles.cardHeader}>

                                    <div className={styles.computerIcon}>
                                        🖥️
                                    </div>

                                    <div>
                                        <h2>{pc.nome}</h2>
                                        <span>Computador</span>
                                    </div>

                                </div>

                                <div className={styles.cardInfo}>

                                    <p><strong>Setor:</strong> {pc.setor}</p>
                                    <p><strong>Usuário:</strong> {pc.usuario}</p>
                                    <p><strong>Modelo:</strong> {pc.modelo}</p>

                                    <p>
                                        <strong>Periféricos:</strong>{" "}
                                        {pc.perifericos.length}
                                    </p>

                                    <p className={styles.description}>
                                        {pc.descricao}
                                    </p>

                                </div>

                                <button
                                    className={styles.detailsButton}
                                    onClick={() => setDetalhesId(pc.id)}>
                                    Ver detalhes
                                </button>

                                <div className={styles.cardActions}>

                                    <button
                                        className={styles.editButton}
                                        onClick={() => editarComponente(pc)}>
                                        Editar
                                    </button>

                                    <button
                                        className={styles.deleteButton}
                                        aria-label={`Excluir ${pc.nome}`}
                                        onClick={() => excluirComponente(pc.id)}>
                                        ×
                                    </button>

                                </div>

                            </article>

                        ))}

                        <button
                            className={styles.addCard}
                            onClick={abrirCadastro}>

                            <span className={styles.plus}>+</span>
                            <span>Novo componente</span>

                        </button>

                    </div>

                    {computadoresFiltrados.length === 0 && (
                        <p className={styles.empty}>
                            Nenhum computador do inventário encontrado.
                        </p>
                    )}

                    {rede.status !== "disabled" && (
                        <section className={styles.network} aria-labelledby="titulo-rede">
                            <h2 id="titulo-rede">Computadores monitorados no Zabbix</h2>
                            {rede.status === "unavailable" ? (
                                <p>Não foi possível consultar o Zabbix agora.</p>
                            ) : computadoresDaRede.length === 0 ? (
                                <p>{busca ? "Nenhum computador corresponde à pesquisa." : "Nenhum computador encontrado no grupo monitorado."}</p>
                            ) : (
                                <ul className={styles.networkList}>
                                    {computadoresDaRede.map(pc => (
                                        <li key={pc.id}>
                                            <strong>{pc.name}</strong>
                                            <span>{situacaoNaRede[pc.reachability]}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}

                </section>

            </main>

            {/* Formulário de cadastro */}
            {modalAberto && (

                <div
                    className={styles.overlay}
                    onClick={() => setModalAberto(false)}>

                    <div
                        className={styles.modal}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-modal"
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => {
                            if (e.key === "Escape") {
                                setModalAberto(false);
                            }
                        }}>

                        <div className={styles.modalHeader}>

                            <h2 id="titulo-modal">
                                {editando !== null
                                    ? "Editar componente"
                                    : "Novo componente"}
                            </h2>

                            <button
                                className={styles.closeButton}
                                aria-label="Fechar formulário"
                                onClick={() => setModalAberto(false)}>
                                ×
                            </button>

                        </div>

                        <form
                            className={styles.form}
                            onSubmit={salvarComponente}>

                            <label>
                                Nome do componente
                                <input
                                    name="nome"
                                    placeholder="Ex.: PC 03"
                                    value={formulario.nome}
                                    onChange={atualizarCampo}
                                    autoFocus
                                    required
                                />
                            </label>

                            <label>
                                Setor
                                <input
                                    name="setor"
                                    placeholder="Ex.: TI"
                                    value={formulario.setor}
                                    onChange={atualizarCampo}
                                    required
                                />
                            </label>

                            <label>
                                Usuário
                                <select name="usuarioId" value={formulario.usuarioId} onChange={atualizarCampo}>
                                    <option value="">Não vinculado</option>
                                    {usuarios.filter(u => !computadores.some(pc =>
                                        pc.usuarioId === u.id && pc.id !== editando
                                    )).map(u => <option key={u.id} value={u.id}>{u.login}</option>)}
                                </select>
                            </label>

                            <label>
                                Descrição
                                <textarea
                                    name="descricao"
                                    placeholder="Descreva o equipamento..."
                                    rows={4}
                                    value={formulario.descricao}
                                    onChange={atualizarCampo}
                                />
                            </label>

                            <div className={styles.formActions}>

                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={() => setModalAberto(false)}>
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className={styles.saveButton}>
                                    Salvar
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

            {/* Janela de detalhes dos periféricos */}
            {computadorSelecionado && (
                <Detalhes
                    key={computadorSelecionado.id}
                    computador={computadorSelecionado}
                    fechar={() => setDetalhesId(null)}
                    salvar={salvarPerifericos}
                />
            )}

        </div>
    );
}
