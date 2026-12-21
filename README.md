# Vaga Certa

Sistema web de gestão de estacionamentos privados, com controle de vagas, veículos e operações do dia a dia.

## 🚧 Status

**Primeira versão funcional** — API e telas completas (operação, cadastros, administração e histórico), rodando via Docker. Pronta para testes internos e demonstração; antes de uso com clientes reais, veja [Próximos passos](#-próximos-passos) (hospedagem com HTTPS e backups).

> 🚀 **Quer só usar o sistema?** Vá direto para [Como iniciar o projeto](#como-iniciar).

## ✨ Funcionalidades

**Operação (administrador e porteiro)**
- **Painel de vagas** em tempo real: livres, ocupadas e em manutenção, com **ícone do tipo de veículo** (carro, moto, van, caminhão) em cada vaga; nas ocupadas, placa, **cronômetro** (hh:mm:ss) e **valor a pagar até o momento**; atualiza sozinho a cada 15 s
  - Duas visões, com os mesmos totalizadores no topo: **Grade** (cartões) e **Mapa** (a planta do estacionamento montada pelo administrador, com cada vaga no seu lugar). Cada navegador lembra a escolha do botão **Grade | Mapa**
- **Entrada:** busca pela placa; se não estiver cadastrada, cadastro rápido do cliente e do veículo na hora; só oferece vagas livres do tipo certo
- **Saída:** mostra permanência e **valor calculado** antes de confirmar; nas saídas cobradas, o operador escolhe a **forma de pagamento** (dinheiro, Pix, débito ou crédito) e, em dinheiro, informa o valor recebido para ver o **troco**. Se o valor mudar entre a prévia e a confirmação (virou a hora), a saída é recusada e o novo valor aparece para conferir
- **Abertura e fechamento de caixa:** cada operador abre o **próprio caixa** no início do turno, informando o **fundo de troco**; saídas cobradas só são aceitas com o caixa aberto (dá para abrir na própria tela de saída). O caixa mostra o recebido em cada forma de pagamento e o **dinheiro esperado na gaveta** (fundo + recebido em dinheiro). No fechamento, o operador informa o **dinheiro contado** e o sistema mostra se **confere**, **sobra** ou **falta**, com campo de observações. O administrador vê os turnos de todos e pode fechar o caixa de qualquer operador
- **Estacionados agora** (com cronômetro, valor até agora e o total se todos saíssem) e **histórico** com filtros por placa, status e período
- **Caixa:** quanto foi recebido no período escolhido (**data inicial** e **data final**, com atalhos: hoje, ontem, últimos 7 dias, este mês e mês passado; até 366 dias), número de saídas, ticket médio, divisão por tipo de veículo, por **forma de pagamento** e por operador, lista das saídas (com a forma de pagamento) e quanto os estacionados pagariam se saíssem agora
- **Cadastros** de clientes e veículos, com busca, validação de CPF e placa (antiga e Mercosul) e transferência de dono
- **Mensalistas:** contrato mensal por cliente, cobrindo um ou mais veículos dele (um por vez entra como mensalista; os demais pagam como avulsos). O vencimento é todo mês no dia do início. A mensalidade é recebida no **caixa do operador** (com forma de pagamento e troco) e pode quitar vários meses de uma vez; a tela mostra quem está **em dia**, **na carência** ou **atrasado**. Na entrada o operador vê a situação do contrato; na saída o mensalista em dia ou na carência sai **sem cobrança**, e o atrasado paga como avulso, a menos que quite a mensalidade antes de sair. As mensalidades entram no fechamento de caixa, no resumo do caixa e no relatório financeiro (à parte da receita das saídas)

**Administração (somente administrador)**
- **Vagas:** criar, editar, manutenção e exclusão
- **Mapa do estacionamento:** no próprio Painel de vagas, na visão Mapa, o botão **Configurar mapa** abre uma grade quadriculada (até 40×40) onde o administrador posiciona as vagas (clicando ou arrastando), desenha **corredores** e marca **entrada** e **saída**; "Posicionar todas" coloca as vagas que faltam nos quadros vazios. As informações de cada vaga (número, tipo, status, placa, tempo e valor) vêm do sistema automaticamente
- **Usuários:** criar porteiros/administradores, trocar senha, desativar
- **Tabela de preços** por tipo de veículo, com simulação de valores
- **Relatórios** (menu *Relatórios*), todos para o período escolhido (mesmos atalhos do Caixa; até 366 dias; as três telas compartilham as datas), com **exportação de cada tabela para CSV** (abre direto no Excel) e **impressão**:
  - **Financeiro:** receita, ticket médio, média por dia e **comparação com o período anterior** de mesma duração; gráfico de receita por dia; divisão por tipo de veículo, por tempo de permanência e por operador; as 10 maiores cobranças; quanto os estacionados agora ainda vão pagar
  - **Operacional:** entradas, saídas, permanência média, **ocupação média** e **pico de veículos simultâneos**; gráficos de movimento por dia e por **hora do dia** (horários de pico); divisão por tipo e por tempo de permanência; produção de cada operador; uso de cada vaga (vezes usada, tempo e % ocupada)
  - **Informativo:** clientes e veículos cadastrados (e novos no período), quantos clientes estacionaram, situação das vagas por tipo, usuários ativos e os **10 clientes mais frequentes**
- Cancelar entradas lançadas por engano e excluir cadastros sem histórico
- **Mensalistas:** criar, editar (veículos, valor, carência) e encerrar contratos; o porteiro consulta e recebe mensalidades

**Geral:** visual neutro e sóbrio (tons de cinza com destaque em azul) com **tema claro e escuro** (segue o sistema ou o botão ☀/☾, e lembra a escolha); funciona no computador e no celular; textos em português; o banco impede dois veículos na mesma vaga mesmo com cliques simultâneos.

## 📁 Estrutura do projeto

```
Vaga Certa/
├── frontend/             # Aplicação web (Vite + Vue 3 + TypeScript + PrimeVue)
│   ├── src/
│   │   ├── App.vue
│   │   ├── main.ts       # Inicialização: Pinia, rotas, PrimeVue (tema Aura, textos em pt-BR)
│   │   ├── router/       # Rotas e proteção por login/papel
│   │   ├── stores/       # Estado global (Pinia): sessão do usuário
│   │   ├── layouts/      # Layout com menu (lateral no computador, gaveta no celular)
│   │   ├── views/        # Telas (admin/ = vagas, usuários e preços; relatorios/ = os três relatórios)
│   │   ├── components/   # Diálogos de entrada/saída e mapa do painel e seu editor (operacao/), cadastro (cadastros/)
│   │   ├── composables/  # Lógica reutilizável: listas paginadas, atualização periódica, tela pequena
│   │   ├── services/     # Cliente da API, sessão e funções de cada recurso
│   │   ├── types/        # Tipos do domínio (cópia de backend/src/domain)
│   │   ├── tema.ts       # Tema PrimeVue (neutro: cinza + azul sóbrio, claro/escuro)
│   │   ├── styles/       # CSS global e tokens de design (--vc-*: cores, sombras, status)
│   │   ├── utils/        # Formatação, máscaras, validação de CPF/placa, simulação de preço, textos pt-BR
│   │   └── assets/       # Imagens, ícones etc.
│   ├── index.html
│   ├── package.json
│   └── tsconfig*.json
├── backend/              # API (NestJS + Node + TypeScript)
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── app.controller.ts
│   │   ├── app.service.ts
│   │   ├── app.setup.ts  # Prefixo /api, CORS e validação (usado também nos testes)
│   │   ├── domain/       # Entidades e tipos do domínio
│   │   ├── config/       # Validação das variáveis de ambiente
│   │   ├── auth/         # Login JWT, guards e decorators (@Publica, @Papeis)
│   │   ├── usuarios/     # Gestão de usuários (somente admin)
│   │   ├── vagas/        # Cadastro de vagas
│   │   ├── clientes/     # Cadastro de clientes
│   │   ├── veiculos/     # Cadastro de veículos
│   │   ├── precos/       # Tabela de preços
│   │   ├── mapa/         # Mapa do estacionamento (grade com vagas, corredores, entrada e saída)
│   │   ├── registros/    # Entrada, saída, cancelamento, histórico e cálculo do valor
│   │   ├── caixas/       # Abertura e fechamento de caixa (turnos) e totais por forma de pagamento
│   │   ├── mensalistas/  # Contratos de mensalistas, mensalidades e regra de cobertura/carência
│   │   ├── relatorios/   # Relatórios financeiro, operacional e informativo (cálculos em funções puras)
│   │   ├── common/       # Validação de CPF/placa, paginação, erros, conversores
│   │   ├── inicializacao/ # Criação do primeiro administrador num banco vazio
│   │   └── prisma/       # PrismaService (acesso ao banco no Nest)
│   ├── prisma/
│   │   ├── schema.prisma # Modelos do banco (Prisma 7 + PostgreSQL)
│   │   ├── migrations/   # Histórico de alterações do banco
│   │   └── seed.ts       # Dados iniciais
│   ├── test/
│   └── package.json
├── devops/
│   ├── docker-compose.yml  # Banco, API e frontend
│   ├── .env.example        # Variáveis do sistema completo (copie para .env)
│   ├── backend/Dockerfile  # API: aplica migrations ao iniciar
│   └── frontend/           # Dockerfile + nginx.conf (serve o app e repassa /api)
├── .github/workflows/
│   └── ci.yml            # Build, lint, testes e imagens Docker a cada push/PR
├── scripts/aviso-dev.mjs # Mostra o endereço no fim do npm run dev
└── package.json          # Atalhos da raiz: npm run dev (API + telas), testes, Docker
```

## 🛠️ Tecnologias

**Frontend**
- Vite + Vue 3 + TypeScript
- PrimeVue 4 (componentes, tema Aura personalizado em `src/tema.ts`) + PrimeIcons 7 — versões com licença MIT
- Fonte Inter (empacotada no app, licença OFL)
- Vue Router + Pinia
- Vitest (testes)

**Backend**
- NestJS 11 + Node.js 22 + TypeScript
- Prisma ORM 7 + PostgreSQL 17
- Autenticação JWT + senhas com bcrypt
- Jest + Supertest (testes)

**Infraestrutura**
- Docker / Docker Compose
- GitHub Actions

<a id="como-iniciar"></a>

## ▶️ Como iniciar o projeto

O sistema roda inteiro no **Docker** (banco, API e telas). Escolha o seu caso:

- [Já instalei antes — só quero ligar](#dia-a-dia-ligar-e-desligar)
- [Primeira vez neste computador](#primeira-vez-neste-computador)
- [Baixei atualizações do código](#depois-de-atualizar-o-código-git-pull)

> Todos os comandos abaixo são digitados num terminal **aberto na pasta do projeto** (`Vaga-Certa`).
> No VS Code: menu **Terminal → Novo Terminal**. No Windows Explorer: abra a pasta, clique na barra de endereço, digite `powershell` e Enter.

### Dia a dia: ligar e desligar

1. **Abra o Docker Desktop** (menu Iniciar) e espere aparecer **"Engine running"** no rodapé.
2. No terminal, na pasta do projeto:

   ```bash
   docker compose -f devops/docker-compose.yml up -d
   ```

3. Acesse **http://localhost:8080** e entre com seu usuário.

Para **desligar**: `docker compose -f devops/docker-compose.yml down`

> Se o Docker Desktop estiver configurado para abrir junto com o Windows, os containers sobem sozinhos e basta acessar o endereço.

### Primeira vez neste computador

**Pré-requisitos:** [Git](https://git-scm.com/downloads) e [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalados. (Node.js só é necessário para [desenvolver](#-desenvolvimento).)

**1. Baixe o projeto**

```bash
git clone https://github.com/arthurprudentee/Vaga-Certa.git
cd Vaga-Certa
```

**2. Crie o arquivo de configuração** a partir do modelo:

```bash
cp devops/.env.example devops/.env
```

Abra o `devops/.env` num editor e ajuste:

| Variável | O que colocar |
|---|---|
| `JWT_SECRET` | Um segredo aleatório e longo (veja como gerar abaixo) |
| `POSTGRES_PASSWORD` | Uma senha para o banco de dados |
| `ADMIN_EMAIL` / `ADMIN_SENHA` | Email e senha (mín. 8 caracteres) do primeiro administrador |

Para gerar o `JWT_SECRET`, rode um destes e cole o resultado:

```bash
# Com Node.js instalado:
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

```powershell
# Só com o PowerShell do Windows:
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
```

> O `devops/.env` guarda senhas e **não vai para o Git** — cada computador tem o seu.

**3. Abra o Docker Desktop** e espere **"Engine running"**.

**4. Suba o sistema** (a primeira vez demora alguns minutos, porque monta as imagens):

```bash
docker compose -f devops/docker-compose.yml up -d --build
```

**5. Acesse http://localhost:8080** e entre com o `ADMIN_EMAIL` / `ADMIN_SENHA` que você definiu.

Depois, siga o [Primeiro uso](#primeiro-uso).

- As **migrations do banco são aplicadas automaticamente** quando a API inicia.
- O **primeiro administrador** só é criado quando o banco não tem nenhum usuário. Depois, os usuários são gerenciados pela tela *Usuários* (mudar `ADMIN_SENHA` no `.env` não altera um usuário que já existe).
- Os dados ficam guardados no volume do Docker `postgres-data` e sobrevivem a desligar e ligar.

> ⚠️ **Já usou o banco no modo desenvolvimento neste computador?** A senha do banco e o primeiro administrador só valem quando o banco é criado. Nesse caso, use `POSTGRES_PASSWORD=vagacerta` e entre com o admin do seed: `admin@vagacerta.local` / `troque-esta-senha`. Para **começar do zero** com seus próprios dados, rode antes `docker compose -f devops/docker-compose.yml down -v` (**apaga todos os dados**).

### Depois de atualizar o código (`git pull`)

Quando houver mudanças novas no GitHub:

```bash
git pull
docker compose -f devops/docker-compose.yml up -d --build
```

O `--build` remonta as imagens com o código novo e recria só o que mudou — **sem ele, o sistema continua com a versão antiga**. Os dados não são apagados. No navegador, recarregue com **Ctrl + F5**.

### Comandos úteis

| Ação | Comando |
|---|---|
| Ligar | `docker compose -f devops/docker-compose.yml up -d` |
| Desligar | `docker compose -f devops/docker-compose.yml down` |
| Ver se está rodando | `docker compose -f devops/docker-compose.yml ps` |
| Atualizar após `git pull` | `docker compose -f devops/docker-compose.yml up -d --build` |
| Ver logs da API (erros) | `docker compose -f devops/docker-compose.yml logs -f backend` |
| ⚠️ Apagar tudo, **inclusive os dados** | `docker compose -f devops/docker-compose.yml down -v` |

**No celular (mesma rede Wi-Fi):** descubra o IP do computador (`ipconfig` → "Endereço IPv4") e acesse `http://<IP>:8080`. O Windows pode pedir permissão no firewall na primeira vez.

**Porta 8080 ocupada?** Defina outra no `devops/.env`, por exemplo `FRONTEND_PORTA=8090`, e acesse `http://localhost:8090`.

### Primeiro uso

1. Entre como administrador e **troque a senha** em *Usuários* (ícone de lápis → *Nova senha*).
2. Cadastre as **vagas** reais em *Vagas* e ajuste a *Tabela de preços*. Se quiser ver as vagas como na planta do estacionamento, abra o *Painel de vagas*, escolha **Mapa** e clique em **Configurar mapa**.
3. Crie os usuários **porteiros** em *Usuários*.
4. No *Painel de vagas*, clique numa vaga livre para registrar uma entrada; clique numa ocupada para registrar a saída.

### Acesso e senhas

| Onde | Endereço | Usuário inicial |
|---|---|---|
| Docker | http://localhost:8080 | `ADMIN_EMAIL` / `ADMIN_SENHA` do `devops/.env` |
| Desenvolvimento (`npm run dev`) | http://localhost:5173 | o mesmo do banco em uso (Docker e desenvolvimento usam o **mesmo banco**) |
| Banco criado pelo seed | — | `SEED_ADMIN_EMAIL` / `SEED_ADMIN_SENHA` do `backend/.env` (padrão `admin@vagacerta.local` / `troque-esta-senha`) |

Esses valores só valem quando o usuário é **criado**. Se a senha foi trocada depois (tela *Usuários*), vale a senha nova — o sistema guarda só o hash, então não dá para consultar a senha atual.

**Esqueceu a senha do administrador?** Com o Docker ligado, na pasta do projeto, troque `NOVA_SENHA` e o email e rode:

```bash
docker compose -f devops/docker-compose.yml exec postgres psql -U vagacerta -d vagacerta -c "CREATE EXTENSION IF NOT EXISTS pgcrypto; UPDATE usuarios SET senha_hash = crypt('NOVA_SENHA', gen_salt('bf', 10)) WHERE email = 'admin@vagacerta.local'; DROP EXTENSION pgcrypto;"
```

A resposta deve ter `UPDATE 1` (se vier `UPDATE 0`, o email não existe). Funciona no PowerShell e no Git Bash, e não precisa de Node instalado. Se você mudou `POSTGRES_USER` ou `POSTGRES_DB` no `devops/.env`, troque os dois `vagacerta` do comando. Depois de entrar, troque a senha pela tela *Usuários* (lá o mínimo é 8 caracteres).

## 📦 Desenvolvimento

**Pré-requisitos:** Node.js 22 e Docker Desktop.

### 1. Banco de dados (PostgreSQL via Docker)

```bash
docker compose -f devops/docker-compose.yml up -d postgres
```

Sobe um PostgreSQL 17 em `localhost:5432` (usuário, senha e banco: `vagacerta`). Os dados ficam no volume `postgres-data` e sobrevivem a reinicializações. Para parar: `docker compose -f devops/docker-compose.yml stop postgres`.

### 2. Backend

```bash
cd backend
cp .env.example .env       # os valores padrão já batem com o banco do Docker;
                           # troque o JWT_SECRET (o comando para gerar está no arquivo)
npm install
npm run prisma:deploy      # cria as tabelas
npm run prisma:seed        # dados iniciais: admin, 15 vagas e um cliente de exemplo
npm run start:dev
```

A API fica em `http://localhost:3000/api`. O usuário administrador do seed usa `SEED_ADMIN_EMAIL` / `SEED_ADMIN_SENHA` do `.env`.

### Endpoints disponíveis

Todas as rotas exigem o header `Authorization: Bearer <token>`, exceto as marcadas como públicas.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/api/health` | público | Status da API e do banco |
| POST | `/api/auth/login` | público | `{ email, senha }` → `{ accessToken, usuario }`; 5 senhas erradas → `429` por 15 min |
| GET | `/api/auth/me` | logado | Dados do usuário do token |
| GET | `/api/usuarios` | admin | Lista usuários |
| GET | `/api/usuarios/:id` | admin | Detalha um usuário |
| POST | `/api/usuarios` | admin | `{ nome, email, senha, papel }` — cria usuário |
| PATCH | `/api/usuarios/:id` | admin | Altera `nome`, `senha`, `papel` e/ou `ativo` (desativar = `{ "ativo": false }`) |
| GET | `/api/vagas` | logado | Lista vagas (`?status=livre&tipo=carro`) |
| GET | `/api/vagas/resumo` | logado | Contagem de vagas por status |
| GET | `/api/vagas/:id` | logado | Detalha uma vaga |
| POST | `/api/vagas` | admin | `{ numero, tipo, status?, observacoes? }` |
| PATCH | `/api/vagas/:id` | admin | Altera número, tipo, status (`livre`/`manutencao`) e observações; status e tipo não mudam com a vaga ocupada |
| DELETE | `/api/vagas/:id` | admin | Exclui vaga sem histórico (com histórico: use manutenção) |
| GET | `/api/clientes` | logado | Lista paginada; `?busca=` por nome, CPF ou telefone |
| GET | `/api/clientes/:id` | logado | Detalha o cliente com seus veículos |
| POST | `/api/clientes` | logado | `{ nome, cpf, telefone, email? }` — CPF e telefone aceitam máscara |
| PATCH | `/api/clientes/:id` | logado | Altera dados do cliente (`email: null` apaga) |
| DELETE | `/api/clientes/:id` | admin | Exclui cliente sem veículos |
| GET | `/api/veiculos` | logado | Lista paginada com o dono; `?busca=` por placa ou modelo, `?clienteId=` |
| GET | `/api/veiculos/placa/:placa` | logado | Busca exata pela placa (aceita `abc-1d23`) |
| GET | `/api/veiculos/:id` | logado | Detalha o veículo com o dono |
| POST | `/api/veiculos` | logado | `{ placa, tipo, clienteId, modelo?, cor? }` |
| PATCH | `/api/veiculos/:id` | logado | Altera dados ou transfere para outro cliente (`clienteId`) |
| DELETE | `/api/veiculos/:id` | admin | Exclui veículo sem histórico de registros |
| GET | `/api/precos` | logado | Tabela de preços por tipo de veículo |
| PUT | `/api/precos/:tipo` | admin | `{ primeiraHora, horaAdicional, diariaMaxima, toleranciaMinutos }` |
| GET | `/api/mapa` | logado | Mapa do estacionamento: `{ linhas, colunas, celulas: [{ linha, coluna, tipo, vagaId? }] }` (quadros vazios não aparecem; vagas excluídas somem sozinhas) |
| PUT | `/api/mapa` | admin | Substitui o mapa inteiro. `tipo`: `vaga` (com `vagaId`), `corredor`, `entrada` ou `saida`; grade de 1 a 40 em cada direção, um item por quadro e cada vaga uma vez só |
| POST | `/api/registros/entrada` | logado | `{ placa, vagaId }` — ocupa a vaga e abre o registro |
| GET | `/api/registros/:id/valor` | logado | Prévia: quanto custaria sair agora (não grava) |
| POST | `/api/registros/:id/saida` | logado | `{ formaPagamento?, valorConfirmado? }` — calcula o valor, finaliza o registro e libera a vaga. Com cobrança, exige `formaPagamento` (`dinheiro`, `pix`, `debito`, `credito`) e o caixa do operador aberto (409). Se `valorConfirmado` for diferente do valor calculado → 409 |
| POST | `/api/registros/:id/cancelar` | admin | Cancela entrada lançada por engano (libera a vaga sem cobrar) |
| GET | `/api/registros` | logado | Histórico paginado; `?status=`, `?placa=`, `?vagaId=`, `?clienteId=`, `?de=`, `?ate=` (datas ISO) e `?periodoPor=saida` (período pela data de saída; padrão: entrada) |
| GET | `/api/registros/caixa` | logado | `?de=&ate=` (ISO, obrigatórios, máx. 366 dias): total recebido nas saídas e mensalidades do período, por tipo, por forma de pagamento e por operador, e valor estimado dos estacionados agora |
| GET | `/api/registros/:id` | logado | Detalha um registro |
| GET | `/api/caixas/atual` | logado | Caixa aberto do usuário logado: `{ caixa }` (`null` se estiver fechado) |
| POST | `/api/caixas/abrir` | logado | `{ fundoTroco }` — abre o caixa do usuário (409 se já houver um aberto) |
| POST | `/api/caixas/:id/fechar` | logado | `{ dinheiroContado, observacoes? }` — fecha o caixa e calcula a diferença. Porteiro só fecha o próprio; admin, qualquer um |
| GET | `/api/caixas` | logado | Turnos paginados, mais recentes primeiro; `?situacao=aberto\|fechado`, `?de=&ate=` (abertura) e, só para admin, `?usuarioId=`. Porteiro vê apenas os próprios |
| GET | `/api/caixas/:id` | logado | Detalha um turno: recebido por forma de pagamento, dinheiro esperado e diferença |
| GET | `/api/mensalistas` | logado | Contratos paginados com a situação de hoje (`em_dia`, `carencia`, `atrasado`, `encerrado`), quem precisa de atenção primeiro; `?situacao=` (sem ela: só os ativos) e `?busca=` (cliente ou placa) |
| GET | `/api/mensalistas/:id` | logado | Contrato com o histórico de mensalidades |
| GET | `/api/mensalistas/veiculo/:veiculoId` | logado | Contrato ativo que cobre o veículo e, se houver, a placa do outro veículo do contrato já estacionado (usado na entrada) |
| GET | `/api/mensalistas/cliente/:clienteId` | logado | Contratos do cliente, o ativo primeiro |
| POST | `/api/mensalistas` | admin | `{ clienteId, veiculoIds, valorMensal, inicio, carenciaDias?, observacoes? }` — um contrato ativo por cliente (409); veículos precisam ser do cliente (400) |
| PATCH | `/api/mensalistas/:id` | admin | `{ veiculoIds?, valorMensal?, carenciaDias?, observacoes? }` (o início não muda) |
| POST | `/api/mensalistas/:id/encerrar` | admin | Encerra o contrato (409 se um veículo dele estiver estacionado como mensalista) |
| POST | `/api/mensalistas/:id/mensalidades` | logado | `{ meses (1 a 12), formaPagamento }` — recebe no caixa aberto do operador (409 sem caixa) e estende a cobertura a partir do vencimento atual |
| GET | `/api/relatorios/financeiro` | admin | Receita das saídas do período (por dia, tipo, permanência e operador), mensalidades recebidas, comparação com o período anterior, maiores cobranças e valor a receber dos estacionados |
| GET | `/api/relatorios/operacional` | admin | Entradas e saídas (por dia e por hora), permanência, ocupação média, pico de veículos simultâneos, uso das vagas e movimento por operador |
| GET | `/api/relatorios/informativo` | admin | Totais de clientes, veículos, vagas e usuários, novos cadastros no período e clientes mais frequentes |

Os relatórios pedem `?de=&ate=` (ISO, obrigatórios, máx. 366 dias) e aceitam `?fuso=` (IANA, padrão `America/Sao_Paulo`), usado para separar dias e horas. A ocupação considera as vagas cadastradas hoje e é medida só até o momento atual quando o período ainda não terminou.

Listagens paginadas aceitam `?pagina=1&porPagina=20` (máx. 100) e respondem `{ itens, total, pagina, porPagina }`.

Exemplo de login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@vagacerta.local","senha":"troque-esta-senha"}'
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

Com o backend rodando, acesse `http://localhost:5173` e entre com o administrador do seed. Em desenvolvimento, o Vite repassa as chamadas `/api` para `http://localhost:3000` (para outra porta, defina `VITE_API_PROXY`).

### Atalho: tudo pela pasta raiz

Depois do passo 1 (banco) e do `.env` do backend, dá para fazer o resto sem entrar nas pastas:

```bash
npm run install:all        # instala raiz, backend e frontend (só na primeira vez)
npm run dev                # API (porta 3000) e telas (porta 5173) juntas, num terminal só;
                           # quando tudo estiver pronto, o endereço aparece no fim da saída
```

Para parar, `Ctrl + C`. Outros atalhos da raiz:

| Comando | O que faz |
|---|---|
| `npm run dev:api` / `npm run dev:web` | Sobe só a API ou só as telas |
| `npm test` | Testes unitários do backend e do frontend |
| `npm run build` | Build de produção dos dois |
| `npm run docker:up` | Sobe o sistema completo no Docker (com `--build`) |
| `npm run docker:down` | Desliga o Docker |
| `npm run docker:logs` | Acompanha os logs da API no Docker |

> **Licença do PrimeVue:** a partir da versão 5, PrimeVue e PrimeIcons passaram a exigir chave de licença. O projeto usa as últimas versões MIT (PrimeVue 4.x e PrimeIcons 7.x) — não atualize para PrimeVue 5 / PrimeIcons 8 sem avaliar a licença.

### Variáveis de ambiente

**`backend/.env`** (desenvolvimento) — modelo em `backend/.env.example`:

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | sim | Conexão com o PostgreSQL |
| `JWT_SECRET` | sim | Segredo dos tokens de login (mín. 32 caracteres) |
| `JWT_EXPIRES_IN` | não | Validade do login (padrão `8h`; ex.: `30m`, `1d`) |
| `PORT` | não | Porta da API (padrão `3000`) |
| `CORS_ORIGIN` | não | Origens liberadas, separadas por vírgula (padrão `http://localhost:5173`) |
| `PROXIES_CONFIAVEIS` | não | Quantos proxies há na frente da API, para saber o IP de quem faz login (padrão `0`; no Docker, `1`) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_SENHA` | só para o seed | Administrador criado por `npm run prisma:seed` |
| `ADMIN_EMAIL` / `ADMIN_SENHA` | não | Primeiro administrador, criado ao iniciar se não houver nenhum usuário |

**`devops/.env`** (sistema completo no Docker) — modelo em `devops/.env.example`: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA` (e opcionalmente `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `PROXIES_CONFIAVEIS` e `FRONTEND_PORTA` — porta do site, padrão 8080).

Os arquivos `.env` têm segredos e **não vão para o Git**.

### Scripts disponíveis

**Backend**
- `npm run start:dev` — ambiente de desenvolvimento com reload automático
- `npm run build` — build de produção (gera o Prisma Client antes)
- `npm run start:prod` — roda o build de produção
- `npm run test` — testes unitários
- `npm run test:e2e` — testes end-to-end (precisa do banco rodando)
- `npm run lint:check` — lint sem alterar arquivos (usado no CI)
- `npm run prisma:migrate` — após alterar o `schema.prisma`: cria e aplica uma nova migration e regenera o client
- `npm run prisma:deploy` — aplica as migrations existentes (sem criar novas)
- `npm run prisma:seed` — popula o banco com dados iniciais (pode rodar várias vezes)
- `npm run prisma:generate` — regenera o Prisma Client

**Frontend**
- `npm run dev` — ambiente de desenvolvimento
- `npm run build` — checagem de tipos + build de produção
- `npm test` — testes unitários (Vitest)
- `npm run preview` — pré-visualização do build

## 💰 Regra de cobrança

1. **Tolerância:** permanência até a tolerância (padrão 15 min) não é cobrada.
2. **Primeira hora** (ou fração) com valor fixo; cada **hora adicional** (ou fração) soma o valor adicional.
3. **Diária máxima:** cada período de 24h nunca passa do teto.
4. **Acima de 24h:** cada 24h completas custa uma diária máxima, e o tempo restante é cobrado de novo a partir da primeira hora (sem nova tolerância).

| Tipo | 1ª hora | Hora adicional | Diária máx. | Tolerância |
|---|---|---|---|---|
| carro | R$ 10,00 | R$ 5,00 | R$ 50,00 | 15 min |
| moto | R$ 6,00 | R$ 3,00 | R$ 30,00 | 15 min |
| van | R$ 15,00 | R$ 7,00 | R$ 70,00 | 15 min |
| caminhão | R$ 20,00 | R$ 10,00 | R$ 100,00 | 15 min |

Valores iniciais criados pela migration; o administrador altera via `PUT /api/precos/:tipo`. O cálculo está em `backend/src/registros/calculo-preco.ts` (com testes unitários).

## 🗄️ Modelo de dados

| Tabela | Descrição |
|---|---|
| `usuarios` | Quem opera o sistema (administrador ou porteiro), com login |
| `clientes` | Donos dos veículos (sem login) |
| `veiculos` | Veículos, cada um pertencente a um cliente |
| `vagas` | Vagas do estacionamento, com tipo de veículo e status |
| `tabela_precos` | Preço por tipo de veículo (editável pelo admin) |
| `mapa_estacionamento` | Mapa do estacionamento (linha única): tamanho da grade e o que há em cada quadro, em JSON |
| `registros` | Entradas e saídas, com a forma de pagamento e o caixa em que entraram; o banco impede dois registros em aberto na mesma vaga ou para o mesmo veículo |
| `caixas` | Turnos de caixa: operador, fundo de troco, abertura, fechamento e dinheiro contado; o banco impede dois caixas abertos para o mesmo operador |

O schema completo está em `backend/prisma/schema.prisma`.

## 🧯 Problemas comuns

| Sintoma | Solução |
|---|---|
| `docker: command not found` ou "Cannot connect to the Docker daemon" | Abra o **Docker Desktop** e espere "Engine running" |
| API não sobe no Docker, log com "authentication failed" | A senha em `devops/.env` difere da usada quando o banco foi criado — veja o aviso em *Como iniciar o projeto* |
| API não sobe: "JWT_SECRET não definida" ou "pelo menos 32 caracteres" | Preencha `JWT_SECRET` no `.env` com um segredo longo |
| "Muitas tentativas de login" | Espere o tempo indicado (ou reinicie a API, que zera a contagem) |
| Login recusado com o `ADMIN_EMAIL` do `.env` | O banco já tinha usuários, então o primeiro administrador não foi criado — use um usuário existente |
| Esqueci a senha / nenhuma senha funciona | Redefina pelo banco: veja [Acesso e senhas](#acesso-e-senhas) |
| `npm run dev` na pasta raiz: "Could not read package.json" | Rode `npm install` na raiz primeiro (o `package.json` da raiz existe a partir da PR #21; faça `git pull`) |
| Rodei `npm run dev` e não achei o link | Ele aparece no fim da saída, num quadro `[info]`: http://localhost:5173 |
| `Port 5432/8080 is already in use` | Outro programa usa a porta; pare-o, ou para o site defina `FRONTEND_PORTA=8090` (por exemplo) no `devops/.env` |
| `npm test` do backend falha no Windows com "Module ts-jest ... was not found" | Instale o **Microsoft Visual C++ Redistributable (x64)** (necessário para o Jest 30 no Windows) |

## 🔄 Integração contínua

O workflow `.github/workflows/ci.yml` roda a cada `push` ou `pull request` na branch `main`:

- **Backend:** build, lint, testes unitários, migrations e testes e2e (com um PostgreSQL temporário)
- **Frontend:** testes, checagem de tipos e build
- **Docker:** construção das imagens de produção

## 🎯 Próximos passos

- [x] Modelar o banco com as entidades reais (vagas, veículos, clientes, registros, usuários)
- [x] Autenticação (login JWT, papéis administrador/porteiro, gestão de usuários)
- [x] Cadastros de vagas, clientes e veículos
- [x] Entrada/saída de veículos e tabela de preços
- [x] Frontend: base, login e menu por papel (4A)
- [x] Frontend: painel de vagas, entrada e saída (4B)
- [x] Frontend: cadastros de clientes e veículos (4C)
- [x] Frontend: administração e histórico (4D)
- [x] Sistema completo via Docker (migrations automáticas, nginx, primeiro administrador)

**Melhorias e funcionalidades** (antes da publicação)
- [ ] Recuperação de senha
- [x] Cronômetro e valor ao vivo nas vagas ocupadas; resumo do caixa por período
- [x] Forma de pagamento na saída e fechamento de caixa (abertura/fechamento de turno)
- [ ] LGPD: aviso de privacidade e exclusão de dados do cliente
- [x] Relatórios financeiro, operacional e informativo (com CSV e impressão)
- [x] Mensalistas (contratos, mensalidade no caixa, carência e cobrança avulsa em atraso)

**Preparação para produção**
- [x] Limite de tentativas de login (por email + IP e por IP)
- [ ] Backup automático do banco (com restauração testada)
- [ ] Cabeçalhos de segurança no nginx e logs da API

**Publicação (última etapa)**
- [ ] Hospedagem com HTTPS, domínio e deploy automático

## 🤝 Contribuindo

_A definir._

## 📄 Licença

_A definir._
