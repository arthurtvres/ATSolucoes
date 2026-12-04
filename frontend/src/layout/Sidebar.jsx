import Icone from "../shared/components/Icone";
import Logo from "./Logo";

// Menu lateral: módulos e, embaixo do módulo aberto, as seções dele.
export default function Sidebar({ modulos, atual, secao, onNavegar, recolhido, onAlternarRecolhido }) {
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
        {modulos.map((m) => {
          const aberto = m.id === atual;
          return (
            <div key={m.id} className="menu-grupo">
              <button
                className={aberto ? "menu-item ativo" : "menu-item"}
                onClick={() => onNavegar(m.id)}
                title={m.rotulo}
              >
                <Icone nome={m.icone} tamanho={20} />
                <span>{m.rotulo}</span>
              </button>

              {aberto && m.secoes?.length > 0 && (
                <div className="submenu">
                  {m.secoes.map((s) => (
                    <button
                      key={s.id}
                      className={s.id === secao ? "submenu-item ativo" : "submenu-item"}
                      onClick={() => onNavegar(m.id, s.id)}
                      aria-current={s.id === secao ? "page" : undefined}
                      title={s.rotulo}
                    >
                      <Icone nome={s.icone} tamanho={16} />
                      <span>{s.rotulo}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
