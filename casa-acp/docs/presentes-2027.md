# Campanha de Natal · Coleção 2027 — guia de operação

Página: `/presentes-2027` · Banner na home: logo após o Hero.
Toda a configuração fica em `lib/presentes2027.ts`.

> Documento interno. Não é servido pelo site (fica fora de `public/`).

---

## 1. Onde o site está hospedado hoje

Verificado em 25/11/2026 com `curl -I`:

| URL | Resposta |
|---|---|
| `http://casaacp.com.br/` | 308 → `https://casaacp.com.br/` (`server: Vercel`) |
| `https://casaacp.com.br/` | 308 → `https://www.casaacp.com.br/` (`server: Vercel`) |
| `https://www.casaacp.com.br/` | 200 (`server: Vercel`, `x-vercel-cache: HIT`) |

- **O domínio canônico real é `https://www.casaacp.com.br`.**
- **A produção atual responde pela Vercel**, não pelo cPanel. Antes de publicar,
  confirme com o responsável pela hospedagem qual ambiente vai receber o deploy
  (a seção 3 cobre os dois casos).

---

## 2. Arquivos para download (originais, sem nenhuma modificação)

Origem: `assets-originais/materiais-campanha-2027/` (pasta ignorada pelo Git).

| Arquivo | Bytes | SHA-256 |
|---|---:|---|
| casa-acp-calendario-2027-impressao.pdf | 11928293 | fdd4da924600d4fb46fb6b2acdc1f4b8bf5ba1110c22ddd19c9a8ea767c05b00 |
| casa-acp-calendario-2027-preenchivel.pdf | 12023770 | 7299089805856beedcfe2ec2b50142b944280038ce61c6dd98df2f9ee2963c3e |
| casa-acp-calendario-2027-editavel.pptx | 7872824 | 4daa9734189e3704839307f03648624af6f273de7552d393446f570b5a1c1b72 |
| casa-acp-planner-2027-impressao.pdf | 3840039 | c6c3197646c04d565cfc0f8f7013c82320ca0c3bd2d6261e2945da9fc98103ae |
| casa-acp-planner-2027-preenchivel.pdf | 3861553 | 206ea7680da05ea003ae5e2e8a7291e4f7a3db961b8ac90a369f2bd32b9ca59a |
| casa-acp-planner-2027-editavel.pptx | 4533022 | 6874314b7740fe73275500a661e61a71088e31e37d9032014b5bd3d29a34cf5b |
| casa-acp-complementos-2027-impressao.pdf | 1151442 | 0423e02bd687a8d0a2eb05b47b10cdd119e7651bdde080cd54a749abe662ce3e |
| casa-acp-complementos-2027-preenchivel.pdf | 1155743 | 69314fb3a94ee93e2159a543b9a2b8fad9e8804c9842f405bae9d558b2cdb95e |
| casa-acp-complementos-2027-editavel.pptx | 31519 | 4b6fe083d0d2cbca9c1083b4dbce926adcde87562784072dd0be2075a6a07874 |

Total: ~46 MB (9 arquivos). O PDF de impressão dos complementos foi entregue em 25/11/2026.

**Nunca** reexporte, comprima, "otimize" ou passe os PDFs por conversores: isso
pode apagar os campos preenchíveis (calendário: 365 campos, planner: 80,
complementos: 11).

Não publique: `Briefing_e_textos_para_site.txt`, `Casa_ACP_Simulacao_Pagina_Site_2027.docx`,
os banners `.jpg.jpeg` originais nem qualquer ZIP do kit.

### Se algum arquivo for substituído

1. Coloque o arquivo novo em `assets-originais/materiais-campanha-2027/`, com o mesmo nome.
2. Calcule tamanho e hash: `stat -c %s ARQUIVO && sha256sum ARQUIVO`.
3. Atualize `bytes` e `sha256` do item em `lib/presentes2027.ts` e a tabela acima.
4. Envie o arquivo novo para o armazenamento de produção (seção 3).

Para desativar temporariamente um botão sem gerar link quebrado, use
`disponivel: false` no item correspondente.

---

## 3. Publicar os arquivos

Os botões apontam para `DOWNLOADS_BASE_URL + "/" + nome do arquivo`.
Padrão de produção: **`/downloads/presentes-2027`** (mesmo domínio).
Para usar outro endereço (ex.: CDN), defina antes do build:

