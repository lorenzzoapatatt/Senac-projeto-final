import Link from "next/link";

export default function NotFound() {
  return (
    <main className="standalone-page">
      <h1>Projeto indisponível</h1>
      <p>Confira o endereço ou selecione um projeto na lista.</p>
      <Link className="button primary" href="/projetos">Ver projetos</Link>
    </main>
  );
}
