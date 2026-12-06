import { signInWithSocial, socialLabel, socialProviders } from './social';

describe('socialProviders', () => {
  it('offers Google everywhere and Apple on iOS only', () => {
    expect(socialProviders('ios')).toEqual(['google', 'apple']);
    expect(socialProviders('android')).toEqual(['google']);
    expect(socialProviders('web')).toEqual(['google']);
  });
});

describe('socialLabel', () => {
  it('says "Get started with" on the welcome screen and "Continue with" on login', () => {
    expect(socialLabel('google', 'start')).toBe('Get started with Google');
    expect(socialLabel('apple', 'start')).toBe('Get started with Apple');
    expect(socialLabel('google', 'continue')).toBe('Continue with Google');
    expect(socialLabel('apple', 'continue')).toBe('Continue with Apple');
  });
});

describe('signInWithSocial', () => {
  it('says plainly that it is not available yet, and points at phone and email', async () => {
    const res = await signInWithSocial('google');
    expect(res.ok).toBe(false);
    expect(res.message).toContain('Google');
    expect(res.message).toMatch(/phone number or email/);
  });
});
