# BlocoVerse — site próprio (versão com servidor)

Roda sem o Claude. Servidor em Node (sem dependências) + o jogo em `public/`.

## Rodar no computador
    node server.js        # abre em http://localhost:3000
Para ser o dono (nome ³³³xitado e painel Admin):
    OWNER_KEY=minha-chave-secreta node server.js
e abra UMA vez: http://localhost:3000/?owner=minha-chave-secreta

## Publicar (GitHub + Render)
1. Suba esta pasta para um repositório no GitHub.
2. No Render: New > Web Service > escolha o repositório.
   Build Command: (vazio)   Start Command: node server.js
3. Em Environment, crie OWNER_KEY com uma chave só sua.
4. Abra https://SEU-SITE.onrender.com/?owner=SUA_CHAVE uma vez (fica salvo no navegador).

Sem essa chave o nome ³³³xitado aparece como "reservado" — é de propósito.
Atenção: no plano grátis do Render o arquivo data.json some quando o serviço reinicia;
para guardar as contas de forma permanente use um disco persistente.

## Não consegue entrar no site com sua senha?
A conta do jogo dentro do Claude e a do site são separadas. Para levar a conta para o site:
1. No jogo do Claude: Config > Backup e senha > "Gerar código" e copie o código.
2. No site, aberto uma vez com ?owner=SUA_CHAVE: crie qualquer conta, vá em Config > Backup e senha, cole o código e toque em "Restaurar backup".
3. Depois entre com seu usuário e a senha da conta restaurada.
Para trocar a senha: Config > Backup e senha > Trocar senha (o dono tem também "Definir sem a senha atual").

## O que tem no jogo (versão do site)
- Multiplayer em tempo real, chat entre jogadores, amigos (adicionar, pedidos, amigos), convites e salas privadas.
- Contas com senha, backup (Config > Backup e senha) e troca de senha.
- Bolinha azul admin (só para ³³³xitado, dono): vitória instantânea, voo, super velocidade, pulo infinito, teletransporte e invisibilidade, mais atalho para o Painel completo.
- Painel Admin: diamantes, verificado, banir (temporário ou permanente), dar itens, códigos (até 20) e tirar jogos do ar.
- 10 jogos 3D, Studio com vários estilos, loja com skins, asas e itens, Termos de Uso com Aceitar/Recusar.

## Multiplayer não funciona com amigos?
Na versão dentro do Claude, o amigo precisa abrir o link com permissão de colaborador e estar logado numa conta Claude.
No site próprio (Render) qualquer pessoa entra só com o link. Os dois precisam estar no MESMO servidor
(ex.: "Servidor 1") do MESMO jogo, ou usar o mesmo código de sala privada.
