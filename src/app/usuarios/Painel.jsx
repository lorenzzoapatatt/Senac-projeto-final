"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { alterarInventario } from "../inventario";
import styles from "./usuarios.module.css";

function Vinculo({ usuario, livres }) {
    const atual = usuario.computadorId ?? "";
    const [selecionado, selecionar] = useState(atual);
    const [salvando, salvar] = useState(false);
    const [erro, mostrarErro] = useState("");

    async function enviar(evento) {
        evento.preventDefault();
        salvar(true);
        mostrarErro("");
        try {
            const falha = await alterarInventario({
                type: "vinculo", clerkUserId: usuario.id, computadorId: selecionado || null,
            });
            if (falha) mostrarErro(falha);
        } catch {
            mostrarErro("Não foi possível salvar. Atualize a página e tente novamente.");
        } finally {
            salvar(false);
        }
    }

    return (
        <form onSubmit={enviar} className={styles.vinculo}>
            <select aria-label={"Computador de " + usuario.login} value={selecionado}
                onChange={evento => selecionar(evento.target.value)} disabled={salvando}>
                <option value="">Não vinculado</option>
                {atual && <option value={atual}>{usuario.computador}</option>}
                {usuario.disponivel && livres.map(pc => (
                    <option key={pc.id} value={pc.id}>{pc.nome} — {pc.setor}</option>
                ))}
            </select>
            {selecionado !== atual && (
                <button className="button primary compact" disabled={salvando}>
                    {salvando ? "Salvando…" : selecionado ? "Salvar" : "Desvincular"}
                </button>
            )}
            {erro && <span className="form-error" role="alert">{erro}</span>}
        </form>
    );
}

export default function Painel({ usuarios, livres, antigos, podeVerComponentes, podeVincular, paginas }) {
    const [pesquisa, setPesquisa] = useState("");
    const busca = pesquisa.trim().toLowerCase();
    const filtrados = usuarios.filter(u => [u.nome, u.login, u.setor, u.computador]
        .some(campo => campo?.toLowerCase().includes(busca)));
    const vinculados = usuarios.filter(u => u.computadorId).length;

    return (
        <DashboardShell currentPage="/usuarios" pages={paginas}
            search={{ label: "Pesquisar usuários", value: pesquisa, onChange: setPesquisa }}>
            <h1>Usuários</h1>
            <p>As contas aparecem aqui automaticamente após o cadastro.</p>
            {podeVerComponentes && (
                <div className={styles.indicators}>
                    {[
                        ["Contas cadastradas", usuarios.length],
                        ["Com computador", vinculados],
                        ["Sem computador", usuarios.length - vinculados],
                    ].map(([titulo, valor]) => (
                        <article className={styles.indicator} key={titulo}>
                            <div><span>{titulo}</span><h2>{valor}</h2></div>
                        </article>
                    ))}
                </div>
            )}
            {antigos > 0 && <p className="notice">
                Computadores com cadastro antigo: {antigos}. Em Componentes, edite cada PC para selecionar a conta correta.
            </p>}
            {podeVincular && <p>Escolha um PC disponível e salve. Para liberar o PC, selecione “Não vinculado”.</p>}
            <div className={styles.tableContainer}>
                <table className={styles.table}>
                    <thead><tr>
                        <th>Conta</th><th>E-mail ou login</th><th>Situação</th>
                        {podeVerComponentes && <><th>Setor do PC</th><th>Computador</th></>}
                    </tr></thead>
                    <tbody>
                        {filtrados.map(u => (
                            <tr key={u.id}>
                                <td>{u.nome || "—"}</td>
                                <td>{u.login}</td>
                                <td>{u.disponivel ? "Verificada" : "Indisponível"}</td>
                                {podeVerComponentes && <>
                                    <td>{u.setor || "—"}</td>
                                    <td>{podeVincular && (u.disponivel || u.computadorId)
                                        ? <Vinculo key={u.computadorId ?? "livre"} usuario={u} livres={livres} />
                                        : u.computador || "Não vinculado"}</td>
                                </>}
                            </tr>
                        ))}
                        {!filtrados.length && <tr><td colSpan={podeVerComponentes ? 5 : 3}>Nenhuma conta encontrada.</td></tr>}
                    </tbody>
                </table>
            </div>
        </DashboardShell>
    );
}
