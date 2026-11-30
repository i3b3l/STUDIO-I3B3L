# V5 — Auditoria técnica

- V4 preservada; identidade, conteúdo e links mantidos.
- CSS e JavaScript compartilhados; favicon local; foco no conteúdo; alvos de interação ampliados; contraste dos rótulos ajustado; fallback de tema do sistema.
- Configuração Vercel inclui CSP sem scripts inline, proteção contra framing, nosniff, política de referência e restrição de câmera, microfone e localização.
- Verificações aprovadas: `node --check` no JavaScript, 10 referências locais existentes, um H1 por página, idioma pt-BR, botão de tema rotulado, ausência de scripts e estilos inline.
- Bloqueio: Chromium retornou ERR_BLOCKED_BY_ADMINISTRATOR em HTTP local, origem simulada e file://. Não foi possível verificar layout renderizado, persistência real do tema, navegação por teclado ou métricas Lighthouse. Cabeçalhos ainda não validados em hospedagem.
- Nenhuma publicação, alteração de repositório ou indexação realizada. Impeccable indisponível; princípios usados como referência.
