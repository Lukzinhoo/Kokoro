import { sendContactCode, verifyContactCode } from './contactVerification';

export async function sendPhoneCode(phone: string): Promise<void> {
  await sendContactCode('phone', phone);
}

export async function verifyPhoneCode(phone: string, code: string): Promise<void> {
  await verifyContactCode('phone', phone, code);
}

export async function sendEmailCode(email: string): Promise<void> {
  await sendContactCode('email', email);
}

export async function verifyEmailCode(email: string, code: string): Promise<void> {
  await verifyContactCode('email', email, code);
}
