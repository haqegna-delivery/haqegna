import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:haqegna_auth/haqegna_auth.dart';
import 'package:haqegna_ui/haqegna_ui.dart';

import '../l10n/app_localizations.dart';
import 'booking_api.dart';
import 'common.dart';
import 'draft.dart';
import 'items_screen.dart';
import 'models.dart';

/// CS-07: GPS, saved places and explicit Geoapify address searches.
class PlaceScreen extends ConsumerStatefulWidget {
  const PlaceScreen({super.key, required this.draft, required this.pickup});

  final BookingDraft draft;
  final bool pickup;

  @override
  ConsumerState<PlaceScreen> createState() => _PlaceScreenState();
}

class _PlaceScreenState extends ConsumerState<PlaceScreen> {
  final _address = TextEditingController();
  final _landmark = TextEditingController();
  (double, double)? _point;
  String? _source;
  List<Place> _matches = const [];
  bool _fromSearch = false;
  bool _busy = false;
  String? _error;
  late final Future<List<SavedPlace>> _saved = ref
      .read(bookingApiProvider)
      .savedPlaces();

  @override
  void initState() {
    super.initState();
    final existing = widget.pickup ? widget.draft.pickup : widget.draft.dropoff;
    if (existing != null) {
      _point = (existing.lat, existing.lng);
      _address.text = existing.addressText;
      _landmark.text = existing.landmarkNote ?? '';
    }
  }

  @override
  void dispose() {
    _address.dispose();
    _landmark.dispose();
    super.dispose();
  }

  Future<void> _search() async {
    final text = _address.text.trim();
    final l10n = AppLocalizations.of(context);
    setState(() {
      _busy = true;
      _matches = const [];
      _error = null;
    });
    try {
      final matches = await ref.read(bookingApiProvider).searchAddresses(text);
      if (!mounted) return;
      setState(() {
        _matches = matches;
        if (matches.isEmpty) _error = l10n.noMatches;
      });
    } on Object {
      if (mounted) setState(() => _error = l10n.searchUnavailable);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _selectMatch(Place place) => setState(() {
    _address.text = place.addressText;
    _point = (place.lat, place.lng);
    _source = place.addressText;
    _fromSearch = true;
    _matches = const [];
    _landmark.clear();
    _error = null;
  });

  Future<void> _useLocation() async {
    final l10n = AppLocalizations.of(context);
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final p = await ref.read(locationSourceProvider).current();
      if (!mounted) return;
      setState(() {
        _matches = const [];
        if (_fromSearch) _address.clear();
        _fromSearch = false;
        _point = p;
        _source = l10n.placeFromLocation;
      });
    } on LocationException catch (e) {
      if (!mounted) return;
      setState(
        () => _error = switch (e.failure) {
          LocationFailure.serviceOff => l10n.locationOff,
          LocationFailure.denied ||
          LocationFailure.deniedForever => l10n.locationDenied,
          LocationFailure.unavailable => l10n.locationUnavailable,
        },
      );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _useSaved(SavedPlace s) => setState(() {
    _matches = const [];
    _fromSearch = false;
    _point = (s.place.lat, s.place.lng);
    _address.text = s.place.addressText;
    _landmark.text = s.place.landmarkNote ?? '';
    _source = s.label;
    _error = null;
  });

  Future<void> _continue() async {
    final l10n = AppLocalizations.of(context);
    final point = _point;
    final address = _address.text.trim();
    if (point == null || address.isEmpty) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final city = await ref
          .read(bookingApiProvider)
          .serviceAreaCity(point.$1, point.$2);
      if (!mounted) return;
      if (city == null) {
        setState(() => _error = l10n.placeOutside);
        return;
      }
      final place = Place(
        lat: point.$1,
        lng: point.$2,
        addressText: address,
        landmarkNote: _landmark.text.trim(),
      );
      if (widget.pickup) {
        widget.draft.pickup = place;
      } else {
        widget.draft.dropoff = place;
      }
      if (!mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => widget.pickup
              ? PlaceScreen(draft: widget.draft, pickup: false)
              : ItemsScreen(draft: widget.draft),
        ),
      );
    } on Object catch (e) {
      if (mounted) setState(() => _error = bookingErrorText(context, e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final ready = _point != null && _address.text.trim().isNotEmpty;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.pickup ? l10n.pickupTitle : l10n.dropoffTitle),
      ),
      body: ListView(
        padding: const EdgeInsets.all(HaqegnaSpacing.screenMargin),
        children: [
          Text(l10n.placeOptions, style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: HaqegnaSpacing.md),
          OutlinedButton.icon(
            key: const Key('use-location'),
            onPressed: _busy ? null : _useLocation,
            icon: const Icon(Icons.my_location),
            label: Text(l10n.useMyLocation),
          ),
          FutureBuilder<List<SavedPlace>>(
            future: _saved,
            builder: (context, snap) {
              final places = snap.data ?? const <SavedPlace>[];
              if (places.isEmpty) return const SizedBox.shrink();
              return Padding(
                padding: const EdgeInsets.only(top: HaqegnaSpacing.md),
                child: Wrap(
                  spacing: HaqegnaSpacing.sm,
                  runSpacing: HaqegnaSpacing.sm,
                  children: [
                    for (final s in places)
                      ActionChip(
                        avatar: const Icon(Icons.bookmark_outline, size: 18),
                        label: Text(s.label),
                        onPressed: _busy ? null : () => _useSaved(s),
                      ),
                  ],
                ),
              );
            },
          ),
          if (_point != null) ...[
            const SizedBox(height: HaqegnaSpacing.md),
            Card(
              child: ListTile(
                leading: const Icon(Icons.place, color: HaqegnaColors.primary),
                title: Text(_source ?? l10n.placeFromLocation),
                subtitle: Text(
                  '${_point!.$1.toStringAsFixed(5)}, ${_point!.$2.toStringAsFixed(5)}',
                ),
              ),
            ),
          ],
          const SizedBox(height: HaqegnaSpacing.lg),
          TextField(
            key: const Key('address'),
            controller: _address,
            maxLength: 300,
            enabled: !_busy,
            onChanged: (_) => setState(() {
              _matches = const [];
              _error = null;
              if (_fromSearch) {
                _point = null;
                _source = null;
                _fromSearch = false;
              }
            }),
            decoration: InputDecoration(
              labelText: l10n.addressLabel,
              helperText: l10n.addressHelp,
            ),
          ),
          TextButton.icon(
            key: const Key('search-address'),
            onPressed: _busy || _address.text.trim().length < 3
                ? null
                : _search,
            icon: const Icon(Icons.search),
            label: Text(l10n.searchAddress),
          ),
          for (final place in _matches)
            ListTile(
              leading: const Icon(Icons.place_outlined),
              title: Text(place.addressText),
              onTap: _busy ? null : () => _selectMatch(place),
            ),
          if (_matches.isNotEmpty || _fromSearch)
            Text(
              'Powered by Geoapify · © OpenStreetMap contributors',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          TextField(
            key: const Key('landmark'),
            controller: _landmark,
            maxLength: 200,
            decoration: InputDecoration(
              labelText: l10n.landmarkLabel,
              hintText: l10n.landmarkHint,
            ),
          ),
          if (_error != null) ErrorMessage(_error!),
          const SizedBox(height: HaqegnaSpacing.lg),
          PrimaryButton(
            key: const Key('place-continue'),
            label: l10n.continueButton,
            busy: _busy,
            onPressed: ready ? _continue : null,
          ),
        ],
      ),
    );
  }
}
