"use client";

import { UserButton } from "@clerk/nextjs";
import { alterarInventario } from "../inventario";
import { useState } from "react";
import Link from "next/link";
import styles from "../componentes/componentes.module.css";
import usuariosStyles from "./usuarios.module.css";

const setores = [
    "Contabilidade",
    "Financeiro",
    "TI",
    "Recepção",
    "Comercial",
    "RH"
];

const formularioInicial = {
    nome: "",
    login: "",
    setor: "",
    permissao: "Comum",
    situacao: "Ativo",
    computadorId: ""
};

export default function Painel({ usuarios, computadores, podeEditar, podeExcluir }) {


    const [pesquisa, setPesquisa] = useState("");
    const [modalAberto, setModalAberto] = useState(false);
    const [editando, setEditando] = useState(null);

    const [formulario, setFormulario] = useState({
        ...formularioInicial
    });

    // Abrir cadastro
    function abrirCadastro() {
        setEditando(null);
        setFormulario({ ...formularioInicial });
        setModalAberto(true);
    }

    // Fechar formulário
    function fecharModal() {
        setModalAberto(false);
        setEditando(null);
        setFormulario({ ...formularioInicial });
    }

    // Atualizar campos
    function atualizarCampo(evento) {
        const { name, value } = evento.target;

        setFormulario(anterior => ({
            ...anterior,
            [name]: value
        }));
    }

    // Salvar usuário
    async function salvarUsuario(evento) {
        evento.preventDefault();
        const erro = await alterarInventario({
            ...formulario, type: "usuario", id: editando,
            computadorId: formulario.computadorId || null,
        });
        if (erro) return alert(erro);
        fecharModal();
    }

    function editarUsuario(usuario) {
        setEditando(usuario.id);
        setFormulario({ ...usuario });
        setModalAberto(true);
    }

    async function excluirUsuario(id) {
        if (!window.confirm("Deseja realmente excluir este usuário?")) return;
        const erro = await alterarInventario({ type: "excluirUsuario", id });
        if (erro) alert(erro);
    }

    const computadoresDisponiveis = computadores.filter(pc =>
        !pc.usuarioId || pc.usuarioId === editando
    );

    // Pesquisa
    const usuariosFiltrados = usuarios.filter(usuario =>
        [
            usuario.nome,
            usuario.login,
            usuario.setor,
            usuario.permissao,
            usuario.situacao,
            usuario.computador
        ].some(campo =>
            campo.toLowerCase().includes(
                pesquisa.trim().toLowerCase()
            )
        )
    );

    // Indicadores
    const totalUsuarios = usuarios.length;

    const usuariosAtivos = usuarios.filter(usuario =>
        usuario.situacao === "Ativo"
    ).length;

    const usuariosInativos = usuarios.filter(usuario =>
        usuario.situacao === "Inativo"
    ).length;

    return (
        <div className={styles.container}>

            {/* Menu lateral */}
            <aside className={styles.sidebar}>

                <h2>PROGRAMA</h2>

                <nav className={usuariosStyles.menu}>

                    <Link href="/componentes">
                        Componentes
                    </Link>

                    <Link
                        href="/usuarios"
                        className={usuariosStyles.active}
                        aria-current="page">
                        Usuários
                    </Link>

                    <Link href="/projetos">Projetos</Link>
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
                        className={styles.search}
                        placeholder="Pesquisar..."
                        aria-label="Pesquisar usuários"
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

                {/* Conteúdo principal */}
                <section className={styles.content}>

                    <h1>Usuários</h1>

                    <p>
                        Gerencie os usuários e seus equipamentos vinculados.
                    </p>

                    {/* Indicadores */}
                    <div className={usuariosStyles.indicators}>

                        <article className={usuariosStyles.indicator}>

                            <div className={usuariosStyles.indicatorIcon}>
                                👥
                            </div>

                            <div>
                                <span>Total de usuários</span>
                                <h2>{totalUsuarios}</h2>
                            </div>

                        </article>

                        <article className={usuariosStyles.indicator}>

                            <div className={usuariosStyles.indicatorIcon}>
                                ✓
                            </div>

                            <div>
                                <span>Usuários ativos</span>
                                <h2>{usuariosAtivos}</h2>
                            </div>

                        </article>

                        <article className={usuariosStyles.indicator}>

                            <div className={usuariosStyles.indicatorIcon}>
                                ✕
                            </div>

                            <div>
                                <span>Usuários inativos</span>
                                <h2>{usuariosInativos}</h2>
                            </div>

                        </article>

                    </div>

                    {/* Cabeçalho da tabela */}
                    <div className={usuariosStyles.tableHeader}>
                        <h2>Usuários cadastrados</h2>

                        {podeEditar && (
                            <button
                                className={styles.saveButton}
                                onClick={abrirCadastro}>
                                + Novo usuário
                            </button>
                        )}

                    </div>

                    {/* Tabela */}
                    <div className={usuariosStyles.tableContainer}>

                        <table className={usuariosStyles.table}>
                            <thead>
                                <tr>
                                    <th>Usuário</th>
                                    <th>Setor</th>
                                    <th>Permissão</th>
                                    <th>Situação</th>
                                    <th>Computador</th>
                                    {podeEditar && <th>Ações</th>}
                                </tr>
                            </thead>

                            <tbody>

                                {usuariosFiltrados.map(usuario => (

                                    <tr key={usuario.id}>

                                        <td>
                                            <div className={usuariosStyles.userInfo}>

                                                <div className={usuariosStyles.avatar}>
                                                    {usuario.nome
                                                        .split(" ")
                                                        .filter(Boolean)
                                                        .slice(0, 2)
                                                        .map(palavra => palavra[0])
                                                        .join("")
                                                        .toUpperCase()}
                                                </div>

                                                <div>
                                                    <strong>{usuario.nome}</strong>
                                                    <span>{usuario.login}</span>
                                                </div>

                                            </div>
                                        </td>

                                        <td>{usuario.setor}</td>
                                        <td>
                                            <span className={usuariosStyles.permission}>
                                                {usuario.permissao}
                                            </span>
                                        </td>

                                        <td>
                                            <span className={usuariosStyles.status}>

                                                <span
                                                    className={
                                                        usuario.situacao === "Ativo"
                                                            ? usuariosStyles.statusActive
                                                            : usuariosStyles.statusInactive
                                                    }
                                                    aria-hidden="true"
                                                />

                                                {usuario.situacao}

                                            </span>
                                        </td>

                                        <td>
                                            <span className={
                                                usuario.computador === "Não vinculado"
                                                    ? usuariosStyles.unlinked
                                                    : usuariosStyles.linked
                                            }>
                                                {usuario.computador}
                                            </span>
                                        </td>

                                        {podeEditar && (
                                            <td>
                                                <div className={usuariosStyles.actions}>
                                                    <button
                                                        className={styles.editButton}
                                                        onClick={() => editarUsuario(usuario)}>
                                                        Editar
                                                    </button>
                                                    {podeExcluir && (
                                                        <button
                                                            className={styles.deleteButton}
                                                            aria-label={`Excluir ${usuario.nome}`}
                                                            onClick={() => excluirUsuario(usuario.id)}>
                                                            ×
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        )}

                                    </tr>

                                ))}

                                {usuariosFiltrados.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={podeEditar ? 6 : 5}
                                            className={usuariosStyles.empty}>
                                            Nenhum usuário encontrado.
                                        </td>
                                    </tr>
                                )}

                            </tbody>

                        </table>

                    </div>

                </section>

            </main>

            {/* Formulário de cadastro e edição */}
            {podeEditar && modalAberto && (

                <div
                    className={styles.overlay}
                    onClick={fecharModal}>

                    <div
                        className={styles.modal}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-usuario"
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => {
                            if (e.key === "Escape") {
                                fecharModal();
                            }
                        }}>

                        <div className={styles.modalHeader}>

                            <h2 id="titulo-usuario">
                                {editando !== null
                                    ? "Editar usuário"
                                    : "Novo usuário"}
                            </h2>

                            <button
                                className={styles.closeButton}
                                aria-label="Fechar formulário"
                                onClick={fecharModal}>
                                ×
                            </button>

                        </div>

                        <p className={usuariosStyles.formSubtitle}>
                            Preencha as informações do funcionário.
                        </p>

                        <form
                            className={styles.form}
                            onSubmit={salvarUsuario}>

                            {/* Nome completo */}
                            <label>
                                Nome completo

                                <input
                                    name="nome"
                                    placeholder="Nome do funcionário"
                                    value={formulario.nome}
                                    onChange={atualizarCampo}
                                    autoFocus
                                    required
                                />

                            </label>

                            {/* Login */}
                            <label>
                                Nome de usuário

                                <input
                                    name="login"
                                    placeholder="Ex.: erodrigues"
                                    value={formulario.login}
                                    onChange={atualizarCampo}
                                    required
                                />

                            </label>

                            <small>Este cadastro não cria acesso ao sistema. A senha é gerenciada pelo Clerk.</small>

                            {/* Setor */}
                            <label>
                                Setor

                                <select
                                    className={usuariosStyles.select}
                                    name="setor"
                                    value={formulario.setor}
                                    onChange={atualizarCampo}
                                    required>

                                    <option value="" disabled>
                                        Selecione o setor
                                    </option>

                                    {setores.map(setor => (
                                        <option key={setor} value={setor}>
                                            {setor}
                                        </option>
                                    ))}

                                </select>

                            </label>

                            {/* Permissão */}
                            <label>
                                Permissão

                                <select
                                    className={usuariosStyles.select}
                                    name="permissao"
                                    value={formulario.permissao}
                                    onChange={atualizarCampo}
                                    required>

                                    <option value="TI">TI</option>
                                    <option value="Comum">Comum</option>

                                </select>

                            </label>

                            {/* Situação */}
                            <fieldset className={usuariosStyles.radioFieldset}>

                                <legend>Situação</legend>

                                <div className={usuariosStyles.radioGroup}>

                                    <label className={usuariosStyles.radioOption}>

                                        <input
                                            type="radio"
                                            name="situacao"
                                            value="Ativo"
                                            checked={formulario.situacao === "Ativo"}
                                            onChange={atualizarCampo}
                                        />

                                        <span>Ativo</span>

                                    </label>

                                    <label className={usuariosStyles.radioOption}>

                                        <input
                                            type="radio"
                                            name="situacao"
                                            value="Inativo"
                                            checked={formulario.situacao === "Inativo"}
                                            onChange={atualizarCampo}
                                        />

                                        <span>Inativo</span>

                                    </label>

                                </div>

                            </fieldset>

                            {/* Computador */}
                            <label>
                                Computador vinculado

                                <select
                                    className={usuariosStyles.select}
                                    name="computadorId"
                                    value={formulario.computadorId}
                                    onChange={atualizarCampo}>

                                    <option value="">
                                        Não vinculado
                                    </option>

                                    {computadoresDisponiveis.map(pc => (
                                        <option key={pc.id} value={pc.id}>
                                            {pc.nome}
                                        </option>
                                    ))}

                                </select>

                            </label>

                            {/* Botões */}
                            <div className={styles.formActions}>
                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={fecharModal}>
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

        </div>
    );
}
