// Bolinha com as iniciais (ex.: "Oficina Mecânica do Zé" -> "OM"). Sem letras: ícone de pessoa.
export default function Avatar({ nome = "", tamanho = 40 }) {
  const iniciais = nome
    .split(" ")
    .filter((p) => /^[A-Za-zÀ-ú]/.test(p) && (p.length > 2 || /^[A-Z]/.test(p)))
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
  return (
    <span className="avatar" style={{ width: tamanho, height: tamanho }} aria-hidden="true">
      {iniciais || "👤"}
    </span>
  );
}
