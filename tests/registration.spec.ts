import { expect, test, type Locator } from '@playwright/test';
import { EMAIL_PREFIX, generateUser, type User } from '../support/userGenerator';

const RED = 'rgb(220, 53, 69)';

const PASSWORD_ERROR =
  'Password has to be from 8 to 15 characters long and contain at least one integer, one capital, and one small letter';

type FieldName = 'name' | 'lastName' | 'email' | 'password' | 'repeatPassword';

test.describe('Registration', () => {
  let user: User;
  let modal: Locator;
  let registerButton: Locator;
  // In the app the labels of "Name" and "Last name" point to the email input,
  // so getByLabel() finds the wrong element and the fields are located by id
  let fields: Record<FieldName, Locator>;

  const fillAndBlur = async (field: Locator, value: string) => {
    await field.fill(value);
    await field.blur();
  };

  const fillForm = async (data: User & { repeatPassword?: string }) => {
    await fillAndBlur(fields.name, data.name);
    await fillAndBlur(fields.lastName, data.lastName);
    await fillAndBlur(fields.email, data.email);
    await fillAndBlur(fields.password, data.password);
    await fillAndBlur(fields.repeatPassword, data.repeatPassword ?? data.password);
  };

  const errorOf = (field: Locator) => field.locator('xpath=..').locator('.invalid-feedback');

  const expectError = async (field: Locator, message: string) => {
    await expect(errorOf(field)).toHaveText(message);
    await expect(field).toHaveCSS('border-color', RED);
    await expect(registerButton).toBeDisabled();
  };

  const expectValid = async (field: Locator) => {
    await expect(field).toHaveClass(/ng-valid/);
    await expect(field).not.toHaveClass(/is-invalid/);
    await expect(errorOf(field)).toHaveCount(0);
  };

  test.beforeEach(async ({ page }) => {
    user = generateUser();
    modal = page.locator('.modal-content');
    registerButton = modal.getByRole('button', { name: 'Register' });
    fields = {
      name: modal.locator('#signupName'),
      lastName: modal.locator('#signupLastName'),
      email: modal.locator('#signupEmail'),
      password: modal.locator('#signupPassword'),
      repeatPassword: modal.locator('#signupRepeatPassword'),
    };

    await page.goto('/');
    await page.getByRole('button', { name: 'Sign up' }).click();
    await expect(modal.getByRole('heading', { name: 'Registration' })).toBeVisible();
  });

  test.describe('Positive', () => {
    test('registers a new user with valid data', async ({ page }) => {
      expect(user.email.startsWith(EMAIL_PREFIX)).toBe(true);
      await fillForm(user);
      await expect(registerButton).toBeEnabled();

      const signupResponse = page.waitForResponse('**/api/auth/signup');
      await registerButton.click();

      expect((await signupResponse).status()).toBe(201);
      await expect(page).toHaveURL(/\/panel\/garage$/);
      await expect(page.getByRole('heading', { name: 'Garage' })).toBeVisible();
      await expect(modal).toBeHidden();
    });

    const validValues: { field: FieldName; title: string; value: string }[] = [
      { field: 'name', title: 'min length (2)', value: 'Jo' },
      { field: 'name', title: 'max length (20)', value: 'A'.repeat(20) },
      { field: 'lastName', title: 'min length (2)', value: 'Li' },
      { field: 'lastName', title: 'max length (20)', value: 'B'.repeat(20) },
      { field: 'password', title: 'min length (8)', value: 'Qwerty12' },
      { field: 'password', title: 'max length (15)', value: 'Qwerty123456789' },
    ];

    for (const { field, title, value } of validValues) {
      test(`accepts ${field} of ${title}`, async () => {
        await fillAndBlur(fields[field], value);
        await expectValid(fields[field]);
      });
    }
  });

  test.describe('Negative', () => {
    test('Register button is disabled for an empty form', async () => {
      await expect(registerButton).toBeDisabled();
    });

    for (const field of ['name', 'lastName', 'email', 'password', 'repeatPassword'] as const) {
      test(`empty ${field} is highlighted in red and blocks registration`, async () => {
        await fillForm(user);
        await expect(registerButton).toBeEnabled();

        await fillAndBlur(fields[field], '');

        await expect(errorOf(fields[field])).toBeVisible();
        await expect(fields[field]).toHaveCSS('border-color', RED);
        await expect(registerButton).toBeDisabled();
      });
    }

    const invalidValues: { field: FieldName; title: string; value: string; error: string }[] = [
      { field: 'name', title: 'digits', value: 'John1', error: 'Name is invalid' },
      { field: 'name', title: 'non-English letters', value: 'Джон', error: 'Name is invalid' },
      { field: 'name', title: 'special characters', value: 'J@hn', error: 'Name is invalid' },
      { field: 'name', title: '1 character', value: 'J', error: 'Name has to be from 2 to 20 characters long' },
      { field: 'name', title: '21 characters', value: 'A'.repeat(21), error: 'Name has to be from 2 to 20 characters long' },

      { field: 'lastName', title: 'digits', value: 'Doe1', error: 'Last name is invalid' },
      { field: 'lastName', title: 'non-English letters', value: 'Доу', error: 'Last name is invalid' },
      { field: 'lastName', title: 'special characters', value: 'D_oe', error: 'Last name is invalid' },
      { field: 'lastName', title: '1 character', value: 'D', error: 'Last name has to be from 2 to 20 characters long' },
      { field: 'lastName', title: '21 characters', value: 'B'.repeat(21), error: 'Last name has to be from 2 to 20 characters long' },

      { field: 'email', title: 'empty value', value: '', error: 'Email required' },
      { field: 'email', title: 'no @', value: 'aqa-user.test.com', error: 'Email is incorrect' },
      { field: 'email', title: 'no domain', value: 'aqa-user@', error: 'Email is incorrect' },
      { field: 'email', title: 'no local part', value: '@test.com', error: 'Email is incorrect' },
      { field: 'email', title: 'no top-level domain', value: 'aqa-user@test', error: 'Email is incorrect' },
      { field: 'email', title: 'space inside', value: 'aqa user@test.com', error: 'Email is incorrect' },

      { field: 'password', title: 'empty value', value: '', error: 'Password required' },
      { field: 'password', title: '7 characters', value: 'Qwerty1', error: PASSWORD_ERROR },
      { field: 'password', title: '16 characters', value: 'Qwerty1234567890', error: PASSWORD_ERROR },
      { field: 'password', title: 'no integer', value: 'Qwertyuiop', error: PASSWORD_ERROR },
      { field: 'password', title: 'no capital letter', value: 'qwerty123', error: PASSWORD_ERROR },
      { field: 'password', title: 'no small letter', value: 'QWERTY123', error: PASSWORD_ERROR },

      { field: 'repeatPassword', title: 'empty value', value: '', error: 'Re-enter password required' },
      { field: 'repeatPassword', title: 'different password', value: 'Different1', error: 'Passwords do not match' },
    ];

    for (const { field, title, value, error } of invalidValues) {
      test(`shows an error for ${field}: ${title}`, async () => {
        // All the other fields are valid, so only this one can disable the button
        await fillForm({ ...user, [field]: value, repeatPassword: field === 'repeatPassword' ? value : user.password });
        await expectError(fields[field], error);
      });
    }

    test('does not register a user with an already existing email', async ({ page, request }) => {
      const created = await request.post('/api/auth/signup', { data: { ...user, repeatPassword: user.password } });
      expect(created.status()).toBe(201);

      await fillForm(user);
      const signupResponse = page.waitForResponse('**/api/auth/signup');
      await registerButton.click();

      expect((await signupResponse).status()).toBe(400);
      await expect(modal.locator('.alert-danger')).toHaveText('User already exists');
      await expect(page).not.toHaveURL(/\/panel\/garage/);
    });
  });

  // The app does not meet these requirements. The tests assert what the requirements say
  // and are marked with test.fail(): once a bug is fixed, its test will ask to remove the mark
  test.describe('Known bugs', () => {
    test('empty Name shows "Name is required"', async () => {
      test.fail(true, 'Actual message: "Name required"');
      await fillAndBlur(fields.name, '');
      await expect(errorOf(fields.name)).toHaveText('Name is required');
    });

    test('empty Last name shows "Last name is required"', async () => {
      test.fail(true, 'Actual message: "Last name required"');
      await fillAndBlur(fields.lastName, '');
      await expect(errorOf(fields.lastName)).toHaveText('Last name is required');
    });

    test('spaces around Name are trimmed', async () => {
      test.fail(true, 'Actual result: "Name is invalid"');
      await fillAndBlur(fields.name, '  John  ');
      await expectValid(fields.name);
    });

    test('spaces around Last name are trimmed', async () => {
      test.fail(true, 'Actual result: "Last name is invalid"');
      await fillAndBlur(fields.lastName, '  Doe  ');
      await expectValid(fields.lastName);
    });
  });
});
