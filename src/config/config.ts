import dotenv from 'dotenv';
dotenv.config();

export const config = {
  email: process.env.LOGIN_EMAIL!,
  password: process.env.LOGIN_PASSWORD!,
  labels: (process.env.LABELS || '').split(',').map(l => l.trim()),
  contactsUrl: process.env.CONTACTS_URL!,
};
