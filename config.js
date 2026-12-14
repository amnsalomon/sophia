/**
 * CONFIGURAÇÃO DE MARKETING — PREENCHA SOMENTE ENTRE AS ASPAS.
 * Salve este arquivo e publique novamente no GitHub.
 * Deixe vazio para desativar a ferramenta correspondente.
 * Não coloque senhas, tokens de API ou o código completo do pixel aqui.
 */
window.SOPHIA_CONFIG = Object.freeze({
  // Formulário próprio (Cloudflare Worker "sophia-formulario"): recebe o contato, envia o e-mail
  // pelo SendGrid e guarda o lead no banco D1 "sophia-leads". Vazio: volta a usar Formspree/FormSubmit.
  leadEndpoint: "/api/lead",

  // Cloudflare Turnstile (antispam): chave PÚBLICA do site (não é segredo).
  // A chave secreta fica só no Cloudflare, no Worker, como TURNSTILE_SECRET.
  turnstileSiteKey: "0x4AAAAAAGvkiZuKIKrfrkv-",

  // Formspree (alternativa, não usada enquanto leadEndpoint estiver preenchido).
  // Formato: https://formspree.io/f/SEU_ID (não é uma chave secreta).
  // Destinatário a configurar no painel: contato@starmindai.ai.
  // Vazio: os dois formulários usam o FormSubmit para contato@starmindai.ai.
  formspreeEndpoint: "",

  // Meta: ID numérico do Pixel. Exemplo de formato: "123456789012345".
  metaPixelId: "423973299046967",

  // Google Analytics 4: ID de medição iniciado por G-. Exemplo: "G-XXXXXXXXXX".
  // Use o ID do fluxo da Web do GA4, não GTM-, AW-, UA- ou ID de propriedade numérico.
  googleAnalyticsId: "",

  // Google Ads: ID AW- e rótulo da conversão "Envio de formulário de lead".
  // Copie do snippet fornecido pelo Google Ads. Não use o número da conta.
  googleAdsId: "AW-17716186474",
  googleAdsConversionLabel: "GOiKCLzWp8wdEOqa3v9B"
});
