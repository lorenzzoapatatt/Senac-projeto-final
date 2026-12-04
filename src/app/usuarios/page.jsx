"use client";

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
    senha: "",
    setor: "",
    permissao: "Comum",
    situacao: "Ativo",
    computador: "Não vinculado"
};

export default function Page() {

    const [usuarios, setUsuarios] = useState([
        {
            id: 1,
            nome: "Erick Rodrigues",
            login: "erodrigues",
            setor: "TI",
            permissao: "TI",
            situacao: "Ativo",
            computador: "PC 01"
        },
        {
            id: 2,
            nome: "Maria Silva",
            login: "msilva",
            setor: "RH",
            permissao: "Comum",
            situacao: "Ativo",
            computador: "Não vinculado"
        },
        {
            id: 3,
            nome: "João Santos",
            login: "jsantos",
            setor: "Financeiro",
            permissao: "Comum",
            situacao: "Inativo",
            computador: "Não vinculado"
        }
    ]);

    const [pesquisa, setPesquisa] = useState("");
    const [modalAberto, setModalAberto] = useState(false);
    const [editando, setEditando] = useState(null);
    const [mostrarSenha, setMostrarSenha] = useState(false);

    const [formulario, setFormulario] = useState({
        ...formularioInicial
    });

    // Abrir cadastro
    function abrirCadastro() {
        setEditando(null);
        setFormulario({ ...formularioInicial });
        setMostrarSenha(false);
        setModalAberto(true);
    }

    // Fechar formulário
    function fecharModal() {
        setModalAberto(false);
        setEditando(null);
        setMostrarSenha(false);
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
    function salvarUsuario(evento) {
        evento.preventDefault();

        const { senha, ...campos } = formulario;
        const dados = {
            ...campos,
            nome: formulario.nome.trim(),
            login: formulario.login.trim()
        };

        if (
            !dados.nome ||
            !dados.login ||
            !setores.includes(dados.setor)
        ) {
            return;
        }

        if ((editando === null || senha) && senha.length < 8) {
            alert("A senha deve possuir no mínimo 8 caracteres.");
            return;
        }

        const loginDuplicado = usuarios.some(usuario =>
            usuario.id !== editando &&
            usuario.login.toLowerCase() === dados.login.toLowerCase()
        );

        if (loginDuplicado) {
            alert("Este nome de usuário já está cadastrado.");
            return;
        }

        if (editando !== null) {

            setUsuarios(anterior =>
                anterior.map(usuario =>
                    usuario.id === editando
                        ? { ...usuario, ...dados }
                        : usuario
                )
            );

        } else {

            setUsuarios(anterior => [
                ...anterior,
                {
                    id: crypto.randomUUID(),
                    ...dados
                }
            ]);

        }

        if (senha) alert("Senha validada. O armazenamento depende da integração com o back-end.");
        fecharModal();
    }

    // Editar usuário
    function editarUsuario(usuario) {
        setEditando(usuario.id);
        setFormulario({ ...usuario, senha: "" });
        setMostrarSenha(false);
        setModalAberto(true);
    }

    // Excluir usuário
    function excluirUsuario(id) {
        if (window.confirm("Deseja realmente excluir este usuário?")) {

            setUsuarios(anterior =>
                anterior.filter(usuario => usuario.id !== id)
            );

        }
    }

    // Computadores disponíveis
    const computadoresDisponiveis = ["PC 01", "PC 02"].filter(pc =>
        !usuarios.some(usuario =>
            usuario.id !== editando &&
            usuario.computador === pc
        )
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

                    <button
                        className={styles.profile}
                        aria-label="Meu perfil">
                        ER
                    </button>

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

                        <button
                            className={styles.saveButton}
                            onClick={abrirCadastro}>
                            + Novo usuário
                        </button>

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
                                    <th>Ações</th>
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

                                        <td>
                                            <div className={usuariosStyles.actions}>

                                                <button
                                                    className={styles.editButton}
                                                    onClick={() => editarUsuario(usuario)}>
                                                    Editar
                                                </button>

                                                <button
                                                    className={styles.deleteButton}
                                                    aria-label={`Excluir ${usuario.nome}`}
                                                    onClick={() => excluirUsuario(usuario.id)}>
                                                    ×
                                                </button>

                                            </div>
                                        </td>

                                    </tr>

                                ))}

                                {usuariosFiltrados.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={6}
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
            {modalAberto && (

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

                            {/* Senha */}
                            <div className={usuariosStyles.passwordField}>
                                <label htmlFor="senha-usuario">{editando === null ? "Senha" : "Nova senha"}</label>
                                <div className={usuariosStyles.passwordWrapper}>
                                    <input id="senha-usuario" name="senha"
                                        type={mostrarSenha ? "text" : "password"}
                                        value={formulario.senha} onChange={atualizarCampo}
                                        placeholder={editando === null ? "Digite uma senha" : "Digite a nova senha"}
                                        autoComplete="new-password" minLength={8} required={editando === null} />
                                    <button type="button" className={usuariosStyles.passwordToggle}
                                        onClick={() => setMostrarSenha(v => !v)}
                                        aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"} aria-pressed={mostrarSenha}>
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                                            <circle cx="12" cy="12" r="3" />
                                            {mostrarSenha && <path d="M3 3l18 18" />}
                                        </svg>
                                    </button>
                                </div>
                                <small className={usuariosStyles.passwordHint}>{editando === null ? "Mínimo de 8 caracteres." : "Deixe em branco para manter a senha atual."}</small>
                            </div>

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
                                    name="computador"
                                    value={formulario.computador}
                                    onChange={atualizarCampo}>

                                    <option value="Não vinculado">
                                        Não vinculado
                                    </option>

                                    {computadoresDisponiveis.map(pc => (
                                        <option key={pc} value={pc}>
                                            {pc}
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
