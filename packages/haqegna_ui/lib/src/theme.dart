import 'package:material_ui/material_ui.dart';

import 'tokens.dart';

/// Material themes built from the Haqegna tokens.
///
/// Noto Sans with Noto Sans Ethiopic as fallback for Amharic (bundled in this package).
/// Body text keeps line height >= 1.5 for Amharic. Buttons are at least 48 dp tall.
abstract final class HaqegnaTheme {
  static const fontFamily = 'NotoSans';
  static const package = 'haqegna_ui';
  static const _fallback = [
    'NotoSansEthiopic',
  ]; // prefixed with the package by TextStyle

  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: HaqegnaColors.primary,
      primary: HaqegnaColors.primary,
      onPrimary: Colors.white,
      primaryContainer: HaqegnaColors.primaryContainer,
      onPrimaryContainer: HaqegnaColors.primaryDeep,
      secondary: HaqegnaColors.accent,
      onSecondary: HaqegnaColors.textPrimary,
      secondaryContainer: HaqegnaColors.accentContainer,
      onSecondaryContainer: HaqegnaColors.textPrimary,
      surface: HaqegnaColors.surface,
      onSurface: HaqegnaColors.textPrimary,
      onSurfaceVariant: HaqegnaColors.textSecondary,
      surfaceContainerLowest: Colors.white,
      surfaceContainerLow: HaqegnaColors.surfaceVariant,
      surfaceContainer: HaqegnaColors.surfaceVariant,
      surfaceContainerHigh: const Color(0xFFEEF0F1),
      error: HaqegnaColors.error,
      onError: Colors.white,
      outline: HaqegnaColors.field,
      outlineVariant: HaqegnaColors.border,
    );
    return _base(scheme, scaffold: HaqegnaColors.surfaceVariant);
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: HaqegnaColors.darkPrimary,
      brightness: Brightness.dark,
      primary: HaqegnaColors.darkPrimary,
      onPrimary: HaqegnaColors.darkSurface,
      surface: HaqegnaColors.darkSurface,
      onSurface: Colors.white,
      secondary: HaqegnaColors.accent,
      onSecondary: HaqegnaColors.textPrimary,
    );
    return _base(scheme, scaffold: HaqegnaColors.darkSurface);
  }

  static TextTheme _text(Color ink, Color muted) {
    TextStyle s(
      double size,
      FontWeight w, {
      double height = 1.4,
      Color? color,
    }) => TextStyle(
      fontFamily: fontFamily,
      package: package,
      fontFamilyFallback: _fallback,
      fontSize: size,
      fontWeight: w,
      height: height,
      color: color ?? ink,
    );
    return TextTheme(
      displaySmall: s(32, FontWeight.w700, height: 1.25),
      headlineMedium: s(28, FontWeight.w700, height: 1.25),
      headlineSmall: s(24, FontWeight.w700, height: 1.3),
      titleLarge: s(20, FontWeight.w700, height: 1.3),
      titleMedium: s(17, FontWeight.w600),
      titleSmall: s(15, FontWeight.w600),
      bodyLarge: s(16, FontWeight.w400, height: 1.5),
      bodyMedium: s(14, FontWeight.w400, height: 1.5),
      bodySmall: s(13, FontWeight.w400, height: 1.5, color: muted),
      labelLarge: s(16, FontWeight.w600, height: 1.25),
      labelMedium: s(13, FontWeight.w600),
      labelSmall: s(12, FontWeight.w600),
    );
  }

  static ThemeData _base(ColorScheme scheme, {required Color scaffold}) {
    final dark = scheme.brightness == Brightness.dark;
    final ink = scheme.onSurface;
    final muted = dark ? Colors.white70 : HaqegnaColors.textSecondary;
    final text = _text(ink, muted);
    final controlShape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(HaqegnaRadius.control),
    );
    const buttonSize = Size(64, HaqegnaSize.button);
    final cardColor = dark ? HaqegnaColors.darkSurfaceHigh : Colors.white;
    OutlineInputBorder border(Color c, [double w = 1]) => OutlineInputBorder(
      borderRadius: BorderRadius.circular(HaqegnaRadius.control),
      borderSide: BorderSide(color: c, width: w),
    );

    return ThemeData(
      colorScheme: scheme,
      useMaterial3: true,
      fontFamily: fontFamily,
      fontFamilyFallback: _fallback,
      package: package,
      scaffoldBackgroundColor: scaffold,
      textTheme: text,
      visualDensity: VisualDensity.standard,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      appBarTheme: AppBarTheme(
        backgroundColor: scaffold,
        foregroundColor: ink,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 1,
        centerTitle: false,
        titleTextStyle: text.titleLarge,
      ),
      cardTheme: CardThemeData(
        color: cardColor,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        margin: const EdgeInsets.symmetric(vertical: HaqegnaSpacing.xs),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(HaqegnaRadius.card),
          side: BorderSide(color: dark ? Colors.white12 : HaqegnaColors.border),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: buttonSize,
          shape: controlShape,
          textStyle: text.labelLarge,
          padding: const EdgeInsets.symmetric(horizontal: HaqegnaSpacing.xl),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: buttonSize,
          shape: controlShape,
          textStyle: text.labelLarge,
          foregroundColor: dark ? Colors.white : HaqegnaColors.primary,
          side: BorderSide(color: dark ? Colors.white38 : HaqegnaColors.field),
          padding: const EdgeInsets.symmetric(horizontal: HaqegnaSpacing.xl),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          minimumSize: const Size(48, 48),
          shape: controlShape,
          textStyle: text.labelLarge,
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(minimumSize: const Size(48, 48)),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: dark ? HaqegnaColors.darkSurfaceHigh : Colors.white,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 16,
        ),
        border: border(dark ? Colors.white38 : HaqegnaColors.field),
        enabledBorder: border(dark ? Colors.white38 : HaqegnaColors.field),
        focusedBorder: border(scheme.primary, 2),
        errorBorder: border(scheme.error),
        focusedErrorBorder: border(scheme.error, 2),
        labelStyle: text.bodyLarge?.copyWith(color: muted),
        floatingLabelStyle: text.bodyMedium?.copyWith(
          color: scheme.primary,
          fontWeight: FontWeight.w600,
        ),
        helperStyle: text.bodySmall,
        errorStyle: text.bodySmall?.copyWith(
          color: scheme.error,
          fontWeight: FontWeight.w600,
        ),
        helperMaxLines: 3,
        errorMaxLines: 3,
      ),
      chipTheme: ChipThemeData(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
        side: BorderSide(color: dark ? Colors.white38 : HaqegnaColors.border),
        labelStyle: text.labelMedium,
        backgroundColor: cardColor,
        selectedColor: dark
            ? scheme.primary.withValues(alpha: 0.25)
            : HaqegnaColors.primaryContainer,
        checkmarkColor: scheme.primary,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      ),
      listTileTheme: ListTileThemeData(
        contentPadding: const EdgeInsets.symmetric(
          horizontal: HaqegnaSpacing.lg,
        ),
        minVerticalPadding: HaqegnaSpacing.md,
        titleTextStyle: text.titleSmall,
        subtitleTextStyle: text.bodySmall,
        iconColor: scheme.primary,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(HaqegnaRadius.card),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: dark ? HaqegnaColors.darkSurfaceHigh : Colors.white,
        surfaceTintColor: Colors.transparent,
        indicatorColor: dark
            ? scheme.primary.withValues(alpha: 0.25)
            : HaqegnaColors.primaryContainer,
        elevation: 2,
        height: 72,
        labelTextStyle: WidgetStateProperty.resolveWith(
          (s) => text.labelMedium?.copyWith(
            color: s.contains(WidgetState.selected) ? scheme.primary : muted,
          ),
        ),
        iconTheme: WidgetStateProperty.resolveWith(
          (s) => IconThemeData(
            color: s.contains(WidgetState.selected) ? scheme.primary : muted,
          ),
        ),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: dark ? HaqegnaColors.darkSurfaceHigh : Colors.white,
        surfaceTintColor: Colors.transparent,
        showDragHandle: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(HaqegnaRadius.bottomSheetTop),
          ),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: dark ? HaqegnaColors.darkSurfaceHigh : Colors.white,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(HaqegnaRadius.card + 4),
        ),
        titleTextStyle: text.titleLarge,
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: dark ? Colors.white : HaqegnaColors.textPrimary,
        contentTextStyle: text.bodyMedium?.copyWith(
          color: dark ? HaqegnaColors.textPrimary : Colors.white,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(HaqegnaRadius.control),
        ),
      ),
      dividerTheme: DividerThemeData(
        color: dark ? Colors.white12 : HaqegnaColors.border,
        space: 1,
        thickness: 1,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(color: scheme.primary),
      switchTheme: SwitchThemeData(
        trackOutlineColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected)
              ? Colors.transparent
              : HaqegnaColors.field,
        ),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: SegmentedButton.styleFrom(
          minimumSize: const Size(48, 48),
          textStyle: text.labelMedium,
        ),
      ),
    );
  }
}
