//@ts-ignore
import { AndroidConfig } from '@expo/config-plugins';

// TAndroidLame (the MP3 encoder) declares these on <application>, which fails the
// app's manifest merge whenever the app sets a different value (e.g.
// allowBackup="false"). tools:replace keeps the app's own value.
const LAME_APPLICATION_ATTRIBUTES = ['android:allowBackup', 'android:label', 'android:supportsRtl'];

export function replaceLameApplicationAttributes(manifest: AndroidConfig.Manifest.AndroidManifest) {
  AndroidConfig.Manifest.ensureToolsAvailable(manifest);
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  const attributes: Record<string, string | undefined> = application.$;
  // tools:replace may only name attributes the app itself sets.
  const replace = new Set(
    (attributes['tools:replace'] ?? '')
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
  );
  for (const name of LAME_APPLICATION_ATTRIBUTES) {
    if (attributes[name] !== undefined) replace.add(name);
  }
  if (replace.size > 0) {
    attributes['tools:replace'] = [...replace].join(',');
  }
  return manifest;
}
