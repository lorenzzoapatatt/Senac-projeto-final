
"use client";

import { useState } from "react";
import styles from "./componentes.module.css";

export default function Detalhes({ computador, fechar, salvar, podeEditar }) {

    const [perifericos, setPerifericos] = useState(
        (computador.perifericos || []).map(item => ({ ...item }))
    );

    const [editando, setEditando] = useState(false);
    const Conteudo = podeEditar ? "form" : "div";
    const perifericosVisiveis = podeEditar ? perifericos : (computador.perifericos || []);

    // Adicionar periférico
    function adicionarPeriferico() {
        setPerifericos(anterior => [
            ...anterior,
            {
                id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
                nome: "",
                codigo: "",
                marca: "",
                descricao: ""
            }
        ]);

        setEditando(true);
    }

    // Atualizar informações
    function atualizarPeriferico(id, campo, valor) {
        setPerifericos(anterior =>
            anterior.map(item =>
                item.id === id
                    ? { ...item, [campo]: valor }
                    : item
            )
        );
    }

    // Remover periférico
    function removerPeriferico(id) {
        if (window.confirm("Deseja remover este periférico?")) {
            setPerifericos(anterior =>
                anterior.filter(item => item.id !== id)
            );
        }
    }

    // Definir ícone de acordo com o equipamento
    function obterIcone(nome) {
        const item = nome.toLowerCase();

        if (item.includes("mouse")) return "🖱️";
        if (item.includes("teclado")) return "⌨️";
        if (item.includes("monitor")) return "🖥️";
        if (item.includes("fone")) return "🎧";

        return "📦";
    }

    function salvarDetalhes(evento) {
        evento.preventDefault();

        if (perifericos.some(item => !item.nome.trim())) {
            alert("Informe o nome de todos os periféricos.");
            return;
        }

        salvar(computador.id, perifericos);
    }

    return (
        <div className={styles.overlay}
            onClick={fechar}>

            <div
                className={`${styles.modal} ${styles.detailsModal}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-detalhes"
                onClick={evento => evento.stopPropagation()}
                onKeyDown={evento => {
                    if (evento.key === "Escape") fechar();
                }}>

                <div className={styles.modalHeader}>

                    <div>
                        <h2 id="titulo-detalhes">
                            {computador.nome}
                        </h2>

                        <p className={styles.subtitle}>
                            Periféricos
                        </p>
                    </div>

                    <button
                        type="button"
                        className={styles.closeButton}
                        aria-label="Fechar detalhes"
                        onClick={fechar}
                        autoFocus>
                        ×
                    </button>

                </div>

                <Conteudo onSubmit={podeEditar ? salvarDetalhes : undefined}>

                    <div className={styles.detailsGrid}>

                        {perifericosVisiveis.map((item, index) => (

                            <article
                                key={item.id}
                                className={styles.peripheralCard}>

                                <span className={styles.itemNumber}>
                                    Item {String(index + 1).padStart(2, "0")}
                                </span>

                                <div className={styles.peripheralIcon}>
                                    {obterIcone(item.nome)}
                                </div>

                                {podeEditar && editando ? (

                                    <div className={styles.form}>

                                        <label>
                                            Item
                                            <input
                                                value={item.nome}
                                                placeholder="Ex.: Mouse"
                                                onChange={e =>
                                                    atualizarPeriferico(
                                                        item.id,
                                                        "nome",
                                                        e.target.value
                                                    )
                                                }
                                                required
                                            />
                                        </label>

                                        <label>
                                            Código
                                            <input
                                                value={item.codigo}
                                                placeholder="Ex.: XXX-01"
                                                onChange={e =>
                                                    atualizarPeriferico(
                                                        item.id,
                                                        "codigo",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Marca
                                            <input
                                                value={item.marca}
                                                placeholder="Ex.: Dell"
                                                onChange={e =>
                                                    atualizarPeriferico(
                                                        item.id,
                                                        "marca",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Descrição
                                            <textarea
                                                rows={3}
                                                value={item.descricao}
                                                onChange={e =>
                                                    atualizarPeriferico(
                                                        item.id,
                                                        "descricao",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <button
                                            type="button"
                                            className={styles.removePeripheral}
                                            onClick={() =>
                                                removerPeriferico(item.id)
                                            }>
                                            Remover periférico
                                        </button>

                                    </div>

                                ) : (

                                    <div className={styles.peripheralInfo}>

                                        <h3>{item.nome}</h3>

                                        <span>Código</span>
                                        <p>{item.codigo || "Não informado"}</p>

                                        <span>Marca</span>
                                        <p>{item.marca || "Não informada"}</p>

                                        <span>Descrição</span>
                                        <p>{item.descricao || "Sem descrição"}</p>

                                    </div>

                                )}

                            </article>

                        ))}

                        {podeEditar && (
                            <button
                                type="button"
                                className={styles.addPeripheral}
                                onClick={adicionarPeriferico}>
                                <span className={styles.plus}>+</span>
                                <span>Adicionar periférico</span>
                            </button>
                        )}
                        {!podeEditar && perifericosVisiveis.length === 0 && <p>Nenhum periférico cadastrado.</p>}

                    </div>

                    <div className={styles.detailsActions}>

                        <button
                            type="button"
                            className={styles.cancelButton}
                            onClick={fechar}>
                            {podeEditar ? "Cancelar" : "Fechar"}
                        </button>

                        {podeEditar && !editando && (
                            <button
                                type="button"
                                className={styles.cancelButton}
                                onClick={() => setEditando(true)}>
                                Editar
                            </button>
                        )}

                        {podeEditar && (
                            <button type="submit" className={styles.saveButton}>
                                Salvar
                            </button>
                        )}

                    </div>

                </Conteudo>

            </div>

        </div>
    );
}
