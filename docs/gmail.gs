/**
 * Envia os códigos do Kokoro pelo seu Gmail. Cole em https://script.google.com
 * e siga docs/HOSPEDAGEM.md. Não escreva senhas neste arquivo.
 */

/** Rode uma vez: pede a autorização e mostra a senha para o Railway. */
function preparar() {
  const dados = PropertiesService.getScriptProperties();
  if (!dados.getProperty('SENHA')) {
    dados.setProperty('SENHA', Utilities.getUuid() + Utilities.getUuid());
  }
  Logger.log('KOKORO_GMAIL_SENHA: ' + dados.getProperty('SENHA'));
  Logger.log('E-mails que ainda pode enviar hoje: ' + MailApp.getRemainingDailyQuota());
}

/** Recebe os pedidos do servidor. Sem a senha certa, não envia nada. */
function doPost(pedido) {
  let resposta;
  try {
    const dados = JSON.parse(pedido.postData.contents);
    const senha = PropertiesService.getScriptProperties().getProperty('SENHA');
    if (!senha || dados.senha !== senha) {
      resposta = { ok: false, erro: 'senha_errada' };
    } else if (MailApp.getRemainingDailyQuota() < 1) {
      resposta = { ok: false, erro: 'limite_diario' };
    } else {
      MailApp.sendEmail({
        to: String(dados.para),
        subject: String(dados.assunto),
        body: String(dados.texto),
        htmlBody: String(dados.html),
        name: 'Kokoro',
      });
      resposta = { ok: true };
    }
  } catch (erro) {
    resposta = { ok: false, erro: 'falha_no_envio' };
  }
  return ContentService.createTextOutput(JSON.stringify(resposta)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
