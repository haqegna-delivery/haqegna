import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:haqegna_core/haqegna_core.dart';
import 'package:haqegna_ui/haqegna_ui.dart';

import '../auth_controller.dart';
import '../l10n/auth_localizations.dart';
import '../widgets.dart';

/// CS-01 / DS-01: splash while app-config and the session load; retry on
/// failure. Same design as the native splash (brand book p. 16): the
/// bilingual stacked logo on Ink, the brand line at the bottom.
class SplashScreen extends ConsumerWidget {
  const SplashScreen({super.key, required this.appName});

  final String appName;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(authControllerProvider);
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final failed = controller.stage == AuthStage.startFailed;
        final l10n = AuthLocalizations.of(context);
        const cotton = HaqegnaBrandColors.cotton;
        return AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle.light.copyWith(
            statusBarColor: Colors.transparent,
            systemNavigationBarColor: HaqegnaBrandColors.ink,
          ),
          child: Scaffold(
            backgroundColor: HaqegnaBrandColors.ink,
            body: Semantics(
              label: appName,
              // Not a SafeArea: centred on the whole screen like the native
              // splash, so nothing moves when Flutter takes over.
              child: SizedBox.expand(
                child: Stack(
                  children: [
                    const Center(child: HaqegnaSplashLogo()),
                    Align(
                      alignment: const Alignment(0, 0.62),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: HaqegnaSpacing.xl,
                        ),
                        child: failed
                            ? Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    l10n.startErrorTitle,
                                    textAlign: TextAlign.center,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleMedium
                                        ?.copyWith(color: cotton),
                                  ),
                                  const SizedBox(height: HaqegnaSpacing.sm),
                                  Text(
                                    l10n.errorOffline,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      color: cotton.withValues(alpha: 0.8),
                                    ),
                                  ),
                                  const SizedBox(height: HaqegnaSpacing.lg),
                                  PrimaryButton(
                                    label: l10n.retry,
                                    onPressed: controller.start,
                                  ),
                                ],
                              )
                            : const SizedBox.square(
                                dimension: 24,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.5,
                                  color: HaqegnaBrandColors.adey,
                                ),
                              ),
                      ),
                    ),
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: math.max(
                        48,
                        MediaQuery.paddingOf(context).bottom + 12,
                      ),
                      child: Center(
                        child: Text(
                          'Trust in every delivery',
                          style: TextStyle(
                            fontSize: 13,
                            color: cotton.withValues(alpha: 0.75),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class LanguageScreen extends ConsumerWidget {
  const LanguageScreen({super.key});

  static const options = [('am', 'አማርኛ'), ('en', 'English')];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(authControllerProvider);
    final l10n = AuthLocalizations.of(context);
    final current = Localizations.localeOf(context).languageCode;
    return AuthScaffold(
      title: l10n.languageTitle,
      children: [
        RadioGroup<String>(
          groupValue: current,
          onChanged: (code) {
            if (code != null) controller.selectLanguage(code);
          },
          child: Column(
            children: [
              for (final (code, name) in options)
                RadioListTile<String>(
                  value: code,
                  title: Text(
                    name,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: HaqegnaSpacing.xl),
        PrimaryButton(
          label: l10n.continueButton,
          onPressed: () => controller.chooseLanguage(current),
        ),
      ],
    );
  }
}

/// Force update (TC-CUS-038) and blocked accounts (FR-AUTH-10, CS-29 / DS-31).
class BlockingScreen extends ConsumerWidget {
  const BlockingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.watch(authControllerProvider);
    final l10n = AuthLocalizations.of(context);
    final (title, body) = switch (controller.stage) {
      AuthStage.updateRequired => (l10n.updateTitle, l10n.updateBody),
      _ when controller.account?.user.status == 'DELETION_REQUESTED' => (
        l10n.deletionTitle,
        l10n.deletionBody,
      ),
      _ => (l10n.suspendedTitle, l10n.suspendedBody),
    };
    final phone = controller.config?.supportPhone;
    return AuthScaffold(
      title: title,
      children: [
        Text(body, style: Theme.of(context).textTheme.bodyLarge),
        if (phone != null) ...[
          const SizedBox(height: HaqegnaSpacing.lg),
          Text(l10n.supportPhone(displayEtPhone(phone))),
        ],
        if (controller.account != null) ...[
          const SizedBox(height: HaqegnaSpacing.xxl),
          OutlinedButton(
            onPressed: controller.logout,
            child: Text(l10n.logout),
          ),
        ],
      ],
    );
  }
}
