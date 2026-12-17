import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:haqegna_auth/haqegna_auth.dart';
import 'package:haqegna_core/haqegna_core.dart';
import 'package:haqegna_ui/haqegna_ui.dart';

import '../l10n/app_localizations.dart';

/// The language the app is showing (`am` or `en`).
String appLanguage(BuildContext context) =>
    Localizations.localeOf(context).languageCode;

/// User-facing text for a booking API failure.
String bookingErrorText(BuildContext context, Object error) {
  final l10n = AppLocalizations.of(context);
  if (error is! ApiException) return l10n.errorGeneric;
  return switch (error.code) {
    ApiException.networkError => l10n.errorOffline,
    'ACTIVE_TRIP_EXISTS' => l10n.errorActiveTrip,
    'UNPAID_TRIP_EXISTS' || 'OUTSTANDING_BALANCE' => l10n.errorUnpaid,
    'QUOTE_EXPIRED' => l10n.errorQuoteExpired,
    'OUTSIDE_SERVICE_AREA' => l10n.placeOutside,
    'CUSTOMER_SUSPENDED' || 'ACCOUNT_SUSPENDED' => l10n.errorSuspended,
    'NO_SUITABLE_VEHICLE' => l10n.vehicleNoneSuitable,
    'RATE_LIMITED' => l10n.errorRateLimited(formatWait(error.retryAfter ?? 60)),
    _ => error.title ?? l10n.errorGeneric,
  };
}

/// Error line with a retry button (DOC-11 §4 common states).
class ErrorRetry extends StatelessWidget {
  const ErrorRetry({super.key, required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.all(HaqegnaSpacing.xl),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(
          Icons.cloud_off_rounded,
          size: 40,
          color: HaqegnaColors.textSecondary,
        ),
        const SizedBox(height: HaqegnaSpacing.md),
        Text(
          message,
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodyLarge,
        ),
        const SizedBox(height: HaqegnaSpacing.lg),
        OutlinedButton.icon(
          onPressed: onRetry,
          icon: const Icon(Icons.refresh_rounded),
          label: Text(AppLocalizations.of(context).retry),
        ),
      ],
    ),
  );
}

/// Calls [load] and shows loading, error-with-retry or [builder].
class Loader<T> extends ConsumerStatefulWidget {
  const Loader({super.key, required this.load, required this.builder});

  final Future<T> Function(WidgetRef ref) load;
  final Widget Function(BuildContext context, T value, VoidCallback reload)
  builder;

  @override
  ConsumerState<Loader<T>> createState() => _LoaderState<T>();
}

class _LoaderState<T> extends ConsumerState<Loader<T>> {
  late Future<T> _future = widget.load(ref);

  void _reload() {
    final next = widget.load(ref);
    setState(() {
      _future = next;
    });
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<T>(
    future: _future,
    builder: (context, snap) {
      if (snap.hasError) {
        return Center(
          child: ErrorRetry(
            message: bookingErrorText(context, snap.error!),
            onRetry: _reload,
          ),
        );
      }
      if (!snap.hasData) {
        return const Center(child: CircularProgressIndicator());
      }
      return widget.builder(context, snap.data as T, _reload);
    },
  );
}

/// Minus / value / plus.
class CountStepper extends StatelessWidget {
  const CountStepper({
    super.key,
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
  });

  final String label;
  final int value;
  final int min;
  final int max;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(child: Text(label)),
      IconButton(
        tooltip: '−',
        icon: const Icon(Icons.remove_circle_outline),
        onPressed: value > min ? () => onChanged(value - 1) : null,
      ),
      SizedBox(
        width: 32,
        child: Text(
          '$value',
          textAlign: TextAlign.center,
          semanticsLabel: '$label $value',
        ),
      ),
      IconButton(
        tooltip: '+',
        icon: const Icon(Icons.add_circle_outline),
        onPressed: value < max ? () => onChanged(value + 1) : null,
      ),
    ],
  );
}

/// Translated trip status.
String statusLabel(AppLocalizations l10n, String status) => switch (status) {
  'SEARCHING' => l10n.statusSearching,
  'DRIVER_ASSIGNED' => l10n.statusAssigned,
  'ARRIVED_AT_PICKUP' => l10n.statusAtPickup,
  'LOADING' => l10n.statusLoading,
  'IN_TRANSIT' => l10n.statusInTransit,
  'ARRIVED_AT_DROPOFF' => l10n.statusAtDropoff,
  'DELIVERED' => l10n.statusDelivered,
  'COMPLETED' => l10n.statusCompleted,
  'CANCELLED' => l10n.statusCancelled,
  'NO_DRIVER_FOUND' => l10n.statusNoDriver,
  'DELIVERY_FAILED' => l10n.statusDeliveryFailed,
  'RETURNING' => l10n.statusReturning,
  'RETURNED' => l10n.statusReturned,
  _ => status,
};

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

/// Icon for a vehicle category code.
IconData vehicleIcon(String code) => switch (code) {
  'MOTORCYCLE' => Icons.two_wheeler_rounded,
  'SEDAN' => Icons.directions_car_rounded,
  'SUV_WAGON' => Icons.airport_shuttle_rounded,
  'CARGO_THREE_WHEELER' => Icons.electric_rickshaw_rounded,
  'PICKUP' => Icons.local_shipping_rounded,
  'TRUCK_SMALL' || 'TRUCK_MEDIUM' => Icons.fire_truck_rounded,
  _ => Icons.local_shipping_rounded,
};