```
NEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL=https://exemplo.com/pasta
```

A pasta `public/downloads/` está no `.gitignore` de propósito, para que os
arquivos pesados não entrem no repositório por engano.

### 3A. Se a produção continuar na Vercel

**Em uso desde 26/11/2026:** Blob store `casa-acp-downloads` (público, região `gru1`),
ligado ao projeto `site-casa-acp`. Variável em Production e Preview:
`NEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL=https://i38lxrojt9ommk6j.public.blob.vercel-storage.com/presentes-2027`.
Para (re)enviar arquivos: `node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs`
(o `BLOB_READ_WRITE_TOKEN` vem de `npx vercel env pull`). Os links ganham
`?download=1` automaticamente, porque o atributo `download` não vale entre domínios.

Opção recomendada: **Vercel Blob** (ou outro storage com CDN, como Cloudflare R2).
1. Envie os 9 arquivos com os nomes exatos da tabela, com leitura pública.
2. Configure em *Project → Settings → Environment Variables* (Production):
   `NEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL=<URL pública da pasta>`.
3. Faça um novo deploy (variáveis `NEXT_PUBLIC_` são fixadas no build).

Alternativa simples: versionar os arquivos em `public/downloads/presentes-2027/`
(tire a linha `/public/downloads/` do `.gitignore`). A Vercel serve esses
arquivos pela CDN, sem passar por função, mas o repositório cresce ~45 MB.

Nos dois casos, cada download conta na transferência de dados do plano Vercel
(no plano Hobby, 100 GB/mês, o que dá cerca de 2.000 downloads do kit completo).

### 3B. Se a produção for o cPanel (Phusion Passenger)

O objetivo é que o **Apache/LiteSpeed** entregue os arquivos sem acordar o
processo Node. Isso depende de como o app Node foi montado no cPanel, por isso
**teste antes de confiar**.

1. No Gerenciador de Arquivos, abra a raiz do domínio (geralmente `public_html/`
   ou o diretório indicado em *Setup Node.js App → Application URL*).
2. Crie `downloads/presentes-2027/` e envie os 9 arquivos (modo binário, se usar FTP).
3. Dentro de `downloads/presentes-2027/`, crie um `.htaccess`:

   ```apache
   # Downloads estáticos da Coleção 2027
   Options -Indexes
   AddType application/pdf .pdf
   AddType application/vnd.openxmlformats-officedocument.presentationml.presentation .pptx
   <IfModule mod_headers.c>
     <FilesMatch "\.(pdf|pptx)$">
       Header set Content-Disposition "attachment"
       Header set X-Content-Type-Options "nosniff"
       Header set Cache-Control "public, max-age=604800"
     </FilesMatch>
   </IfModule>
   # Se o Passenger estiver ativo na raiz, desliga-o só nesta pasta:
   <IfModule mod_passenger.c>
     PassengerEnabled off
   </IfModule>
   ```

   Se o servidor recusar a diretiva `PassengerEnabled` (erro 500), remova o
   bloco `<IfModule mod_passenger.c>` e refaça o teste do passo 4.

4. **Verifique quem está respondendo:**

   ```bash
   curl -sI https://www.casaacp.com.br/downloads/presentes-2027/casa-acp-planner-2027-impressao.pdf
   ```

   - Esperado: `HTTP 200`, `Content-Type: application/pdf`,
     `Content-Disposition: attachment`, `Last-Modified` e `Accept-Ranges: bytes`,
     sem cabeçalhos do Next (`x-nextjs-*`, `Vary: RSC…`).
   - `404` com o HTML do site significa que o Node respondeu: a pasta está no
     lugar errado ou o Passenger está interceptando. Não publique o banner até resolver.

5. **Confira a integridade:** baixe cada arquivo e compare com a tabela:
   `sha256sum *.pdf *.pptx`.

6. Confirme que a listagem está bloqueada: `https://www.casaacp.com.br/downloads/presentes-2027/`
   deve responder 403/404, nunca uma lista de arquivos.

---

## 4. Testar localmente (sem copiar arquivos para o projeto)

1. Terminal 1, servidor de downloads só para testes (entrega apenas os 9 nomes
   públicos, direto da pasta original):
   ```bash
   node scripts/servir-presentes-2027.mjs
   ```
