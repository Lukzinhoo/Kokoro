const TEST_CODE = '123456';

export async function sendPhoneCode(
  phone: string
): Promise<void> {
  if (!__DEV__) {
    throw new Error(
      'O servico de SMS real ainda nao foi configurado.'
    );
  }

  if (!/^\+55[1-9]\d9\d{8}$/.test(phone)) {
    throw new Error('Numero de celular invalido.');
  }
}

export async function verifyPhoneCode(
  phone: string,
  code: string
): Promise<void> {
  if (!__DEV__) {
    throw new Error(
      'A verificacao real ainda nao foi configurada.'
    );
  }

  if (!/^\+55[1-9]\d9\d{8}$/.test(phone)) {
    throw new Error('Numero de celular invalido.');
  }

  if (code !== TEST_CODE) {
    throw new Error(
      'Codigo incorreto. Tente novamente.'
    );
  }
}
