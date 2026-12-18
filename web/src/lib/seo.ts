/** Metadados de página (título, descrição e cartões sociais) para head() das rotas. */
export function metadados(titulo: string, descricao: string) {
  const completo = `${titulo} · Finanças Inteligentes`;
  return {
    meta: [
      { title: completo },
      { name: "description", content: descricao },
      { property: "og:title", content: completo },
      { property: "og:description", content: descricao },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
