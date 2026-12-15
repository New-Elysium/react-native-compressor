import { describe, expect, it } from '@jest/globals';
import { replaceLameApplicationAttributes } from '../src/expo-plugin/manifest';

const manifestWith = (application: Record<string, string>) =>
  ({
    manifest: {
      $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      application: [{ $: { 'android:name': '.MainApplication', ...application } }],
    },
  }) as any;

describe('expo plugin: TAndroidLame manifest conflicts', () => {
  it('replaces the attributes the app sets, keeping existing tools:replace entries', () => {
    const manifest = replaceLameApplicationAttributes(
      manifestWith({
        'android:allowBackup': 'false',
        'android:label': '@string/app_name',
        'tools:replace': 'android:icon',
      }),
    );

    expect(manifest.manifest.$['xmlns:tools']).toBe('http://schemas.android.com/tools');
    expect(manifest.manifest.application?.[0]?.$['tools:replace']).toBe('android:icon,android:allowBackup,android:label');
  });

  it('does not name attributes the app leaves unset', () => {
    const manifest = replaceLameApplicationAttributes(manifestWith({}));

    expect(manifest.manifest.application?.[0]?.$['tools:replace']).toBeUndefined();
  });
});
