const { withAndroidManifest, withInfoPlist } = require('@expo/config-plugins');

const ANDROID_PERMISSIONS = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
];

function ensureUsesPermission(manifest, permissionName) {
  manifest['uses-permission'] = manifest['uses-permission'] || [];
  const exists = manifest['uses-permission'].some(
    (entry) => entry.$ && entry.$['android:name'] === permissionName,
  );
  if (!exists) {
    manifest['uses-permission'].push({
      $: { 'android:name': permissionName },
    });
  }
}

function ensureCompassFeature(manifest) {
  manifest['uses-feature'] = manifest['uses-feature'] || [];
  const featureName = 'android.hardware.sensor.compass';
  const exists = manifest['uses-feature'].some(
    (entry) => entry.$ && entry.$['android:name'] === featureName,
  );
  if (!exists) {
    manifest['uses-feature'].push({
      $: {
        'android:name': featureName,
        'android:required': 'false',
      },
    });
  }
}

const withNamazPermissions = (config) => {
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    for (const perm of ANDROID_PERMISSIONS) {
      ensureUsesPermission(manifest, perm);
    }
    ensureCompassFeature(manifest);
    return mod;
  });

  config = withInfoPlist(config, (mod) => {
    mod.modResults.NSLocationWhenInUseUsageDescription =
      mod.modResults.NSLocationWhenInUseUsageDescription ||
      'Namaz Times uses your location to compute accurate Qibla direction and true-north compass declination.';
    return mod;
  });

  return config;
};

module.exports = withNamazPermissions;
