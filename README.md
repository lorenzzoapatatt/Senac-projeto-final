# Gestão de Projetos | Senac

Sistema web para cadastrar projetos, gerenciar funcionários e equipamentos, registrar vínculos de uso e acompanhar receitas e despesas. A primeira versão usa Next.js, Prisma e PostgreSQL. Cada projeto tem seus próprios registros. Funcionários podem participar de mais de um projeto.

A aplicação roda em uma VM Linux no Proxmox com Docker Engine e Docker Compose v2. Os computadores da sala acessam a porta HTTP da VM. O PostgreSQL fica na rede interna do Compose e mantém os dados em um volume nomeado.

O Clerk autentica as contas por e-mail e guarda o papel de cada conta. O papel vale para toda a aplicação. Os registros de funcionários no PostgreSQL servem para organizar as equipes dos projetos.

## Preparar o ambiente de desenvolvimento

Com Node.js 24, execute `npm ci` e `npm run typecheck` na raiz do projeto. A checagem gera o cliente Prisma e os tipos do Next.js usados pelo editor. Use `npm run db:generate` para atualizar o cliente depois de alterar o esquema.

Para testar no Chrome, crie um banco PostgreSQL de desenvolvimento e defina `DATABASE_URL` no `.env` com a conexão desse banco. Use o mesmo endereço de conexão para o Prisma e o Next.js. Execute `npm run dev:local` para aplicar as migrações, gerar o cliente Prisma e iniciar a aplicação.

