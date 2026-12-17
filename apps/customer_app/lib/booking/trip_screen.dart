import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:haqegna_auth/haqegna_auth.dart';
import 'package:haqegna_core/haqegna_core.dart';
import 'package:haqegna_ui/haqegna_ui.dart';

import '../l10n/app_localizations.dart';
import 'booking_api.dart';
import 'common.dart';
import 'models.dart';

/// How often an open trip is refreshed. DOC-11 §9: REST polling every 10 s
/// when the WebSocket is not used (the live map and WebSocket need the Maps key).
const tripPollInterval = Duration(seconds: 10);

/// CS-12, CS-13, CS-14, CS-15 and CS-17 without a map: status, driver and
/// vehicle, delivery code, cancellation and rating.
class TripScreen extends ConsumerStatefulWidget {
  const TripScreen({super.key, required this.tripId});

  final String tripId;

  @override
  ConsumerState<TripScreen> createState() => _TripScreenState();
}

class _TripScreenState extends ConsumerState<TripScreen> {
  Trip? _trip;
  String? _error;
  DateTime? _updatedAt;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _load();
    _timer = Timer.periodic(tripPollInterval, (_) {
      if (_trip == null || !_trip!.isFinished) _load();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final t = await ref.read(bookingApiProvider).trip(widget.tripId);
      if (mounted) {
        setState(() {
          _trip = t;
          _error = null;
          _updatedAt = DateTime.now();
        });
      }
    } on Object catch (e) {
      if (mounted) setState(() => _error = bookingErrorText(context, e));
    }
  }