2. O arquivo `.env.development.local` (ignorado pelo Git) já aponta para ele:
   ```
   NEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL=http://localhost:4027
   ```
   Ele só é lido pelo `next dev`. O `next build` ignora esse arquivo, então
   o build de produção continua apontando para `/downloads/presentes-2027`.
3. Terminal 2: `npm run dev` e abra `http://localhost:3000/presentes-2027`.

---

## 5. Retirar o banner da home depois do Natal

Em `lib/presentes2027.ts`:

```ts
export const BANNER_HOME_ATIVO = false;
```

Build e deploy. A página `/presentes-2027` continua no ar e indexável durante
2027. Não há expiração automática.

---

## 6. Checklist antes de publicar

- [ ] Aprovação visual das clientes (desktop e celular).
- [ ] Autorização e fidelidade das citações de Carl Rogers (o briefing cita
      `notas-editoriais-internas.txt`, que **não veio no kit**).
- [ ] Ambiente de produção confirmado (Vercel ou cPanel) e arquivos enviados (seção 3).
- [ ] Hashes conferidos depois do upload.
- [ ] Os 9 links testados em janela anônima, no computador e no celular.
- [ ] Um campo preenchido e salvo em cada PDF preenchível, reaberto no Adobe Acrobat Reader.
- [ ] Prévia de compartilhamento conferida (WhatsApp / Facebook Sharing Debugger).

---

## 7. Revisão de dezembro/2026 (prévia local — NÃO publicada)

Origem: `assets-originais/materiais-campanha-2027/revisao-dezembro/` (ignorada pelo Git).
Os 3 PDFs preenchíveis foram substituídos por versões revisadas de compatibilidade
(mesmas páginas e campos; o AcroForm agora declara `/DR` e `/DA` com Helvetica, que os
leitores móveis costumam exigir). Os arquivos **não foram alterados**; só ganharam nomes versionados.

| Nome público (novo) | Arquivo recebido | Bytes | SHA-256 |
|---|---|---:|---|
| casa-acp-calendario-2027-preenchivel-v2.pdf | Casa_ACP_2027_Calendario_Preenchivel_Compatibilidade.pdf | 12027079 | b710bdb631cb9f8a8afc8bfbdc9c2b001a73d42470dd4eb7ef10931145ca238f |
| casa-acp-planner-2027-preenchivel-v2.pdf | Casa_ACP_2027_Planner_Preenchivel_Compatibilidade.pdf | 3862500 | 42da9b3fb4d03e63780f74890482260f9829fe89a5a52116c500b4fa9335844b |
| casa-acp-complementos-2027-preenchivel-v2.pdf | Casa_ACP_2027_Complementos_Preenchivel_Compatibilidade.pdf | 1156108 | 38c6952bdbdca1b812f7965c494a2031d0bc3cc8a9e6d949bcd841d99c628157 |

**Restauração.** Nada foi apagado: as versões antigas continuam na pasta original, no Blob e em
`lib/presentes2027.ts` com `exibir: false`. Para voltar ao estado anterior, troque `exibir`
(antigas `true`, `-v2` `false`). Os PPTX também estão com `exibir: false`; para
reexibi-los basta `true` (e ajustar os textos da página). A retirada do PowerPoint é
**proposta para validação das clientes**.

**Impressão.** Existe um único PDF de impressão por categoria (A4, sem sangria/marcas); não há
arquivo separado para gráfica. Por isso há só o botão "Imprimir (PDF)". Se as clientes enviarem
uma versão de gráfica, basta incluir um novo item em `arquivos`.

### Deploy futuro (a fazer só com aprovação)

1. `npx vercel env pull .env.local` e `node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs`
   (envia apenas os 3 `-v2`, com `cacheControlMaxAge` de 1 ano; nomes versionados não são sobrescritos).
2. Deploy normal. A variável `NEXT_PUBLIC_PRESENTES_2027_DOWNLOADS_URL` não muda.
3. Conferir após o deploy:
   ```bash
   B=https://i38lxrojt9ommk6j.public.blob.vercel-storage.com/presentes-2027
   for n in calendario planner complementos; do
     curl -sI "$B/casa-acp-$n-2027-preenchivel-v2.pdf?download=1" | grep -i -E "^(HTTP|content-type|content-disposition|content-length|cache-control)"
     curl -s "$B/casa-acp-$n-2027-preenchivel-v2.pdf?download=1" | sha256sum
   done
   ```
   Esperado: `200`, `application/pdf`, `attachment`, tamanhos e hashes da tabela acima.
   Confirme também que a página servida (`curl -s https://www.casaacp.com.br/presentes-2027 | grep -o 'preenchivel-v2'`) aponta para os `-v2`.
