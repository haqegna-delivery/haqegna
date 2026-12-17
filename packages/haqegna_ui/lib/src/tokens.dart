import 'package:flutter/widgets.dart';

/// Colour tokens (DOC-14 §3, design decisions 2026-12). Contrast on white unless noted:
/// primary 6.25:1 (white text on it), textSecondary 6.05:1, field 3.18:1 (WCAG 1.4.11).
/// Amber is a fill colour only: white on amber is 2.01:1 and is never used.
abstract final class HaqegnaColors {
  static const primary = Color(0xFF0B6E4F);
  static const primaryPressed = Color(0xFF095C42);
  static const primaryDeep = Color(0xFF073D2D);
  static const primaryContainer = Color(0xFFE8F5EF);
  static const accent = Color(0xFFF2A900); // never with white text
  static const accentText = Color(
    0xFF8A6100,
  ); // amber-toned text on white, 5.54:1
  static const accentContainer = Color(0xFFFFF4D6);
  static const textPrimary = Color(0xFF1A1A1A);
  static const textSecondary = Color(0xFF5F6368);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceVariant = Color(0xFFF5F6F7);
  static const border = Color(0xFFDADCE0); // dividers and card edges only
  static const field = Color(0xFF8C9196); // input outlines, 3.18:1
  static const success = Color(0xFF1B5E20);
  static const warning = Color(0xFFB54708);
  static const error = Color(0xFFC62828);
  static const info = Color(0xFF0B5394);

  // Dark theme (driver app night use).
  static const darkSurface = Color(0xFF121212);
  static const darkSurfaceHigh = Color(0xFF1E1F21);
  static const darkPrimary = Color(0xFF3DDC97);
}

/// Spacing scale (DOC-14 §5): 4-pt base.
abstract final class HaqegnaSpacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 24.0;
  static const xxl = 32.0;
  static const xxxl = 48.0;

  /// Horizontal screen margin on mobile.
  static const screenMargin = 16.0;
}

/// Corner radii (DOC-14 §5).
abstract final class HaqegnaRadius {
  static const control = 12.0;
  static const card = 16.0;
  static const bottomSheetTop = 24.0;
}

/// Touch targets: 48 dp minimum, 56 dp for the main action of a screen.
abstract final class HaqegnaSize {
  static const button = 52.0;
  static const primaryAction = 56.0;
}
