// Review screenshots of the driver screens (docs/design/screenshots/driver-app).
// shot() does nothing unless SCREENSHOTS=1; test/screenshots_test.dart runs the
// existing journeys with it switched on:
//   SCREENSHOTS=1 flutter test --update-goldens test/screenshots_test.dart
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:haqegna_driver/main.dart';

final screenshotsOn = Platform.environment['SCREENSHOTS'] == '1';

Future<void> loadShotFonts() async {
  Future<void> family(String name, List<String> files) async {
    final loader = FontLoader(name);
    for (final f in files) {
      final bytes = File(f).readAsBytesSync();
      loader.addFont(Future.value(ByteData.view(bytes.buffer)));
    }
    await loader.load();
  }

  const ui = '../../packages/haqegna_ui/fonts';
  await family('packages/haqegna_ui/NotoSans', [
    '$ui/NotoSans-Regular.ttf',
    '$ui/NotoSans-SemiBold.ttf',
    '$ui/NotoSans-Bold.ttf',
  ]);
  await family('packages/haqegna_ui/NotoSansEthiopic', [
    '$ui/NotoSansEthiopic-Regular.ttf',
    '$ui/NotoSansEthiopic-SemiBold.ttf',
    '$ui/NotoSansEthiopic-Bold.ttf',
  ]);
  final root = Platform.environment['FLUTTER_ROOT'];
  if (root != null) {
    final icons = File(
      '$root/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
    );
    if (icons.existsSync()) await family('MaterialIcons', [icons.path]);
  }
}

/// Saves the current screen as `test/screenshots/<name>.png` (SCREENSHOTS=1).
Future<void> shot(WidgetTester tester, String name) async {
  if (!screenshotsOn) return;
  await tester.pump(const Duration(milliseconds: 400));
  await expectLater(
    find.byType(DriverApp),
    matchesGoldenFile('screenshots/$name.png'),
  );
}
