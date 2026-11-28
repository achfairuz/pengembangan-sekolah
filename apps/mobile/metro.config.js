// Expo SDK 52+ otomatis mendukung monorepo (npm workspaces),
// sehingga package @sekolah/shared ikut di-bundle tanpa konfigurasi tambahan.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
