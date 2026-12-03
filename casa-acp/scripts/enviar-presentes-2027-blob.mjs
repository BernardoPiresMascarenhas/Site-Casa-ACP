// Envia arquivos da Coleção 2027 para o Vercel Blob, com os nomes exatos.
//
// Uso:
//   node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs            # só os 2 PDFs de gráfica Wire-O (impressão v3)
//   node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs --revisao  # os 6 versionados anteriores (3 preenchíveis v3 + 3 impressão v2)
//   node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs --todos    # os 9 originais + os 6 anteriores + os 2 de gráfica
//
// Nomes versionados já enviados não são sobrescritos: reenviá-los falha de propósito.
//
// Os arquivos versionados têm nome versionado e NUNCA são sobrescritos: por isso recebem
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

const MIME = {
  ".pdf": "application/pdf",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const UM_ANO = 60 * 60 * 24 * 365;
const UM_DIA = 60 * 60 * 24;

// Dezembro/2026: nome público versionado ← arquivo de origem.
// Os 3 preenchíveis vêm da revisão das clientes (v3); os 3 de impressão são o mesmo
// conteúdo dos originais (impressao-v2). Todos vão como application/octet-stream:
// o Safari do iPhone abre PDFs servidos como application/pdf no visualizador interno,
// mesmo com Content-Disposition: attachment; com octet-stream ele pede o download.
// O conteúdo binário e a extensão .pdf não mudam.
const REVISAO = [
  ["casa-acp-calendario-2027-preenchivel-v3.pdf", "revisao-dezembro/Casa_ACP_2027_Calendario_Preenchivel_Compatibilidade.pdf"],
  ["casa-acp-planner-2027-preenchivel-v3.pdf", "revisao-dezembro/Casa_ACP_2027_Planner_Preenchivel_Compatibilidade.pdf"],
  ["casa-acp-complementos-2027-preenchivel-v3.pdf", "revisao-dezembro/Casa_ACP_2027_Complementos_Preenchivel_Compatibilidade.pdf"],
  ["casa-acp-calendario-2027-impressao-v2.pdf", "casa-acp-calendario-2027-impressao.pdf"],
  ["casa-acp-planner-2027-impressao-v2.pdf", "casa-acp-planner-2027-impressao.pdf"],
  ["casa-acp-complementos-2027-impressao-v2.pdf", "casa-acp-complementos-2027-impressao.pdf"],
].map(([nome, origem]) => ({ nome, origem, cache: UM_ANO, mime: "application/octet-stream" }));

// Dezembro/2026 (2ª revisão): versões para gráfica com encadernação Wire-O (A4 + sangria de 3 mm)
// substituem os PDFs de impressão do calendário e do planner. Mesma estratégia: octet-stream,
// nome versionado, cache de 1 ano, conteúdo binário idêntico ao recebido.
const GRAFICA = [
  ["casa-acp-calendario-2027-impressao-v3.pdf", "revisao-impressao-grafica/Casa_ACP_2027_Calendario_Grafica_WireO (1).pdf"],
  ["casa-acp-planner-2027-impressao-v3.pdf", "revisao-impressao-grafica/Casa_ACP_2027_Planner_Grafica_WireO.pdf"],
].map(([nome, origem]) => ({ nome, origem, cache: UM_ANO, mime: "application/octet-stream" }));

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
].map((nome) => ({ nome, origem: nome, cache: UM_DIA, mime: MIME[path.extname(nome)] }));

const ARQUIVOS = process.argv.includes("--todos")
  ? [...ORIGINAIS, ...REVISAO, ...GRAFICA]
  : process.argv.includes("--revisao")
    ? REVISAO
    : GRAFICA;


if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("Defina BLOB_READ_WRITE_TOKEN antes de rodar (ver comentário no topo).");
  process.exit(1);
}

let base = "";
for (const { nome, origem, cache, mime } of ARQUIVOS) {
  const dados = await readFile(path.join(PASTA_LOCAL, origem));
  const sha = createHash("sha256").update(dados).digest("hex");
  const blob = await put(`${PREFIXO}/${nome}`, dados, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: !/-v\d\./.test(nome),
    contentType: mime,
    cacheControlMaxAge: cache,
  });
  base = blob.url.slice(0, blob.url.lastIndexOf("/"));
  console.log(`ok  ${nome}  ${dados.length} bytes  sha256 ${sha}`);
}

console.log(`\nNEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL=${base}`);
