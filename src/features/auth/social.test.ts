import type { SessionResponse } from '@dyce/shared';
import type { GoogleConfig } from './google-config';
import { signInWithSocial, socialLabel, socialProviders, type SocialDeps } from './social';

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

const cfg: GoogleConfig = {
  webClientId: 'web',
  iosClientId: 'ios',
  firebase: { apiKey: 'k', authDomain: 'd', projectId: 'p', appId: 'a' },
};
const session = { userId: 'u1', isNewUser: true } as unknown as SessionResponse;

function deps(over: Partial<SocialDeps> = {}): SocialDeps {
  return {
    google: cfg,
    getFirebaseIdToken: jest.fn(async () => 'firebase-token'),
    exchange: jest.fn(async () => session),
    describe: (e) => `described: ${(e as Error).message}`,
    isCancelled: (e) => (e as Error).message === 'cancelled',
    isUnavailable: (e) => ((e as Error).message === 'nope' ? 'No can do.' : null),
    ...over,
  };
}

describe('signInWithSocial', () => {
  it('trades Google for Firebase and Firebase for a Dyce session', async () => {
    const d = deps();
    const res = await signInWithSocial('google', d);
    expect(res).toEqual({ ok: true, session });
    expect(d.getFirebaseIdToken).toHaveBeenCalledWith(cfg);
    expect(d.exchange).toHaveBeenCalledWith('firebase-token');
  });

  it('says the build is not set up, without starting anything, when there is no Firebase config', async () => {
    const d = deps({ google: null });
    const res = await signInWithSocial('google', d);
    expect(res.ok).toBe(false);
    expect(res.ok === false && res.message).toMatch(/isn't set up in this build/);
    expect(d.getFirebaseIdToken).not.toHaveBeenCalled();
  });

  it('shows nothing when the person closes the Google sheet', async () => {
    const d = deps({
      getFirebaseIdToken: async () => {
        throw new Error('cancelled');
      },
    });
    expect(await signInWithSocial('google', d)).toEqual({ ok: false });
    expect(d.exchange).not.toHaveBeenCalled();
  });

  it('shows the native "cannot" text as it is, and describes any other failure', async () => {
    const a = deps({
      getFirebaseIdToken: async () => {
        throw new Error('nope');
      },
    });
    expect(await signInWithSocial('google', a)).toEqual({ ok: false, message: 'No can do.' });
    const b = deps({
      exchange: async () => {
        throw new Error('server said no');
      },
    });
    expect(await signInWithSocial('google', b)).toEqual({
      ok: false,
      message: 'described: server said no',
    });
  });

  it('keeps Apple as "not available yet" and never touches Google', async () => {
    const d = deps();
    const res = await signInWithSocial('apple', d);
    expect(res.ok === false && res.message).toMatch(/Apple isn't available yet/);
    expect(d.getFirebaseIdToken).not.toHaveBeenCalled();
  });
});
