import 'package:material_ui/material_ui.dart';

import 'tokens.dart';

/// Material themes built from the DOC-14 tokens.
///
/// Fonts (Noto Sans + Noto Sans Ethiopic, DOC-14 §4) are bundled in Milestone 3;
/// until then the platform font is used. Amharic needs line height ≥ 1.5.
abstract final class HaqegnaTheme {
  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: HaqegnaColors.primary,
      primary: HaqegnaColors.primary,
      onPrimary: Colors.white,
      primaryContainer: HaqegnaColors.primaryContainer,
      secondary: HaqegnaColors.accent,
      onSecondary: HaqegnaColors.textPrimary,
      surface: HaqegnaColors.surface,
      onSurface: HaqegnaColors.textPrimary,
      error: HaqegnaColors.error,
      onError: Colors.white,
      outline: HaqegnaColors.border,
    );
    return _base(scheme);
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: HaqegnaColors.darkPrimary,
      brightness: Brightness.dark,
      primary: HaqegnaColors.darkPrimary,
      onPrimary: HaqegnaColors.darkSurface,
      surface: HaqegnaColors.darkSurface,
      onSurface: Colors.white,
    );
    return _base(scheme);
  }

  static ThemeData _base(ColorScheme scheme) => ThemeData(
    colorScheme: scheme,
    useMaterial3: true,
    textTheme: const TextTheme(
      bodyLarge: TextStyle(fontSize: 16, height: 1.5),
      bodyMedium: TextStyle(fontSize: 14, height: 1.5),
    ),
    cardTheme: const CardThemeData(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(HaqegnaRadius.card)),
      ),
    ),
  );
}
