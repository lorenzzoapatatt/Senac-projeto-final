"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./login.module.css";

export default function Page() {
  const router = useRouter();

  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");

  function entrar(evento) {
    evento.preventDefault();

    if (usuario.trim() === "admin" && senha === "12345678") {
      sessionStorage.setItem("sessaoAdmin", "true");
router.replace("/componentes");
    } else {
      setErro("Usuário ou senha incorretos.");
    }
  }

  return (
    <main className={styles.container}>
      <section className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.logo}>
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
          </div>

          <h1>PROGRAMA</h1>
        </div>

        <h2>Acesse sua conta</h2>

        <form className={styles.form} onSubmit={entrar}>
          <label htmlFor="usuario">Usuário</label>

          <input
            id="usuario"
            type="text"
            autoComplete="username"
            placeholder="Digite seu usuário"
            value={usuario}
            onChange={(evento) => {
              setUsuario(evento.target.value);
              setErro("");
            }}
            required
          />

          <label htmlFor="senha">Senha</label>

          <div className={styles.password}>
            <input
              id="senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(evento) => {
                setSenha(evento.target.value);
                setErro("");
              }}
              required
            />

            <button
              type="button"
              className={styles.eye}
              onClick={() => setMostrarSenha(!mostrarSenha)}
              aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              aria-pressed={mostrarSenha}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {mostrarSenha && <path d="M3 3l18 18" />}
              </svg>
            </button>
          </div>

          {erro && (
            <p className={styles.error} role="alert">
              {erro}
            </p>
          )}

          <button className={styles.submit} type="submit">
            Entrar
          </button>
        </form>
      </section>
    </main>
  );
}