4. Cache: como as URLs são novas, nenhum cache antigo as atinge; o HTML da página é revalidado pela Vercel a cada deploy. Nenhum cache global foi alterado.

### Teste em celular real (prévia local, uma única origem)

```bash
npm run build && npx next start -p 3000                 # terminal 1
MODO_CELULAR=1 HOST=0.0.0.0 node scripts/servir-presentes-2027.mjs   # terminal 2 (porta 4027)
```
O servidor entrega só os 9 nomes públicos + `-v2` e repassa o resto ao Next. O build usa o
caminho relativo `/downloads/presentes-2027`, então não há URL `localhost` na página.
- **Acesso do celular:** o IP do WSL (172.x) não é alcançável pela rede Wi-Fi. Use um túnel
  temporário (ex.: `npx cloudflared tunnel --url http://localhost:4027`) ou, no Windows
  (PowerShell admin), `netsh interface portproxy add v4tov4 listenport=4027 listenaddress=0.0.0.0 connectport=4027 connectaddress=<IP do WSL>`
  + regra de firewall para a porta 4027, e abra `http://<IP do Windows na rede>:4027/presentes-2027`.
  Encerre o túnel/remova o portproxy ao terminar.
- **Roteiro manual:** abrir a página; baixar os 3 PDFs; abrir no Adobe Acrobat Reader; preencher campos
  diferentes; digitar "Reunião, organização, reflexão, coração, manhã e experiência"; salvar; fechar
  completamente; reabrir e conferir; testar a navegação mensal do planner.

### Publicado em produção (02/12/2026)

Os 3 PDFs `-v2` estão no Blob (`presentes-2027/`), com `Content-Type: application/pdf`,
`Content-Disposition: attachment` (via `?download=1`), `Cache-Control: public, max-age=31536000`
e hashes conferidos com a tabela acima. Os 9 arquivos anteriores continuam intactos no Blob.

### Como restaurar os PDFs anteriores (se o teste em celular real apontar problema)

Nada precisa ser reenviado: os arquivos antigos seguem no Blob com as URLs originais.

1. Em `lib/presentes2027.ts`, em cada categoria (calendário, planner, complementos):
   - no item `...-preenchivel-v2.pdf`, troque para `exibir: false`;
   - no item `...-preenchivel.pdf` (versão anterior), troque `exibir: false` para `exibir: true`.
2. Se quiser também reexibir o PowerPoint, troque `exibir: false` por `true` nos itens `.pptx`
   (e reinclua o texto "Para editar a diagramação" na página, que foi removido).
3. `npx tsc --noEmit && npm run build`, commit e push (a Vercel faz o deploy).
4. Alternativa mais rápida: `git revert <commit desta atualização>` e push.
5. Não apague os `-v2` do Blob: como o nome é versionado, mantê-los não atrapalha e
   permite voltar à revisão depois.

---

## 8. Downloads como `application/octet-stream` (03/12/2026)

**Problema:** no Safari do iPhone, o toque simples em PDF servido como `application/pdf` abria o
visualizador interno (só o toque longo oferecia "Baixar arquivo"), mesmo com
`Content-Disposition: attachment`. Teste em iPhone real: com `application/octet-stream` o toque
simples mostra a confirmação nativa de download.

**Solução (sem API, proxy ou JavaScript):** os 6 PDFs públicos são servidos direto do Blob como
`application/octet-stream` + `Content-Disposition: attachment`, com a extensão `.pdf` e o conteúdo
binário idênticos aos originais. Como o `-v2` antigo tem cache de 1 ano, usamos nomes novos:

| Nome público atual | Origem | SHA-256 |
|---|---|---|
| casa-acp-calendario-2027-preenchivel-v3.pdf | revisão de dezembro | b710bdb6…145ca238f |
| casa-acp-planner-2027-preenchivel-v3.pdf | revisão de dezembro | 42da9b3f…5844b |
| casa-acp-complementos-2027-preenchivel-v3.pdf | revisão de dezembro | 38c6952b…628157 |
| casa-acp-calendario-2027-impressao-v2.pdf | original de impressão | fdd4da92…05b00 |
| casa-acp-planner-2027-impressao-v2.pdf | original de impressão | c6c31976…103ae |
| casa-acp-complementos-2027-impressao-v2.pdf | original de impressão | 0423e02b…662ce3e |

