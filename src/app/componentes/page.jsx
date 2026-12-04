
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./componentes.module.css";
import Detalhes from "./Detalhes";

export default function Page() {

    const router = useRouter();

    // Computadores e periféricos fictícios
    const [computadores, setComputadores] = useState([
        {
            id: 1,
            nome: "PC 01",
            setor: "TI",
            usuario: "erodrigues",
            modelo: "Dell",
            descricao: "Computador de trabalho.",
            perifericos: [
                {
                    id: 101,
                    nome: "Mouse",
                    codigo: "XXX-01",
                    marca: "Dell",
                    descricao: "Mouse óptico USB."
                },
                {
                    id: 102,
                    nome: "Teclado",
                    codigo: "XXX-02",
                    marca: "Dell",
                    descricao: "Teclado padrão ABNT2."
                },
                {
                    id: 103,
                    nome: "Monitor",
                    codigo: "XXX-03",
                    marca: "Dell",
                    descricao: "Monitor de 24 polegadas."
                }
            ]
        },
        {
            id: 2,
            nome: "PC 02",
            setor: "TI",
            usuario: "Não vinculado",
            modelo: "Dell",
            descricao: "Computador de trabalho.",
            perifericos: [
                {
                    id: 201,
                    nome: "Mouse",
                    codigo: "XXX-04",
                    marca: "Logitech",
                    descricao: "Mouse USB."
                },
                {
                    id: 202,
                    nome: "Teclado",
                    codigo: "XXX-05",
                    marca: "Dell",
                    descricao: "Teclado ABNT2."
                }
            ]
        }
    ]);

    const [modalAberto, setModalAberto] = useState(false);
    const [editando, setEditando] = useState(null);
    const [pesquisa, setPesquisa] = useState("");
    const [detalhesId, setDetalhesId] = useState(null);

    const [formulario, setFormulario] = useState({
        nome: "",
        setor: "",
        usuario: "",
        descricao: ""
    });

    // Abrir cadastro
    function abrirCadastro() {
        setEditando(null);

        setFormulario({
            nome: "",
            setor: "",
            usuario: "",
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
    function salvarComponente(evento) {
        evento.preventDefault();

        if (!formulario.nome.trim() || !formulario.setor.trim()) {
            return;
        }

        const dados = {
            ...formulario,
            nome: formulario.nome.trim(),
            setor: formulario.setor.trim(),
            usuario: formulario.usuario.trim() || "Não vinculado"
        };

        if (editando !== null) {
            setComputadores(anterior =>
                anterior.map(pc =>
                    pc.id === editando
                        ? { ...pc, ...dados }
                        : pc
                )
            );
        } else {
            setComputadores(anterior => [
                ...anterior,
                {
                    id: crypto.randomUUID(),
                    modelo: "Não informado",
                    perifericos: [],
                    ...dados
                }
            ]);
        }

        setModalAberto(false);
        setEditando(null);
    }

    // Editar computador
    function editarComponente(pc) {
        setEditando(pc.id);

        setFormulario({
            nome: pc.nome,
            setor: pc.setor,
            usuario: pc.usuario === "Não vinculado" ? "" : pc.usuario,
            descricao: pc.descricao
        });

        setModalAberto(true);
    }

    // Excluir computador
    function excluirComponente(id) {
        if (window.confirm("Deseja realmente excluir este componente?")) {
            setComputadores(anterior =>
                anterior.filter(pc => pc.id !== id)
            );
        }
    }

    // Salvar periféricos do computador
    function salvarPerifericos(id, perifericos) {
        setComputadores(anterior =>
            anterior.map(pc =>
                pc.id === id
                    ? { ...pc, perifericos }
                    : pc
            )
        );

        setDetalhesId(null);
    }

    // Computador selecionado
    const computadorSelecionado = computadores.find(
        pc => pc.id === detalhesId
    );

    // Pesquisa
    const computadoresFiltrados = computadores.filter(pc =>
        [pc.nome, pc.setor, pc.usuario, pc.modelo]
            .some(campo =>
                campo.toLowerCase().includes(
                    pesquisa.trim().toLowerCase()
                )
            )
    );

    return (
        <div className={styles.container}>

            {/* Menu lateral */}
            <aside className={styles.sidebar}>
                <h2>PROGRAMA</h2>

                <nav className={styles.menu}>
                    <button>Componentes</button>
                    <button onClick={() => router.push("/usuarios")}>
    Usuários
</button>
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

                    <button
                        className={styles.profile}
                        aria-label="Meu perfil">
                        ER
                    </button>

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
                            Nenhum computador encontrado.
                        </p>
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
                                <input
                                    name="usuario"
                                    placeholder="Nome do usuário"
                                    value={formulario.usuario}
                                    onChange={atualizarCampo}
                                />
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