  Future<void> _cancel() async {
    final api = ref.read(bookingApiProvider);
    final l10n = AppLocalizations.of(context);
    CancellationPreview preview;
    try {
      preview = await api.cancellationPreview(widget.tripId);
    } on Object catch (e) {
      if (mounted) setState(() => _error = bookingErrorText(context, e));
      return;
    }
    if (!mounted) return;
    if (!preview.allowed) {
      setState(() => _error = l10n.cancelNotAllowed);
      return;
    }
    final reason = await showModalBottomSheet<String>(
      context: context,
      builder: (_) => _CancelSheet(feeSantim: preview.feeSantim),
    );
    if (reason == null || !mounted) return;
    final key = newIdempotencyKey();
    try {
      final t = await api.cancel(
        widget.tripId,
        reason: reason,
        acceptedFeeSantim: preview.feeSantim,
        idempotencyKey: key,
      );
      if (mounted) setState(() => _trip = t);
    } on Object catch (e) {
      if (mounted) setState(() => _error = bookingErrorText(context, e));
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = appLanguage(context);
    final t = _trip;
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: Text(t?.reference ?? l10n.tripTitle)),
      body: t == null
          ? (_error == null
                ? const Center(child: CircularProgressIndicator())
                : Center(
                    child: ErrorRetry(message: _error!, onRetry: _load),
                  ))
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(HaqegnaSpacing.screenMargin),
                children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(HaqegnaSpacing.lg),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              IconBadge(
                                _statusIcon(t.status),
                                size: 48,
                                tone: tripTone(t.status) == StatusTone.error
                                    ? HaqegnaColors.error
                                    : HaqegnaColors.primary,
                              ),
                              const SizedBox(width: HaqegnaSpacing.md),
                              Expanded(
                                child: Text(
                                  statusLabel(l10n, t.status),
                                  key: const Key('trip-status'),
                                  style: text.headlineSmall,
                                ),
                              ),
                            ],
                          ),
                          if (_stage(t.status) != null &&
                              t.status != 'SEARCHING') ...[
                            const SizedBox(height: HaqegnaSpacing.lg),
                            _StageBar(stage: _stage(t.status)!),
                          ],
                          if (t.status == 'SEARCHING') ...[
                            const SizedBox(height: HaqegnaSpacing.md),
                            const LinearProgressIndicator(),
                            const SizedBox(height: HaqegnaSpacing.sm),
                            Text(l10n.searchingBody),
                          ],
                          if (t.status == 'NO_DRIVER_FOUND') ...[
                            const SizedBox(height: HaqegnaSpacing.sm),
                            Text(l10n.noDriverBody),
                          ],
                          if (_updatedAt != null && !t.isFinished) ...[
                            const SizedBox(height: HaqegnaSpacing.sm),
                            Text(
                              l10n.updatedAt(
                                TimeOfDay.fromDateTime(_updatedAt!)
                                    .format(context),
                              ),
                              style: text.bodySmall,
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  if (_error != null) ErrorMessage(_error),
                  if (t.driver != null && t.vehicle != null) ...[
                    const SizedBox(height: HaqegnaSpacing.sm),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(HaqegnaSpacing.lg),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            CircleAvatar(
                              radius: 24,
                              backgroundColor: HaqegnaColors.primaryContainer,
                              child: Text(
                                t.driver!.firstName.isEmpty
                                    ? '?'
                                    : t.driver!.firstName.characters.first,
                                style: text.titleLarge?.copyWith(
                                  color: HaqegnaColors.primary,
                                ),
                              ),
                            ),
                            const SizedBox(width: HaqegnaSpacing.md),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    t.driver!.rating == null
                                        ? t.driver!.firstName
                                        : '${t.driver!.firstName} · ★ ${t.driver!.rating!.toStringAsFixed(1)}',
                                    style: text.titleMedium,
                                  ),
                                  Text(
                                    '${t.vehicle!.colour} ${t.vehicle!.make} ${t.vehicle!.model}',
                                    style: text.bodySmall,
                                  ),
                                  const SizedBox(height: HaqegnaSpacing.sm),
                                  DecoratedBox(
                                    decoration: BoxDecoration(
                                      color: HaqegnaColors.accentContainer,
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(
                                        color: HaqegnaColors.accent,
                                      ),
                                    ),
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 2,
                                      ),
                                      child: Text(
                                        t.vehicle!.plate,
                                        key: const Key('plate'),
                                        style: text.titleLarge?.copyWith(
                                          letterSpacing: 1,
                                        ),
                                      ),
                                    ),
                                  ),
                                  if (t.allowedActions.contains('CALL_DRIVER'))
                                    Padding(
                                      padding: const EdgeInsets.only(
                                        top: HaqegnaSpacing.sm,
                                      ),
                                      child: SelectableText(
                                        l10n.driverPhone(
                                          displayEtPhone(t.driver!.phone),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                  if (t.deliveryCode != null) ...[
                    const SizedBox(height: HaqegnaSpacing.sm),
                    Card(
                      color: HaqegnaColors.primaryDeep,
                      child: Padding(
                        padding: const EdgeInsets.all(HaqegnaSpacing.lg),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    l10n.deliveryCode,
                                    style: text.titleSmall?.copyWith(
                                      color: Colors.white,
                                    ),
                                  ),
                                  Text(
                                    t.deliveryCode!,
                                    key: const Key('delivery-code'),
                                    style: text.displaySmall?.copyWith(
                                      color: HaqegnaColors.accent,
                                      letterSpacing: 6,
                                    ),
                                  ),
                                  Text(
                                    l10n.deliveryCodeNote,
                                    style: text.bodySmall?.copyWith(
                                      color: Colors.white70,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              tooltip: l10n.copy,
                              color: Colors.white,
                              icon: const Icon(Icons.copy_rounded),
                              onPressed: () => Clipboard.setData(
                                ClipboardData(text: t.deliveryCode!),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: HaqegnaSpacing.sm),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        vertical: HaqegnaSpacing.sm,
                      ),
                      child: Column(
                        children: [
                          ListTile(
                            leading: const Icon(
                              Icons.trip_origin_rounded,
                              color: HaqegnaColors.primary,
                            ),
                            title: Text(t.pickup.addressText),
                          ),
                          ListTile(
                            leading: const Icon(
                              Icons.place_rounded,
                              color: HaqegnaColors.accentText,
                            ),
                            title: Text(t.dropoff.addressText),
                          ),
                          const Divider(indent: 16, endIndent: 16),
                          ListTile(
                            leading: const Icon(Icons.local_shipping_outlined),
                            title: Text(
                              localName(lang, t.vehicleEn, t.vehicleAm),
                            ),
                            subtitle: t.orderReference == null
                                ? null
                                : Text(
                                    l10n.orderReferenceValue(t.orderReference!),
                                  ),
                          ),
                          ListTile(
                            leading: const Icon(Icons.payments_outlined),
                            title: Text(
                              formatEtb(
                                t.finalTotalSantim ?? t.quotedTotalSantim,
                              ),
                              style: text.titleMedium,
                            ),
                            subtitle: Text(
                              t.finalTotalSantim == null
                                  ? l10n.estimatedTotal
                                  : l10n.finalTotal,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (t.canRate) _Rate(tripId: t.id, onDone: _load),
                  if (t.myRating != null) Text(l10n.youRated(t.myRating!)),
                  if (t.canCancel) ...[
                    const SizedBox(height: HaqegnaSpacing.lg),
                    OutlinedButton(
                      key: const Key('cancel-trip'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: HaqegnaColors.error,
                        side: const BorderSide(color: HaqegnaColors.error),
                      ),
                      onPressed: _cancel,
                      child: Text(l10n.cancelTrip),
                    ),
                  ],
                ],
              ),
            ),
    );
  }
}

class _CancelSheet extends StatefulWidget {
  const _CancelSheet({required this.feeSantim});

  final int feeSantim;

  @override
  State<_CancelSheet> createState() => _CancelSheetState();
}

class _CancelSheetState extends State<_CancelSheet> {
  String? _reason;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final reasons = {
      'CHANGED_MIND': l10n.reasonChangedMind,
      'DRIVER_TOO_FAR': l10n.reasonDriverFar,
      'FOUND_ANOTHER': l10n.reasonFoundAnother,
      'WRONG_DETAILS': l10n.reasonWrongDetails,
      'OTHER': l10n.reasonOther,
    };
    return SafeArea(
      child: ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.all(HaqegnaSpacing.screenMargin),
        children: [
          Text(l10n.cancelTitle, style: Theme.of(context).textTheme.titleLarge),
          Text(
            widget.feeSantim == 0
                ? l10n.cancelFree
                : l10n.cancelFee(formatEtb(widget.feeSantim)),
          ),
          RadioGroup<String>(
            groupValue: _reason,
            onChanged: (v) => setState(() => _reason = v),
            child: Column(
              children: [
                for (final e in reasons.entries)
                  RadioListTile<String>(value: e.key, title: Text(e.value)),
              ],
            ),
          ),
          PrimaryButton(
            key: const Key('confirm-cancel'),
            label: l10n.cancelConfirm,
            onPressed: _reason == null
                ? null
                : () => Navigator.of(context).pop(_reason),
          ),
        ],
      ),
    );
  }
}

/// CS-17: stars, optional tags and comment, once per trip.
class _Rate extends ConsumerStatefulWidget {
  const _Rate({required this.tripId, required this.onDone});

  final String tripId;
  final Future<void> Function() onDone;

  @override
  ConsumerState<_Rate> createState() => _RateState();
}

class _RateState extends ConsumerState<_Rate> {
  int _stars = 0;
  final _tags = <String>{};
  final _comment = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _comment.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref
          .read(bookingApiProvider)
          .rate(widget.tripId, _stars, _tags.toList(), _comment.text);
      await widget.onDone();
    } on Object catch (e) {
      if (mounted) setState(() => _error = bookingErrorText(context, e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final tags = {
      'ON_TIME': l10n.tagOnTime,
      'CAREFUL_WITH_GOODS': l10n.tagCareful,
      'POLITE': l10n.tagPolite,
      'LATE': l10n.tagLate,
      'RUDE': l10n.tagRude,
      'DAMAGED_GOODS': l10n.tagDamaged,
      'OVERCHARGED': l10n.tagOvercharged,
    };
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(HaqegnaSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              l10n.rateTitle,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            Row(
              children: [
                for (var s = 1; s <= 5; s++)
                  IconButton(
                    key: Key('star-$s'),
                    tooltip: l10n.stars(s),
                    icon: Icon(
                      s <= _stars ? Icons.star : Icons.star_border,
                      color: HaqegnaColors.accent,
                    ),
                    onPressed: () => setState(() => _stars = s),
                  ),
              ],
            ),
            Wrap(
              spacing: HaqegnaSpacing.sm,
              children: [
                for (final e in tags.entries)
                  FilterChip(
                    label: Text(e.value),
                    selected: _tags.contains(e.key),
                    onSelected: (v) => setState(
                      () => v ? _tags.add(e.key) : _tags.remove(e.key),
                    ),
                  ),
              ],
            ),
            TextField(
              controller: _comment,
              maxLength: 500,
              decoration: InputDecoration(labelText: l10n.commentOptional),
            ),
            ErrorMessage(_error),
            PrimaryButton(
              key: const Key('send-rating'),
              label: l10n.sendRating,
              busy: _busy,
              onPressed: _stars == 0 ? null : _send,
            ),
          ],
        ),
      ),
    );
  }
}

