import { useState } from "react";
import Icone from "../../shared/components/Icone";
import "./login.css";

// Tela de entrada: e-mail e senha. Simples e com mensagens claras.
export default function TelaLogin({ onEntrar, aviso }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState(null);

  async function enviar(evento) {
    evento.preventDefault();
    if (!email.trim() || !senha) {
      setErro("Preencha o e-mail e a senha.");
      return;
    }
    setEntrando(true);
    setErro(null);
    try {
      await onEntrar(email.trim(), senha);
    } catch (e) {
      setErro(e.message);
      setSenha("");
    } finally {
      setEntrando(false);
    }
  }

  return (
    <div className="login-fundo">
      <form className="login-card" onSubmit={enviar} noValidate>
        <img className="login-logo" src="/logo.svg" alt="AT Soluções" />
        <h1>Entrar no sistema</h1>
        <p className="login-sub">Use o e-mail e a senha que você recebeu.</p>

        {aviso && !erro && <p className="login-aviso">{aviso}</p>}
        {erro && (
          <p className="login-erro" role="alert">
            {erro}
          </p>
        )}

        <label className="login-campo">
          <span>E-mail</span>
          <input
            type="email"
            autoComplete="username"
            placeholder="seuemail@empresa.com.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </label>

        <label className="login-campo">
          <span>Senha</span>
          <div className="login-senha">
            <input
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            <button
              type="button"
              className="login-olho"
              onClick={() => setMostrarSenha((v) => !v)}
              title={mostrarSenha ? "Esconder senha" : "Mostrar senha"}
              aria-label={mostrarSenha ? "Esconder senha" : "Mostrar senha"}
            >
              <Icone nome={mostrarSenha ? "olhoFechado" : "olho"} tamanho={18} />
            </button>
          </div>
        </label>

        <button type="submit" className="botao botao-primario login-botao" disabled={entrando}>
          {entrando ? "Entrando..." : "Entrar"}
        </button>

        <p className="login-ajuda">Esqueceu a senha? Fale com o responsável pelo sistema.</p>
      </form>
    </div>
  );
}
