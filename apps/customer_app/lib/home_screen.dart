import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:haqegna_auth/haqegna_auth.dart';
import 'package:haqegna_ui/haqegna_ui.dart';

import 'booking/booking_api.dart';
import 'booking/common.dart';
import 'booking/draft.dart';
import 'booking/models.dart';
import 'booking/place_screen.dart';
import 'booking/trip_screen.dart';
import 'l10n/app_localizations.dart';

/// Home (CS-06 without the map) and Trips (CS-18) tabs.
class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    final controller = ref.watch(authControllerProvider);
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(
        title: const HaqegnaBrand(size: 34),
        actions: [
          IconButton(
            tooltip: AuthLocalizations.of(context).logout,
            icon: const Icon(Icons.logout),
            onPressed: controller.logout,
          ),
        ],
      ),
      body: _tab == 0 ? const _Book() : const _Trips(),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.home_outlined),
            selectedIcon: const Icon(Icons.home_rounded),
            label: l10n.tabHome,
          ),
          NavigationDestination(
            icon: const Icon(Icons.receipt_long_outlined),
            selectedIcon: const Icon(Icons.receipt_long_rounded),
            label: l10n.tabTrips,
          ),
        ],
      ),
    );
  }
}

Future<void> openTrip(BuildContext context, String id) =>
    Navigator.of(context)
        .push(MaterialPageRoute<void>(builder: (_) => TripScreen(tripId: id)));

/// Icon for a service type code; a generic box for codes added later.
IconData serviceIcon(String code) => switch (code) {
  'EXPRESS' => Icons.bolt_rounded,
  'FURNITURE' => Icons.chair_rounded,
  'APPLIANCE' => Icons.kitchen_rounded,
  'BUSINESS' => Icons.storefront_rounded,
  'HOUSEHOLD_ITEMS' || 'MOVING' => Icons.home_rounded,
  'DOCUMENTS' => Icons.description_rounded,
  'MARKET' => Icons.shopping_basket_rounded,
  'CONSTRUCTION' => Icons.construction_rounded,
  _ => Icons.inventory_2_rounded,
};

/// Tone of a trip status pill.
StatusTone tripTone(String status) => switch (status) {
  'DELIVERED' || 'COMPLETED' => StatusTone.success,
  'CANCELLED' || 'DELIVERY_FAILED' => StatusTone.error,
  'NO_DRIVER_FOUND' || 'RETURNING' || 'RETURNED' => StatusTone.warning,
  _ => StatusTone.progress,
};

