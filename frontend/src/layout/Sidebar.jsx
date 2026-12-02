import Icone from "../shared/components/Icone";
import Logo from "./Logo";

export default function Sidebar({ modulos, atual, onSelecionar, recolhido, onAlternarRecolhido }) {
  return (
    <aside className="sidebar">
      {/* Alça na borda da barra: recolhe e expande o menu */}
      <button
        className="alca-menu"
        onClick={onAlternarRecolhido}
        title={recolhido ? "Expandir menu" : "Recolher menu"}
        aria-label={recolhido ? "Expandir menu" : "Recolher menu"}
      >
        <Icone nome={recolhido ? "chevronRight" : "chevronLeft"} tamanho={18} />
      </button>

      <div className="sidebar-logo">
        <Logo />
      </div>

      <nav className="menu" aria-label="Módulos">
        {modulos.map((m) => (
          <button
            key={m.id}
            className={m.id === atual ? "menu-item ativo" : "menu-item"}
            onClick={() => onSelecionar(m.id)}
            aria-current={m.id === atual ? "page" : undefined}
            title={m.rotulo}
          >
            <Icone nome={m.icone} tamanho={20} />
            <span>{m.rotulo}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
