import { pedir } from "../../shared/api/http";

const json = (corpo) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(corpo),
});

export const entrar = (email, senha) => pedir("/auth/login", json({ email, senha }));
export const sair = () => pedir("/auth/logout", { method: "POST" });
export const quemEstaLogado = () => pedir("/auth/eu");
