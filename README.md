<div align="center">
  <img src="assets/icon.svg" width="64" alt="i3b3l studio." />

  # i3b3l studio.

  **independent digital studio**

  materializing ideas, creating possibilities.

  [**Visit the studio ↗**](https://i3b3l.vercel.app) · [GitHub](https://github.com/i3b3l)

</div>

---

## Sobre

O **i3b3l studio.** é um estúdio digital independente dedicado a transformar pequenas ideias em produtos digitais úteis, intuitivos e cuidadosamente desenvolvidos.

Este repositório reúne o portfólio oficial do studio e a infraestrutura que mantém seus produtos publicados em sintonia com suas evoluções. A proposta é unir simplicidade visual, autonomia dos projetos e engenharia responsável.

## Produtos

| Produto | Propósito | Acesso |
| --- | --- | --- |
| **previe.** | Simulador de stories e status. Organize, visualize e compartilhe fotos e vídeos em 9:16. | [Aplicativo](https://previe-i3b3l.vercel.app) · [Portfólio](https://i3b3l.vercel.app/projetos/previe/) |
| **acerte.** | Estudo por questões. Pratique, revise e consolide seus conhecimentos de forma interativa. | [Aplicativo](https://acerte-i3b3l.vercel.app) · [Portfólio](https://i3b3l.vercel.app/projetos/acerte/) |

Apenas produtos aprovados e publicados integram o catálogo.

## Princípios

- Menos, mas melhor: interfaces minimalistas e conteúdo essencial.
- Produtos independentes, com identidade própria.
- Responsividade, acessibilidade e temas claro e escuro.
- Automação com validação, controle de versões e recuperação de falhas.

## Como funciona

Cada produto autorizado disponibiliza um manifesto versionado (`project.json`). O Studio Registry valida a identidade, a origem e a aprovação das informações antes de gerar as páginas do portfólio.

```mermaid
flowchart LR
    A[Produto publicado] --> B[Manifesto aprovado]
    B --> C[Studio Registry]
    C --> D[Validação e geração]
    D --> E[GitHub Actions]
    E --> F[Vercel]
```

A sincronização está configurada para execução diária às 12h23 UTC (8h23 em Porto Velho), além da execução manual. Alterações no código de um produto não são inferidas automaticamente: funcionalidades públicas devem ser registradas no manifesto, com incremento de versão.

Novas fontes precisam de cadastro e autorização explícita. Se uma fonte falhar na validação, a publicação é bloqueada, preservando o catálogo anterior.

## Tecnologia

HTML · CSS · JavaScript · Node.js · GitHub Actions · Vercel

Sem framework de frontend ou dependências de terceiros para o motor de catálogo.

| Diretório | Responsabilidade |
| --- | --- |
| `assets/` | Identidade visual e recursos estáticos |
| `projetos/` | Páginas individuais dos produtos |
| `catalog/` | Registro de produtos e manifestos validados |
| `templates/` | Modelos de geração das páginas |
| `scripts/` | Sincronização, validação, testes, recuperação e build |
| `.github/workflows/` | Auditoria e sincronização automatizadas |

## Desenvolvimento

Requisitos: Git e Node.js 22 ou superior.

```sh
git clone https://github.com/i3b3l/STUDIO-I3B3L.git
cd STUDIO-I3B3L
node scripts/build.mjs
```

O build reúne somente os arquivos públicos em `dist/`, diretório de saída configurado na Vercel. Utilize um servidor HTTP estático local para visualizar essa pasta.

Para consultar os manifestos reais sem modificar arquivos:

```sh
node scripts/ci-sync.mjs
```

Para executar a regressão técnica (shell POSIX):

```sh
for test in scale recovery release independence generate engine sync; do
  node "scripts/$test.test.mjs" || exit 1
done
```

A auditoria de navegador em `scripts/browser.test.mjs` utiliza Edge no Windows ou um executável Chromium indicado por `CHROME_PATH`.

## Publicação e manutenção

O domínio oficial é [i3b3l.vercel.app](https://i3b3l.vercel.app). A implantação utiliza a integração Git da Vercel; a sincronização com escrita ocorre somente no workflow da branch `main`.

A compilação exclui scripts internos, catálogos e templates do conteúdo servido pelo site. Consulte [Actions](https://github.com/i3b3l/STUDIO-I3B3L/actions) para acompanhar a automação.

---

<div align="center">

**by Izabel.**

made with :3

</div>
