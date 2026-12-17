import 'dart:async';

import 'package:cupertino_ui/cupertino_ui.dart'
    show GlobalCupertinoLocalizations;
import 'package:flutter_localizations/flutter_localizations.dart'
    show GlobalWidgetsLocalizations;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:haqegna_auth/haqegna_auth.dart';
import 'package:haqegna_core/haqegna_core.dart';
import 'package:haqegna_ui/haqegna_ui.dart';

import 'home_screen.dart';
import 'l10n/app_localizations.dart';
import 'profile_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final config = AppConfig.fromEnvironment();
  final controller = await createAuthController(
    config: config,
    app: HaqegnaApp.customer,
  );
  unawaited(controller.start());
  runApp(CustomerApp(config: config, controller: controller));
}

class CustomerApp extends StatefulWidget {
  const CustomerApp({
    super.key,
    required this.config,
    required this.controller,
    this.locale,
    this.overrides = const [],
  });

  final AppConfig config;
  final AuthController controller;

  /// Overrides the chosen or device language (tests).
  final Locale? locale;

  /// Provider overrides (tests: location, photos).
  final List<Override> overrides;

  @override
  State<CustomerApp> createState() => _CustomerAppState();
}

class _CustomerAppState extends State<CustomerApp> {
  late final GoRouter _router = buildAuthRouter(
    controller: widget.controller,
    appName: 'ሀቀኛ · Haqegna',
    profile: (_) => const CustomerProfileScreen(),
    home: (_) => const HomeScreen(),
  );

  @override
  void dispose() {
    _router.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ProviderScope(
      overrides: [
        authControllerProvider.overrideWithValue(widget.controller),
        ...widget.overrides,
      ],
      child: ListenableBuilder(
        listenable: widget.controller,
        builder: (context, _) {
          final chosen = widget.controller.language;
          return MaterialApp.router(
            debugShowCheckedModeBanner: false,
            onGenerateTitle: (context) => AppLocalizations.of(context).appTitle,
            theme: HaqegnaTheme.light(),
            locale: widget.locale ?? (chosen == null ? null : Locale(chosen)),
            supportedLocales: AppLocalizations.supportedLocales,
            localizationsDelegates: const [
              AppLocalizations.delegate,
              AuthLocalizations.delegate,
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            debugShowCheckedModeBanner: !widget.config.isProduction,
            routerConfig: _router,
          );
        },
      ),
    );
  }
}
