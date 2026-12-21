import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatBrazilianPhone,
  isValidBrazilianPhone,
  isValidEmail,
  normalizeBrazilianPhone,
} from '../src/domain/contact.ts';

describe('celular brasileiro', () => {
  it('aceita DDD válido, 9 dígitos e normaliza para +55', () => {
    assert.equal(normalizeBrazilianPhone('(81) 98401-7739'), '+5581984017739');
    assert.equal(normalizeBrazilianPhone('+55 11 98765-4321'), '+5511987654321');
    assert.equal(formatBrazilianPhone('81984017739'), '(81) 98401-7739');
  });
  it('recusa DDD inválido, fixo e repetidos', () => {
    assert.equal(isValidBrazilianPhone('(00) 98401-7739'), false);
    assert.equal(isValidBrazilianPhone('(81) 3401-7739'), false);
    assert.equal(isValidBrazilianPhone('(81) 99999-9999'), false);
  });
});

describe('e-mail', () => {
  it('valida e normaliza', () => {
    assert.equal(isValidEmail(' Luiz@Exemplo.com.br '), true);
    assert.equal(isValidEmail('luiz@exemplo'), false);
    assert.equal(isValidEmail('luiz..silva@exemplo.com'), false);
    assert.equal(isValidEmail('luiz exemplo@exemplo.com'), false);
  });
});
