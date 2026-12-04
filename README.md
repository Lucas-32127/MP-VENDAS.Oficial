# MP Vendas — Loja Online & Assistente IA

Aplicação web *mobile-first* desenvolvida para a **MP Vendas**, com catálogo de produtos, pesquisa e filtragem por categoria, carrinho com cálculo automático de taxa de entrega por zona, envio direto de pedidos para o WhatsApp, painel administrativo protegido e assistente inteligente integrado.

## Funcionalidades Principais

* **Catálogo e Pesquisa:** Visualização de produtos em grelha responsiva, filtragem por categoria (*Todos*, *Novidades*, *Eletrónicos*, *Moda*, *Casa*) e pesquisa rápida por nome ou categoria.
* **Carrinho e Cálculo de Entrega:** Adição e remoção de itens, cálculo automático de subtotal, taxa de entrega por zona e total a pagar.
* **Checkout via WhatsApp:** Geração automática da mensagem com os itens escolhidos, zona de entrega e total para o número **+244 976 234 420**.
* **Painel Administrativo (ADM):** Acesso restrito com autenticação por e-mail e senha cifrada (SHA-256), bloqueio temporário após tentativas falhadas, bloqueio automático por inatividade, alteração de credenciais e gestão de produtos (adicionar e apagar).
* **Assistente Inteligente (IA):** Responde diretamente a dúvidas sobre produtos, preços, taxas de entrega e contacto da loja, com suporte opcional a um *endpoint* HTTPS externo para perguntas de conhecimento global.
* **Estrutura PWA:** Preparado para trabalhar com `manifest.json`, *Service Worker* (`sw.js`) e ícones (`icon-192.png` e `icon-512.png`), facilitando a publicação web e o empacotamento em APK para Android.

## Estrutura de Ficheiros

* `index.html` — Interface da loja, carrinho, painel ADM, assistente IA e estilos/scripts principais.
* `manifest.json` — Metadados e configuração de aplicação web progressiva (PWA).
* `sw.js` — *Service Worker* para cache básico e carregamento rápido.
* `icon-192.png` e `icon-512.png` — Ícones da aplicação.
* `README.md` — Documentação do projeto.

## Como Publicar no GitHub Pages

1. Certifique-se de que o repositório está **Público** nas definições do GitHub.
2. Vá a **Settings** → **Pages**.
3. Em **Branch**, selecione `main` e a pasta `/ (root)`, e guarde.
4. Aguarde a publicação e abra o link gerado no navegador do telemóvel para testar a loja.

## Contacto

* **WhatsApp Oficial:** +244 976 234 420
