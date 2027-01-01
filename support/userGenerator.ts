import { faker } from '@faker-js/faker';

// Every user created by the autotests has an email that starts with this prefix
export const EMAIL_PREFIX = 'aqa';

export interface User {
  name: string;
  lastName: string;
  email: string;
  password: string;
}

export const generateEmail = (): string =>
  `${EMAIL_PREFIX}-${Date.now()}${faker.string.alphanumeric({ length: 6, casing: 'lower' })}@test.com`;

export const generateUser = (): User => ({
  name: faker.string.alpha({ length: { min: 2, max: 20 } }),
  lastName: faker.string.alpha({ length: { min: 2, max: 20 } }),
  email: generateEmail(),
  // The first three characters guarantee a capital letter, a small letter and an integer
  password: `Aa1${faker.string.alphanumeric({ length: { min: 5, max: 12 } })}`,
});
