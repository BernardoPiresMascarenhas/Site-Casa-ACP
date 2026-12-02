// Servidor de downloads APENAS PARA TESTES LOCAIS da página /presentes-2027.
//
// Serve os PDFs/PPTX direto da pasta original (ignorada pelo Git), sem copiar
// nada para public/ — assim os arquivos pesados não entram no repositório nem
// no pacote de deploy. Só entrega os nomes de arquivo da coleção: o briefing,
// a simulação e qualquer outro arquivo da pasta respondem 404.
//
// Uso (em um terminal separado do `npm run dev`):
//   node scripts/servir-presentes-2027.mjs
// e, em .env.development.local:
//   NEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL=http://localhost:4027
//
// Modo celular (uma única origem, sem localhost):
//   npm run build && npx next start -p 3000        (terminal 1)
//   MODO_CELULAR=1 node scripts/servir-presentes-2027.mjs   (terminal 2)
// Nesse modo o servidor entrega /downloads/presentes-2027/<arquivo> e repassa
// todo o resto para o Next em 127.0.0.1:3000. O build usa o padrão relativo
// /downloads/presentes-2027 (o .env.development.local não vale no build).
// Para expor na rede local: HOST=0.0.0.0. Veja docs/presentes-2027.md.
//
// Não usar em produção.

import { createServer, request as httpRequest } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PORTA = Number(process.env.PORTA_PRESENTES) || 4027;
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "assets-originais", "materiais-campanha-2027");

// Somente os arquivos públicos da coleção.
const PERMITIDO = /^casa-acp-(calendario|planner|complementos)-2027-(impressao|preenchivel|preenchivel-v2|preenchivel-v3|impressao-v2)\.pdf$|^casa-acp-(calendario|planner|complementos)-2027-editavel\.pptx$/;

// Os PDFs preenchíveis revisados (v2) ficam na subpasta de revisão, com os
// nomes originais enviados pelas clientes. Os arquivos NÃO são copiados nem renomeados.
const REVISAO = "revisao-dezembro";
const ORIGINAL_DA_REVISAO = {
  "casa-acp-calendario-2027-preenchivel-v2.pdf": "Casa_ACP_2027_Calendario_Preenchivel_Compatibilidade.pdf",
  "casa-acp-planner-2027-preenchivel-v2.pdf": "Casa_ACP_2027_Planner_Preenchivel_Compatibilidade.pdf",
  "casa-acp-complementos-2027-preenchivel-v2.pdf": "Casa_ACP_2027_Complementos_Preenchivel_Compatibilidade.pdf",
  "casa-acp-calendario-2027-preenchivel-v3.pdf": "Casa_ACP_2027_Calendario_Preenchivel_Compatibilidade.pdf",
  "casa-acp-planner-2027-preenchivel-v3.pdf": "Casa_ACP_2027_Planner_Preenchivel_Compatibilidade.pdf",
  "casa-acp-complementos-2027-preenchivel-v3.pdf": "Casa_ACP_2027_Complementos_Preenchivel_Compatibilidade.pdf",
  "casa-acp-calendario-2027-impressao-v2.pdf": "casa-acp-calendario-2027-impressao.pdf",
  "casa-acp-planner-2027-impressao-v2.pdf": "casa-acp-planner-2027-impressao.pdf",
  "casa-acp-complementos-2027-impressao-v2.pdf": "casa-acp-complementos-2027-impressao.pdf",
};

const MODO_CELULAR = process.env.MODO_CELULAR === "1";
const HOST = process.env.HOST || "127.0.0.1";
const PREFIXO = "/downloads/presentes-2027/";
const PORTA_NEXT = Number(process.env.PORTA_NEXT) || 3000;

const MIME = {
  pdf: "application/pdf",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

createServer((req, res) => {
  let caminhoUrl = new URL(req.url ?? "/", "http://localhost").pathname;

  if (MODO_CELULAR) {
    if (!caminhoUrl.startsWith(PREFIXO)) {
      // Tudo que não é download vai para o Next (site normal).
      const proxy = httpRequest(
        { host: "127.0.0.1", port: PORTA_NEXT, path: req.url, method: req.method, headers: req.headers },
        (resposta) => {
          res.writeHead(resposta.statusCode ?? 502, resposta.headers);
          resposta.pipe(res);
        },
      );
      proxy.on("error", () => res.writeHead(502).end("Next não está rodando na porta " + PORTA_NEXT));
      req.pipe(proxy);
      return;
    }
    caminhoUrl = caminhoUrl.slice(PREFIXO.length - 1);
  }

  const nome = decodeURIComponent(caminhoUrl.replace(/^\/+/, ""));

  if (!["GET", "HEAD"].includes(req.method ?? "") || !PERMITIDO.test(nome)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado");
    return;
  }

  const caminho = ORIGINAL_DA_REVISAO[nome] ? join(RAIZ, REVISAO, ORIGINAL_DA_REVISAO[nome]) : join(RAIZ, nome);
  let tamanho;
  try {
    tamanho = statSync(caminho).size;
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Arquivo ausente na pasta original");
    return;
  }

  res.writeHead(200, {
    "Content-Type": /-v\d\.pdf$/.test(nome) ? "application/octet-stream" : MIME[nome.split(".").pop()],
    "Content-Length": tamanho,
    "Content-Disposition": `attachment; filename="${nome}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(caminho).pipe(res);
}).listen(PORTA, HOST, () => {
  console.log(`[presentes-2027] ${MODO_CELULAR ? "Site + downloads" : "Downloads locais"} em http://${HOST}:${PORTA} (pasta: ${RAIZ})`);
});