class _Book extends ConsumerWidget {
  const _Book();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = appLanguage(context);
    final theme = Theme.of(context);
    final name = ref.watch(authControllerProvider).account?.user.fullName;
    final api = ref.read(bookingApiProvider);
    return Loader<(List<ServiceType>, List<TripSummary>)>(
      load: (_) async =>
          (await api.serviceTypes(), await api.trips(status: 'active')),
      builder: (context, data, reload) {
        final (services, active) = data;
        return RefreshIndicator(
          onRefresh: () async => reload(),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(
              HaqegnaSpacing.screenMargin,
              HaqegnaSpacing.sm,
              HaqegnaSpacing.screenMargin,
              HaqegnaSpacing.xl,
            ),
            children: [
              if (name != null)
                Text(
                  l10n.homeGreeting(name),
                  style: theme.textTheme.titleMedium?.copyWith(
                    color: theme.colorScheme.onSurfaceVariant,
                  ),
                ),
              const SizedBox(height: HaqegnaSpacing.xs),
              Text(l10n.whatSending, style: theme.textTheme.headlineSmall),
              const SizedBox(height: HaqegnaSpacing.lg),
              for (final t in active)
                Card(
                  color: HaqegnaColors.primaryDeep,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(HaqegnaRadius.card),
                  ),
                  child: InkWell(
                    key: Key('active-${t.id}'),
                    borderRadius: BorderRadius.circular(HaqegnaRadius.card),
                    onTap: () async {
                      await openTrip(context, t.id);
                      reload();
                    },
                    child: Padding(
                      padding: const EdgeInsets.all(HaqegnaSpacing.lg),
                      child: Row(
                        children: [
                          const IconBadge(
                            Icons.local_shipping_rounded,
                            tone: HaqegnaColors.accent,
                          ),
                          const SizedBox(width: HaqegnaSpacing.md),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  statusLabel(l10n, t.status),
                                  style: theme.textTheme.titleMedium?.copyWith(
                                    color: Colors.white,
                                  ),
                                ),
                                Text(
                                  '${t.reference} · ${t.dropoff}',
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: Colors.white70,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Icon(
                            Icons.chevron_right_rounded,
                            color: Colors.white,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              if (active.isNotEmpty) const SizedBox(height: HaqegnaSpacing.md),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: HaqegnaSpacing.md,
                crossAxisSpacing: HaqegnaSpacing.md,
                childAspectRatio: 1.05,
                children: [
                  for (final s in services)
                    Card(
                      key: Key('service-${s.code}'),
                      margin: EdgeInsets.zero,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(HaqegnaRadius.card),
                        onTap: () async {
                          await Navigator.of(context).push(
                            MaterialPageRoute<void>(
                              builder: (_) => PlaceScreen(
                                draft: BookingDraft(s),
                                pickup: true,
                              ),
                            ),
                          );
                          reload();
                        },
                        child: Padding(
                          padding: const EdgeInsets.all(HaqegnaSpacing.lg),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              IconBadge(serviceIcon(s.code)),
                              const SizedBox(height: HaqegnaSpacing.md),
                              Text(
                                s.name(lang),
                                style: theme.textTheme.titleSmall,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                              if (s.description(lang) != null)
                                Expanded(
                                  child: Text(
                                    s.description(lang)!,
                                    style: theme.textTheme.bodySmall,
                                    overflow: TextOverflow.fade,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}

class _Trips extends ConsumerWidget {
  const _Trips();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = appLanguage(context);
    final date = DateFormat.yMMMd(lang);
    final theme = Theme.of(context);
    return Loader<List<TripSummary>>(
      load: (r) => r.read(bookingApiProvider).trips(),
      builder: (context, trips, reload) => trips.isEmpty
          ? EmptyState(icon: Icons.receipt_long_rounded, message: l10n.noTrips)
          : RefreshIndicator(
              onRefresh: () async => reload(),
              child: ListView.separated(
                padding: const EdgeInsets.all(HaqegnaSpacing.screenMargin),
                itemCount: trips.length,
                separatorBuilder: (_, _) =>
                    const SizedBox(height: HaqegnaSpacing.sm),
                itemBuilder: (context, i) {
                  final t = trips[i];
                  return Card(
                    margin: EdgeInsets.zero,
                    child: InkWell(
                      key: Key('trip-${t.id}'),
                      borderRadius: BorderRadius.circular(HaqegnaRadius.card),
                      onTap: () async {
                        await openTrip(context, t.id);
                        reload();
                      },
                      child: Padding(
                        padding: const EdgeInsets.all(HaqegnaSpacing.lg),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                StatusPill(
                                  label: statusLabel(l10n, t.status),
                                  tone: tripTone(t.status),
                                ),
                                const Spacer(),
                                Text(
                                  formatEtb(t.totalSantim),
                                  style: theme.textTheme.titleSmall,
                                ),
                              ],
                            ),
                            const SizedBox(height: HaqegnaSpacing.sm),
                            Text(
                              '${t.dropoff} · ${statusLabel(l10n, t.status)}',
                              style: theme.textTheme.titleMedium,
                            ),
                            const SizedBox(height: HaqegnaSpacing.xs),
                            Text(
                              [
                                t.reference,
                                date.format(t.createdAt.toLocal()),
                                localName(lang, t.vehicleEn, t.vehicleAm),
                                if (t.orderReference != null) t.orderReference!,
                              ].join(' · '),
                              style: theme.textTheme.bodySmall,
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
    );
  }
}
