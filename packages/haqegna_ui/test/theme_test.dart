import 'package:flutter_test/flutter_test.dart';
import 'package:haqegna_ui/haqegna_ui.dart';

void main() {
  test('light theme uses the Haqegna primary colour', () {
    final theme = HaqegnaTheme.light();
    expect(theme.colorScheme.primary, HaqegnaColors.primary);
    expect(theme.colorScheme.error, HaqegnaColors.error);
  });

  test('dark theme uses the night primary colour', () {
    final theme = HaqegnaTheme.dark();
    expect(theme.colorScheme.primary, HaqegnaColors.darkPrimary);
    expect(theme.colorScheme.surface, HaqegnaColors.darkSurface);
  });

  test('body text keeps line height >= 1.5 for Amharic', () {
    final t = HaqegnaTheme.light().textTheme;
    expect(t.bodyLarge!.height, greaterThanOrEqualTo(1.5));
    expect(t.bodyMedium!.height, greaterThanOrEqualTo(1.5));
  });
}
