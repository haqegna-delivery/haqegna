// Review screenshots of every customer screen (docs/design/screenshots/customer-app).
// Runs only with SCREENSHOTS=1, e.g.:
//   SCREENSHOTS=1 flutter test --update-goldens test/screenshots_test.dart
// The journey reuses the fakes of booking_test.dart; no production code is involved.
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:haqegna_auth/testing.dart';
import 'package:haqegna_core/haqegna_core.dart';
import 'package:haqegna_customer/booking/booking_api.dart';
import 'package:haqegna_customer/main.dart';

import 'booking_fake.dart';

final _skip = Platform.environment['SCREENSHOTS'] != '1';
final _config = AppConfig.parse(flavor: 'dev');

Future<void> _loadFonts() async {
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

Future<void> _settle(WidgetTester tester) async {
  for (var i = 0; i < 6; i++) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 20)),
    );
    await tester.pump(const Duration(milliseconds: 150));
  }
}

Future<void> _shot(WidgetTester tester, String name) async {
  await _settle(tester);
  await expectLater(
    find.byType(CustomerApp),
    matchesGoldenFile('screenshots/$name.png'),
  );
}

Future<void> _reveal(WidgetTester tester, Finder finder) async {
  if (finder.evaluate().isNotEmpty) return;
  final list = find
      .descendant(
        of: find.byType(ListView).last,
        matching: find.byType(Scrollable),
      )
      .first;
  for (final delta in [-300.0, 300.0]) {
    try {
      await tester.scrollUntilVisible(
        finder,
        delta,
        scrollable: list,
        maxScrolls: 15,
      );
      return;
    } on StateError {
      continue;
    }
  }
}

Future<void> _tap(WidgetTester tester, Finder finder) async {
  await _reveal(tester, finder);
  final f = finder.last;
  await tester.ensureVisible(f);
  await tester.pump(const Duration(milliseconds: 500));
  await tester.tap(f);
  await _settle(tester);
}

Future<void> _enter(WidgetTester tester, Finder finder, String text) async {
  await _reveal(tester, finder);
  final f = finder.last;
  await tester.ensureVisible(f);
  await tester.pump(const Duration(milliseconds: 500));
  await tester.enterText(f, text);
  await _settle(tester);
}

Future<void> _top(WidgetTester tester) async {
  final lists = find.byType(Scrollable);
  if (lists.evaluate().isEmpty) return;
  await tester.drag(lists.last, const Offset(0, 3000));
  await _settle(tester);
}

void _phone(WidgetTester tester) {
  tester.view.physicalSize = const Size(1080, 2340); // 360 × 780 dp
  tester.view.devicePixelRatio = 3;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
}