Abra [a aplicação no Chrome](http://127.0.0.1:8080) ou execute **Testar Senac no Chrome** no VS Code. Confira se [o endpoint de saúde](http://127.0.0.1:8080/api/health) retorna `{"status":"ok"}` antes de testar os formulários.

## Iniciar na VM

Use a VM Linux com Docker Engine e o plugin Compose instalados. Confirme com `docker version` e `docker compose version`. Use o IP que a VM já recebeu na rede da sala.

Em uma máquina com internet, copie o projeto para um diretório próprio e configure o ambiente:

```sh
cp .env.example .env
chmod 600 .env
```

Preencha `POSTGRES_PASSWORD` no arquivo `.env` com uma senha forte. Você pode gerar uma com `openssl rand -hex 24`. Ajuste `APP_PORT` se a porta padrão `8080` estiver ocupada. `APP_BIND` é opcional. Para escutar somente em uma interface da VM, informe seu endereço IPv4. Use o mesmo arquivo nas próximas inicializações desse banco.

Preencha `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` e `CLERK_SECRET_KEY` com as chaves da mesma instância do aplicativo Clerk `projetosenac`. Para teste, use as chaves de desenvolvimento. O Compose fornece as duas chaves ao contêiner `app` quando ele inicia. A imagem publicada pode ser usada com diferentes instâncias do Clerk.

A VM e os navegadores da sala precisam acessar o Clerk por HTTPS. Para uso em produção, configure um domínio HTTPS e a instância de produção do Clerk antes de publicar a aplicação.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps -a
```

O serviço `migrate` aplica as migrações antes de iniciar a aplicação. O estado esperado de `migrate` é `Exited (0)`. Os serviços `app` e `db` devem ficar saudáveis.

Na VM, teste com `curl -f http://127.0.0.1:8080/api/health`. Em outro computador da sala, abra `http://IP-DA-VM:8080`, substituindo o endereço e a porta. Esse mesmo caminho `/api/health` retorna `200` quando a aplicação consegue consultar o banco inicializado e pode ser usado em um cenário web do Zabbix.

## Transferir imagens para a VM

Confirme a arquitetura na VM com `uname -m`. O exemplo abaixo é para `x86_64` (`linux/amd64`). Use `linux/arm64` se o resultado for `aarch64`. Se a VM estiver sem Docker, leve também os pacotes do Docker Engine, do plugin Compose e suas dependências, compatíveis com a distribuição, versão e arquitetura da VM.

Se a VM não consegue baixar as imagens, prepare o pacote em uma máquina com Docker e internet.

```sh
docker buildx build --platform linux/amd64 --load -t senac-projetos:0.1.0 .
docker pull --platform linux/amd64 postgres:17-bookworm
docker save --platform linux/amd64 -o projeto-imagens.tar senac-projetos:0.1.0 postgres:17-bookworm
```

Se a versão do Docker usada para gerar o pacote não oferecer `docker save --platform`, confira que as duas imagens locais são da arquitetura correta e rode `docker save` sem essa opção. A imagem da aplicação já contém o código compilado e as migrações.

Transfira `compose.yaml`, `.env.example` e `projeto-imagens.tar` para o mesmo diretório da VM. Crie o `.env` na VM e preencha a senha do banco, a porta e o par de chaves do Clerk. Em seguida:

```sh
docker load -i projeto-imagens.tar
docker compose config --quiet
docker compose up -d --no-build --pull never
docker compose ps -a
```

A transferência instala as imagens sem acesso aos registros de imagens. A autenticação ainda exige acesso ao Clerk durante o uso.

## Entrar no projeto

Abra `/sign-up` e verifique seu e-mail com o código enviado pelo Clerk. Para entrar com uma conta existente, abra `/login`. Contas comuns podem apenas consultar computadores e periféricos em Componentes. Quem recebeu permissões personalizadas abre o primeiro dos módulos liberados.

## Papéis e permissões

| Papel no Clerk | Acesso |
| --- | --- |
| `admin` (Administrador) | Consulta e altera projetos e inventário, pode excluir usuários e computadores do inventário e tem acesso ao Financeiro. |
| `operador` (Operador) | Consulta, cria e edita projetos, funcionários, equipamentos, vínculos e registros do inventário. Pode gerenciar os periféricos de um computador. |
| `consulta` (Consulta) | Visualiza somente Componentes, incluindo computadores e periféricos. |

Em **Users**, abra a conta e edite **Public metadata**. Defina `"senacRole": "admin"` ou `"senacRole": "operador"` para conceder o papel correspondente. Contas sem papel ficam com o acesso **Consulta**. Preserve as demais propriedades dos metadados. O campo antigo `"role": "admin"` ainda concede acesso administrativo quando `senacRole` está ausente. Ao migrar ou revogar esse acesso, remova o campo antigo.

O servidor lê o papel do token de sessão quando a claim `senacRole` está configurada e reconhecida. Para disponibilizar essa claim, adicione `"senacRole": "{{user.public_metadata.senacRole}}"` em **Sessions → Customize session token**. O servidor consulta os metadados da conta no Clerk quando a claim não traz um papel reconhecido. Se a sessão ainda estiver usando um papel anterior, saia e entre novamente. [Personalização do token de sessão do Clerk](https://clerk.com/docs/guides/sessions/session-tokens)

## Equipe e convites

Para liberar a página **Equipe**, habilite Organizations no painel do Clerk com a opção **Membership optional**. Crie uma organização para a equipe Senac, adicione nela os membros atuais que devem aparecer na página e copie o ID. Use a mesma instância das chaves da aplicação.

```env
CLERK_SENAC_TEAM_ORGANIZATION_ID=org_...
```

Reinicie a aplicação depois de incluir essa variável no `.env`. Em desenvolvimento, use `npm run dev:local`. Na VM, recrie o serviço com `docker compose up -d app`. [Configuração de organizações no Clerk](https://clerk.com/docs/guides/organizations/configure)

Entre com uma conta que tenha `senacRole: admin` e abra **Equipe**. Em **Convidar usuário**, informe o e-mail, o cargo e os módulos que a pessoa pode visualizar ou editar. O Clerk envia o e-mail e registra o aceite. O convite aceito aparece em **Membros** e os acessos são validados pelo servidor a partir dos metadados privados da associação no Clerk. Em **Convites pendentes**, abra o ícone de link para copiar o endereço de aceite ou abrir um rascunho com o destinatário e o link preenchidos. [Convites de organizações do Clerk](https://clerk.com/docs/guides/organizations/add-members/invitations)

O acesso concedido na Equipe vale para todo o sistema. **Projetos** cobre os registros internos de cada projeto, enquanto **Usuários** e **Componentes** são os módulos do inventário compartilhado. Vincular um usuário a um computador exige edição dos dois módulos. O Financeiro, a exclusão de registros do inventário e a gestão da Equipe ficam com Administradores. Para bloquear o acesso aos módulos de um membro com permissões personalizadas, desmarque todos os acessos no formulário de edição.

## Imagens publicadas pela main

O GitHub Actions valida cada atualização da `main`. O workflow constrói a imagem de produção para `linux/amd64`, inicia um PostgreSQL temporário, executa as migrações e testa a rota `/api/health`, a tela de login e o redirecionamento das áreas restritas.

Depois que os testes passam, o workflow publica a imagem no GitHub Container Registry com uma tag para o SHA completo do commit. A tag `main` acompanha a versão validada da ponta da branch. A mesma imagem serve a aplicação e as migrações.

```text
ghcr.io/lorenzzoapatatt/senac-projeto-final:<sha-do-commit>
ghcr.io/lorenzzoapatatt/senac-projeto-final:main
```

Acompanhe o resultado em [Actions](https://github.com/lorenzzoapatatt/Senac-projeto-final/actions). O workflow usa o `GITHUB_TOKEN` da execução. Se o pacote estiver privado, quem for baixar a imagem precisará de acesso de leitura ao pacote. Para selecionar uma imagem publicada no Compose, defina `APP_IMAGE` com a tag ou o digest desejado.

## Ativar a atualização automática na VM

O timer do systemd verifica a `main` a cada dois minutos após a última execução. O GitHub Actions precisa publicar a imagem com o SHA do commit antes de a VM poder baixá-la. O serviço verifica um backup do PostgreSQL em /var/lib/senac-atualizacao antes de aplicar as migrações. O Compose aguarda a aplicação ficar saudável e mantém o volume existente do banco. A VM precisa alcançar o GitHub e o GHCR por HTTPS.

No clone da VM em `/root/Senac-projeto-final`, mantenha o `.env` da instalação e preencha o par de chaves do Clerk antes de ativar o timer. Execute como `root`:

```sh
cd /root/Senac-projeto-final
git pull --ff-only origin main
bash deploy/instalar-atualizacao.sh
```

Confira o timer, o resultado da atualização e a versão do contêiner:

```sh
systemctl list-timers --all --no-pager senac-atualizacao.timer
journalctl -u senac-atualizacao.service -n 30 --no-pager
app_id=$(docker compose ps -q app)
docker inspect --format '{{ index .Config.Labels "org.opencontainers.image.revision" }} {{.State.Health.Status}}' "$app_id"
```

Depois do próximo push na `main`, confira se o SHA exibido pelo Docker corresponde ao do workflow publicado e abra a aplicação em um computador da rede do curso.

## Conferir o fluxo

1. Crie um projeto em **Novo projeto**.
2. Em **Funcionários**, adicione alguém à equipe.
3. Em **Equipamentos**, confira os computadores importados do inventário e do Zabbix, se configurado. Quem pode editar o projeto também pode cadastrar equipamentos manualmente.
4. Em **Vínculos**, selecione a pessoa e o computador. Volte ao inventário e confira a coluna **Em uso por**.
5. Em **Financeiro**, registre uma receita ou despesa. O saldo liquidado usa os lançamentos com situação **Pago**.
6. Recarregue o navegador e confirme que os registros foram salvos.

## Parar, atualizar e fazer backup

Pare os serviços com `docker compose stop`. Para retomar, use `docker compose up -d --no-build --pull never`. O volume do banco é preservado. Evite `docker compose down -v`, que remove o volume.

### Backup diário às 20h30

Na VM do Senac, execute o instalador como `root`. Ele foi preparado para o clone em `/root/Senac-projeto-final`, com o PostgreSQL rodando pelo Compose. Você também pode transferir somente o instalador pelo SFTP do MobaXterm e executá-lo com `bash`.

```sh
cd /root/Senac-projeto-final
bash deploy/instalar-backup.sh
```

A instalação faz um primeiro backup e ativa o timer no horário de São Paulo. Se a VM estiver desligada às 20h30, o systemd executa um backup quando ela voltar. Confira o próximo horário e o resultado do último backup:

```sh
systemctl list-timers --all --no-pager senac-backup.timer
journalctl -u senac-backup.service -n 20 --no-pager
```

Cada execução concluída cria uma pasta em `/var/backups/senac` com um dump do banco, o código do commit presente na VM, a configuração da instalação e um arquivo de verificação `SHA256SUMS`. O arquivo de configuração contém o `.env`, então mantenha o acesso restrito.

Para ter uma cópia que sobreviva à perda da VM ou do disco, guarde os backups também em um armazenamento separado. Se já houver um armazenamento de backup montado na VM, é possível definir `SENAC_BACKUP_DIR` em `/etc/senac-backup.conf`, usando um diretório reservado ao projeto nesse armazenamento. O timer mantém os backups anteriores.

Para conferir a integridade de um backup, entre na pasta dele e rode `sha256sum -c SHA256SUMS`. Teste a recuperação em um banco separado com o procedimento abaixo, usando o caminho do `banco.dump` dessa pasta.

### Backup manual e teste de restauração

Faça backup antes de atualizar:

```sh
docker compose exec -T db pg_dump -U senac -d senac -Fc > senac.dump
```

Guarde o arquivo em armazenamento separado. Para testar a restauração em um banco separado e vazio da mesma instância:

```sh
docker compose exec -T db createdb -U senac senac_teste_restauracao
docker compose exec -T db pg_restore --exit-on-error -U senac -d senac_teste_restauracao < senac.dump
```

Em uma atualização com transferência de imagens, mantenha o mesmo diretório de implantação, o `.env` e o volume do banco. Carregue o novo pacote de imagens, copie o Compose da nova versão e rode `docker compose up -d --no-build --pull never`. Depois, confira as migrações, o endpoint de saúde e os registros no navegador.

Se a página não abrir, confira o estado com `docker compose ps -a` e os logs com `docker compose logs --tail=80 app migrate db`. Se o teste na própria VM funcionar e o acesso de outro computador falhar, confira o IP e a liberação da porta da VM na rede da sala.

## Inventário e integração

As páginas /usuarios e /componentes compartilham o inventário da instalação. Os registros de /projetos continuam separados por projeto. A classificação TI ou Comum e a situação são dados cadastrais do inventário. O acesso ao sistema segue o papel da conta no Clerk.

Para desenvolvimento, configure DATABASE_URL, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY e CLERK_SECRET_KEY no .env. Execute npm run dev:local. Na atualização da VM, o comando prisma migrate deploy deve aplicar a migração 20261213000000_inventory antes de iniciar a nova versão.

Para conferir a integração, cadastre um computador, vincule um usuário em /usuarios e confira o login em /componentes. Adicione um periférico e recarregue a página. Excluir o usuário libera o computador e preserva os periféricos. Excluir o computador remove os periféricos cadastrados nele.

Quando a conta que cria o projeto pode visualizar Componentes, a aba **Equipamentos** recebe uma cópia do inventário e dos computadores do grupo monitorado no Zabbix. Em caso de nomes iguais, prevalece o cadastro do inventário. Se o Zabbix estiver indisponível, o projeto é criado com o inventário e mostra um aviso.

### Computadores monitorados no Zabbix

Para habilitar a lista em Componentes e a importação para novos projetos, configure estas variáveis no `.env` da VM. Use o ID numérico do grupo dos PCs da sala e um token de uma conta que tenha acesso de leitura a esse grupo e aos métodos `host.get` e `item.get`.

```dotenv
ZABBIX_API_URL=https://zabbix.exemplo/zabbix/api_jsonrpc.php
ZABBIX_API_TOKEN=
ZABBIX_PC_GROUP_ID=
```

O contêiner da aplicação precisa alcançar a API via HTTPS e confiar no certificado do Zabbix. Se o atualizador da VM estiver ativo, o próximo deploy pela `main` aplica o Compose com essas variáveis. Se preencher as variáveis depois do primeiro deploy, execute `docker compose up -d --no-deps app` com o mesmo `APP_IMAGE` da versão instalada para recriar o contêiner.

Quem tem acesso a Componentes consegue ver os nomes dos computadores desse grupo. A página usa o resultado de ping medido pelo Zabbix nos últimos cinco minutos. Quando o Zabbix não fornece uma medição recente, o computador aparece como **Sem teste recente**.
