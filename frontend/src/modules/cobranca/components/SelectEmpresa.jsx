// Escolhe de qual empresa (matriz ou filial) mostrar os títulos. Vazio = todas.
export default function SelectEmpresa({ empresas, valor, onMudar }) {
  return (
    <label className="campo-empresa">
      <span>Empresa</span>
      <select
        value={valor ?? ""}
        onChange={(e) => onMudar(e.target.value === "" ? null : Number(e.target.value))}
      >
        <option value="">Todas as empresas</option>
        {empresas.map((e) => (
          <option key={e.id} value={e.id}>
            {e.id} · {e.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