void main() {
  setUpAll(_loadFonts);

  testWidgets('sign-in screens', skip: _skip, (tester) async {
    _phone(tester);
    final fake = FakeBackend();
    BookingFake(fake);
    final controller = fake.controller(HaqegnaApp.customer);
    await tester.pumpWidget(
      CustomerApp(config: _config, controller: controller),
    );
    await tester.pump(const Duration(milliseconds: 300));
    await expectLater(
      find.byType(CustomerApp),
      matchesGoldenFile('screenshots/00-splash.png'),
    );
    await tester.runAsync(controller.start);
    await _shot(tester, '01-language');
    await _tap(tester, find.text('English'));
    await _tap(tester, find.text('Continue'));
    await _shot(tester, '02-phone');
    await _enter(tester, find.byKey(const Key('phone-field')), '0911234567');
    await _shot(tester, '03-phone-filled');
    await _tap(tester, find.widgetWithText(FilledButton, 'Continue'));
    await _shot(tester, '04-code');
    await _enter(tester, find.byKey(const Key('code-field')), '000000');
    await _shot(tester, '05-code-wrong');
    await _enter(tester, find.byKey(const Key('code-field')), '123456');
    await _shot(tester, '06-profile');
  });

  testWidgets('update required and Amharic home', skip: _skip, (tester) async {
    _phone(tester);
    final fake = FakeBackend(minVersion: '99.0.0');
    BookingFake(fake);
    final controller = fake.controller(HaqegnaApp.customer);
    await TokenStore(fake.kv, HaqegnaApp.customer).writeLanguage('en');
    await tester.pumpWidget(
      CustomerApp(config: _config, controller: controller),
    );
    await tester.runAsync(controller.start);
    await _shot(tester, '07-update-required');
  });

  testWidgets('home in Amharic', skip: _skip, (tester) async {
    _phone(tester);
    final backend = FakeBackend(profileStatus: 'COMPLETE')
      ..fullName = 'አበበ ከበደ';
    BookingFake(backend);
    final store = TokenStore(backend.kv, HaqegnaApp.customer);
    await store.writeLanguage('am');
    await store.writeTokens(
      StoredTokens(
        accessToken: 'access',
        refreshToken: 'refresh-token-value-000000',
        accessExpiresAt: DateTime.now().add(const Duration(minutes: 10)),
      ),
    );
    final controller = backend.controller(HaqegnaApp.customer);
    await tester.pumpWidget(
      CustomerApp(config: _config, controller: controller),
    );
    await tester.runAsync(controller.start);
    await _shot(tester, '08-home-amharic');
  });

  testWidgets('booking journey', skip: _skip, (tester) async {
    _phone(tester);
    final backend = FakeBackend(profileStatus: 'COMPLETE')
      ..fullName = 'Abebe Kebede';
    final booking = BookingFake(backend);
    final location = FakeLocation();
    final store = TokenStore(backend.kv, HaqegnaApp.customer);
    await store.writeLanguage('en');
    await store.writeTokens(
      StoredTokens(
        accessToken: 'access',
        refreshToken: 'refresh-token-value-000000',
        accessExpiresAt: DateTime.now().add(const Duration(minutes: 10)),
      ),
    );
    final controller = backend.controller(HaqegnaApp.customer);
    await tester.pumpWidget(
      CustomerApp(
        config: _config,
        controller: controller,
        overrides: [
          locationSourceProvider.overrideWithValue(location),
          photoPickerProvider.overrideWithValue(FakePhotos()),
          uploaderProvider.overrideWithValue(FakeUploader()),
        ],
      ),
    );
    await tester.runAsync(controller.start);
    await _shot(tester, '10-home');

    await _tap(tester, find.byKey(const Key('service-FURNITURE')));
    await _shot(tester, '11-pickup');
    location.point = (11.6, 37.4);
    await _tap(tester, find.byKey(const Key('use-location')));
    await _enter(tester, find.byKey(const Key('address')), 'Bahir Dar');
    await _tap(tester, find.byKey(const Key('place-continue')));
    await _shot(tester, '12-pickup-outside-area');
    location.point = (9.0108, 38.7613);
    await _tap(tester, find.byKey(const Key('use-location')));
    await _enter(
      tester,
      find.byKey(const Key('address')),
      'Merkato, Anwar mosque',
    );
    await _shot(tester, '13-pickup-filled');
    await _tap(tester, find.byKey(const Key('place-continue')));
    await _shot(tester, '14-dropoff');
    await _tap(tester, find.text('Shop'));
    await _tap(tester, find.byKey(const Key('place-continue')));

    await _shot(tester, '15-items-empty');
    await _tap(tester, find.byKey(const Key('add-item')));
    await _shot(tester, '16-item-editor');
    await _enter(
      tester,
      find.byKey(const Key('item-description')),
      '3-seat sofa',
    );
    await _enter(tester, find.byKey(const Key('item-kg')), '60');
    await _enter(tester, find.byKey(const Key('item-len')), '180');
    await _enter(tester, find.byKey(const Key('item-wid')), '85');
    await _enter(tester, find.byKey(const Key('item-hei')), '80');
    await _shot(tester, '17-item-editor-filled');
    await _tap(tester, find.byKey(const Key('item-save')));
    await _tap(tester, find.byKey(const Key('declare')));
    await _tap(tester, find.text('Take photo'));
    await _top(tester);
    await _shot(tester, '18-items');
    await _tap(tester, find.byKey(const Key('items-continue')));

    await _top(tester);
    await _shot(tester, '19-vehicle-and-price');
    await _tap(tester, find.byKey(const Key('vehicle-continue')));

    await _top(tester);
    await _shot(tester, '20-details');
    await _tap(tester, find.byKey(const Key('receiver-me')));
    await _enter(tester, find.byKey(const Key('receiver-name')), 'Mulu Alemu');
    await _enter(tester, find.byKey(const Key('receiver-phone')), '12345');
    await _shot(tester, '21-details-invalid-phone');
    await _enter(
      tester,
      find.byKey(const Key('receiver-phone')),
      '0922 000 111',
    );
    await _tap(tester, find.byKey(const Key('book-now')));

    await _top(tester);
    await _shot(tester, '22-trip-searching');
    booking.setStatus('DRIVER_ASSIGNED');
    await tester.drag(find.byType(ListView).last, const Offset(0, 400));
    await tester.pump(const Duration(seconds: 1));
    await _settle(tester);
    await _top(tester);
    await _shot(tester, '23-trip-driver-assigned');
    await _tap(tester, find.byKey(const Key('cancel-trip')));
    await _shot(tester, '24-cancel-sheet');
    await _tap(tester, find.text('I found another way'));
    await _tap(tester, find.byKey(const Key('confirm-cancel')));
    await _top(tester);
    await _shot(tester, '25-trip-cancelled');
  });

  testWidgets('trips and profile', skip: _skip, (tester) async {
    _phone(tester);
    final backend = FakeBackend(profileStatus: 'COMPLETE')
      ..fullName = 'Abebe Kebede';
    final booking = BookingFake(backend)..setStatus('COMPLETED');
    final store = TokenStore(backend.kv, HaqegnaApp.customer);
    await store.writeLanguage('en');
    await store.writeTokens(
      StoredTokens(
        accessToken: 'access',
        refreshToken: 'refresh-token-value-000000',
        accessExpiresAt: DateTime.now().add(const Duration(minutes: 10)),
      ),
    );
    final controller = backend.controller(HaqegnaApp.customer);
    await tester.pumpWidget(
      CustomerApp(config: _config, controller: controller),
    );
    await tester.runAsync(controller.start);
    await _settle(tester);
    expect(booking, isNotNull);
    await _tap(tester, find.text('Trips'));
    await _shot(tester, '30-trips');
    await _tap(tester, find.textContaining('Saris, Abo church · Completed'));
    await _top(tester);
    await _shot(tester, '31-trip-completed-rating');
  });
}