/// Five stages of a delivery shown as a bar (presentation only).
int? _stage(String status) => switch (status) {
  'SEARCHING' => 0,
  'DRIVER_ASSIGNED' || 'ARRIVED_AT_PICKUP' => 1,
  'LOADING' => 2,
  'IN_TRANSIT' || 'ARRIVED_AT_DROPOFF' => 3,
  'DELIVERED' || 'COMPLETED' => 4,
  _ => null,
};

IconData _statusIcon(String status) => switch (status) {
  'SEARCHING' => Icons.search_rounded,
  'DRIVER_ASSIGNED' || 'ARRIVED_AT_PICKUP' => Icons.two_wheeler_rounded,
  'LOADING' => Icons.inventory_2_rounded,
  'IN_TRANSIT' || 'ARRIVED_AT_DROPOFF' => Icons.local_shipping_rounded,
  'DELIVERED' || 'COMPLETED' => Icons.check_circle_rounded,
  'CANCELLED' || 'DELIVERY_FAILED' => Icons.cancel_rounded,
  _ => Icons.info_outline_rounded,
};

class _StageBar extends StatelessWidget {
  const _StageBar({required this.stage});

  final int stage;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: Row(
      children: [
        for (var i = 0; i < 5; i++) ...[
          if (i > 0) const SizedBox(width: 6),
          Expanded(
            child: Container(
              height: 6,
              decoration: BoxDecoration(
                color: i < stage || stage == 4
                    ? HaqegnaColors.primary
                    : i == stage
                    ? HaqegnaColors.accent
                    : HaqegnaColors.border,
                borderRadius: BorderRadius.circular(3),
              ),
            ),
          ),
        ],
      ],
    ),
  );
}
