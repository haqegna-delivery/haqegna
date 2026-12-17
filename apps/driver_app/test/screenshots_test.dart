// Runs the driver journeys with screenshots on (see test/shot.dart).
import 'package:flutter_test/flutter_test.dart';

import 'app_test.dart' as app;
import 'money_test.dart' as money;
import 'onboarding_test.dart' as onboarding;
import 'shot.dart';
import 'work_test.dart' as work;

void main() {
  if (!screenshotsOn) {
    test('screenshots are off (set SCREENSHOTS=1)', () {});
    return;
  }
  setUpAll(loadShotFonts);
  app.main();
  onboarding.main();
  work.main();
  money.main();
}
