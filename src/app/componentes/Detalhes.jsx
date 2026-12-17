
"use client";

import { useState } from "react";
import styles from "./componentes.module.css";

export default function Detalhes({ computador, fechar, salvar }) {

    const [perifericos, setPerifericos] = useState(
        (computador.perifericos || []).map(item => ({ ...item }))
    );

    const [editando, setEditando] = useState(false);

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
        if (!salvar) return;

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
                            Gerenciamento de periféricos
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

                <form onSubmit={salvarDetalhes}>

                    <div className={styles.detailsGrid}>

                        {perifericos.map((item, index) => (

                            <article
                                key={item.id}
                                className={styles.peripheralCard}>

                                <span className={styles.itemNumber}>
                                    Item {String(index + 1).padStart(2, "0")}
                                </span>

                                <div className={styles.peripheralIcon}>
                                    {obterIcone(item.nome)}
                                </div>

                                {editando ? (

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

                        {salvar && (
                            <button
                                type="button"
                                className={styles.addPeripheral}
                                onClick={adicionarPeriferico}>

                                <span className={styles.plus}>+</span>

                                <span>Adicionar periférico</span>

                            </button>
                        )}

                    </div>

                    <div className={styles.detailsActions}>

                        <button
                            type="button"
                            className={styles.cancelButton}
                            onClick={fechar}>
                            {salvar ? "Cancelar" : "Fechar"}
                        </button>

                        {salvar && !editando && (
                            <button
                                type="button"
                                className={styles.cancelButton}
                                onClick={() => setEditando(true)}>
                                Editar
                            </button>
                        )}

                        {salvar && (
                            <button
                                type="submit"
                                className={styles.saveButton}>
                                Salvar
                            </button>
                        )}

                    </div>

                </form>

            </div>

        </div>
    );
}
