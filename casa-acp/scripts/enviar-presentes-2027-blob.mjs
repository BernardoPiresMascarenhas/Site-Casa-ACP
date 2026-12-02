// Envia arquivos da Coleção 2027 para o Vercel Blob, com os nomes exatos.
//
// Uso:
//   node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs            # só os 3 PDFs preenchíveis v2 (revisão de dezembro)
//   node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs --todos    # os 9 arquivos originais + os 3 v2
//
// Os arquivos v2 têm nome versionado e NUNCA são sobrescritos: por isso recebem
// cache longo (1 ano, imutável na prática). Os nomes antigos continuam no Blob.
//
// O token fica em Vercel → Storage → (seu Blob store) → .env.local / Settings.
// Ao final, o script imprime o valor para NEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL.

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

const PASTA_LOCAL = "assets-originais/materiais-campanha-2027";
const PREFIXO = "presentes-2027";

const UM_ANO = 60 * 60 * 24 * 365;
const UM_DIA = 60 * 60 * 24;

// Revisão de dezembro/2026: nome público versionado ← arquivo recebido das clientes.
const REVISAO = [
  ["casa-acp-calendario-2027-preenchivel-v2.pdf", "revisao-dezembro/Casa_ACP_2027_Calendario_Preenchivel_Compatibilidade.pdf"],
  ["casa-acp-planner-2027-preenchivel-v2.pdf", "revisao-dezembro/Casa_ACP_2027_Planner_Preenchivel_Compatibilidade.pdf"],
  ["casa-acp-complementos-2027-preenchivel-v2.pdf", "revisao-dezembro/Casa_ACP_2027_Complementos_Preenchivel_Compatibilidade.pdf"],
].map(([nome, origem]) => ({ nome, origem, cache: UM_ANO }));

const ORIGINAIS = [
  "casa-acp-calendario-2027-impressao.pdf",
  "casa-acp-calendario-2027-preenchivel.pdf",
  "casa-acp-calendario-2027-editavel.pptx",
  "casa-acp-planner-2027-impressao.pdf",
  "casa-acp-planner-2027-preenchivel.pdf",
  "casa-acp-planner-2027-editavel.pptx",
  "casa-acp-complementos-2027-impressao.pdf",
  "casa-acp-complementos-2027-preenchivel.pdf",
  "casa-acp-complementos-2027-editavel.pptx",
].map((nome) => ({ nome, origem: nome, cache: UM_DIA }));

const ARQUIVOS = process.argv.includes("--todos") ? [...ORIGINAIS, ...REVISAO] : REVISAO;

const MIME = {
  ".pdf": "application/pdf",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("Defina BLOB_READ_WRITE_TOKEN antes de rodar (ver comentário no topo).");
  process.exit(1);
}

let base = "";
for (const { nome, origem, cache } of ARQUIVOS) {
  const dados = await readFile(path.join(PASTA_LOCAL, origem));
  const sha = createHash("sha256").update(dados).digest("hex");
  const blob = await put(`${PREFIXO}/${nome}`, dados, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: !nome.includes("-v2."),
    contentType: MIME[path.extname(nome)],
    cacheControlMaxAge: cache,
  });
  base = blob.url.slice(0, blob.url.lastIndexOf("/"));
  console.log(`ok  ${nome}  ${dados.length} bytes  sha256 ${sha}`);
}

console.log(`\nNEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL=${base}`);