(Hashes completos em `lib/presentes2027.ts`.) Todos os nomes anteriores (originais, `-v2`) continuam
no Blob como `application/pdf` e na configuração com `exibir: false`.

Envio: `node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs` (sem sobrescrita nos nomes versionados).

### Verificação após o deploy
```bash
B=https://i38lxrojt9ommk6j.public.blob.vercel-storage.com/presentes-2027
for f in casa-acp-{calendario,planner,complementos}-2027-{preenchivel-v3,impressao-v2}.pdf; do
  curl -sI "$B/$f?download=1" | grep -i -E "^(HTTP|content-type|content-disposition)"
  curl -s "$B/$f?download=1" | sha256sum
done
```
Esperado: `200`, `application/octet-stream`, `attachment; filename="<nome>"` e os hashes acima.

### Como restaurar (se algo falhar)
- Voltar ao `application/pdf` com download direto: em `lib/presentes2027.ts`, `exibir: false` nos itens
  `-v3`/`-impressao-v2` e `exibir: true` nos itens `-v2` (preenchíveis) e originais (impressão). Commit e push.
- Voltar às versões de novembro: além disso, `exibir: true` nos `...-preenchivel.pdf` e `false` nos `-v2`.
- Ou `git revert` do commit desta alteração. Nada precisa ser reenviado ao Blob.


---

## 9. Impressão em gráfica com encadernação Wire-O (03/12/2026)

As clientes aprovaram e enviaram versões próprias para gráfica do calendário e do planner.
Origem: `assets-originais/materiais-campanha-2027/revisao-impressao-grafica/` (ignorada pelo Git).
Os arquivos **não foram alterados**; só ganharam nomes versionados.

| Nome público (novo) | Arquivo recebido | Bytes | SHA-256 |
|---|---|---:|---|
| casa-acp-calendario-2027-impressao-v3.pdf | Casa_ACP_2027_Calendario_Grafica_WireO (1).pdf | 11215645 | 9e0f05b6118675ce7b7cc7b966d96ddc79a9518c6f34cbc8af9753d1220341f7 |
| casa-acp-planner-2027-impressao-v3.pdf | Casa_ACP_2027_Planner_Grafica_WireO.pdf | 4078783 | 1a4073afab198680c66a84bd247eb71363ab0b4de952e68cfba00e5c291c6f7b |

Conferência dos PDFs: abrem sem erro, sem senha e sem campos de formulário. O calendário tem 14
páginas de 303 × 216 mm (A4 horizontal + 3 mm de sangria, TrimBox A4); o planner tem 30 páginas de
216 × 303 mm (A4 vertical + 3 mm de sangria; o arquivo não declara TrimBox). O formato final
continua A4 na mesma orientação, por isso o texto "Imprima em A4, na orientação indicada" e os
detalhes dos cartões não mudaram.

Mesma estratégia da seção 8: `application/octet-stream`, `Content-Disposition: attachment` (via
`?download=1`), `Cache-Control: public, max-age=31536000`, extensão `.pdf`, sem sobrescrita.
Envio: `node --env-file=.env.local scripts/enviar-presentes-2027-blob.mjs` (padrão: só estes 2;
`--revisao` reenvia os 6 da seção 8, `--todos` envia tudo).

**Não mudaram:** os 3 preenchíveis `-v3` e o PDF de impressão dos complementos (`impressao-v2`).

### Verificação
```bash
B=https://i38lxrojt9ommk6j.public.blob.vercel-storage.com/presentes-2027
for f in casa-acp-{calendario,planner}-2027-impressao-v3.pdf; do
  curl -sI "$B/$f?download=1" | grep -i -E "^(HTTP|content-type|content-disposition|content-length|cache-control)"
  curl -s "$B/$f?download=1" | sha256sum
done
```

### Como restaurar
Nada precisa ser reenviado: os `impressao-v2` (A4 doméstico) e os originais continuam no Blob.
Em `lib/presentes2027.ts`, no calendário e no planner, troque para `exibir: false` o item
`...-impressao-v3.pdf` e remova o `exibir: false` do item `...-impressao-v2.pdf`. Commit e push
(ou `git revert` do commit desta alteração).
