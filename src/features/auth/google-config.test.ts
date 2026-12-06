import { iosUrlSchemeFor, readGoogleConfig } from './google-config';

const full = {
  webClientId: '123-web.apps.googleusercontent.com',
  iosClientId: '123-ios.apps.googleusercontent.com',
  firebaseApiKey: 'AIzaFake',
  firebaseAuthDomain: 'dyce-app.firebaseapp.com',
  firebaseProjectId: 'dyce-app',
  firebaseAppId: '1:123:web:abc',
};

describe('readGoogleConfig', () => {
  it('reads a complete configuration', () => {
    expect(readGoogleConfig(full)).toEqual({
      webClientId: '123-web.apps.googleusercontent.com',
      iosClientId: '123-ios.apps.googleusercontent.com',
      firebase: {
        apiKey: 'AIzaFake',
        authDomain: 'dyce-app.firebaseapp.com',
        projectId: 'dyce-app',
        appId: '1:123:web:abc',
      },
    });
  });

  it('is null when the web client id or a Firebase value is missing or blank', () => {
    expect(readGoogleConfig({})).toBeNull();
    expect(readGoogleConfig({ ...full, webClientId: '' })).toBeNull();
    expect(readGoogleConfig({ ...full, firebaseApiKey: '  ' })).toBeNull();
    expect(readGoogleConfig({ ...full, firebaseProjectId: undefined })).toBeNull();
    expect(readGoogleConfig({ ...full, firebaseAppId: {} })).toBeNull();
  });

  it('works without an iOS client id (Android only) and fills in the auth domain', () => {
    const c = readGoogleConfig({ ...full, iosClientId: undefined, firebaseAuthDomain: undefined });
    expect(c?.iosClientId).toBeNull();
    expect(c?.firebase.authDomain).toBe('dyce-app.firebaseapp.com');
  });
});

describe('iosUrlSchemeFor', () => {
  it('reverses an iOS client id into its URL scheme', () => {
    expect(iosUrlSchemeFor('123-ios.apps.googleusercontent.com')).toBe(
      'com.googleusercontent.apps.123-ios',
    );
  });

  it('is null for anything else', () => {
    expect(iosUrlSchemeFor(null)).toBeNull();
    expect(iosUrlSchemeFor('')).toBeNull();
    expect(iosUrlSchemeFor('not-a-client-id')).toBeNull();
    expect(iosUrlSchemeFor('.apps.googleusercontent.com')).toBeNull();
  });
});
