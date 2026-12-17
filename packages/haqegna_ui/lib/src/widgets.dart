import 'package:material_ui/material_ui.dart';

import 'tokens.dart';

/// The Haqegna mark: a hexagonal box with an amber core (same drawing as the web).
class HaqegnaMark extends StatelessWidget {
  const HaqegnaMark({super.key, this.size = 40});

  final double size;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: CustomPaint(size: Size.square(size), painter: _MarkPainter()),
  );
}

class _MarkPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final k = size.width / 64;
    Path poly(List<double> xy) {
      final p = Path()..moveTo(xy[0] * k, xy[1] * k);
      for (var i = 2; i < xy.length; i += 2) {
        p.lineTo(xy[i] * k, xy[i + 1] * k);
      }
      return p..close();
    }

    void fill(List<double> xy, Color c) =>
        canvas.drawPath(poly(xy), Paint()..color = c);
    fill([32, 3, 57, 17.5, 32, 32, 7, 17.5], const Color(0xFF13A06F));
    fill([7, 17.5, 32, 32, 32, 61, 7, 46.5], HaqegnaColors.primary);
    fill([57, 17.5, 32, 32, 32, 61, 57, 46.5], const Color(0xFF0A5A41));
    fill([
      32,
      21.5,
      41.5,
      27,
      41.5,
      38,
      32,
      43.5,
      22.5,
      38,
      22.5,
      27,
    ], HaqegnaColors.accent);
    fill([32, 21.5, 41.5, 27, 32, 32.5, 22.5, 27], const Color(0xFFFFD25C));
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// Mark + bilingual wordmark.
class HaqegnaBrand extends StatelessWidget {
  const HaqegnaBrand({super.key, this.size = 40, this.onDark = false});

  final double size;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Semantics(
      label: 'Haqegna',
      child: ExcludeSemantics(
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            HaqegnaMark(size: size),
            const SizedBox(width: HaqegnaSpacing.sm),
            Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'HAQEGNA',
                  style: t.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1,
                    height: 1.1,
                    color: onDark ? Colors.white : HaqegnaColors.primaryDeep,
                  ),
                ),
                Text(
                  'ሀቀኛ',
                  style: t.labelMedium?.copyWith(
                    height: 1.2,
                    color: onDark
                        ? HaqegnaColors.accent
                        : HaqegnaColors.primary,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Tone of a status: icon + word + colour, never colour alone (WCAG 1.4.1).
enum StatusTone { progress, success, warning, error, neutral }

class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    this.tone = StatusTone.progress,
    this.textKey,
  });

  final String label;
  final StatusTone tone;

  /// Key for the label [Text] (tests find statuses by key).
  final Key? textKey;

  @override
  Widget build(BuildContext context) {
    final (bg, fg, icon) = switch (tone) {
      StatusTone.progress => (
        HaqegnaColors.primaryContainer,
        HaqegnaColors.primary,
        Icons.schedule_rounded,
      ),
      StatusTone.success => (
        const Color(0xFFE6F4EA),
        HaqegnaColors.success,
        Icons.check_circle_rounded,
      ),
      StatusTone.warning => (
        const Color(0xFFFDF1E6),
        HaqegnaColors.warning,
        Icons.warning_amber_rounded,
      ),
      StatusTone.error => (
        const Color(0xFFFCE8E8),
        HaqegnaColors.error,
        Icons.cancel_rounded,
      ),
      StatusTone.neutral => (
        HaqegnaColors.surfaceVariant,
        HaqegnaColors.textSecondary,
        Icons.circle_outlined,
      ),
    };
    return DecoratedBox(
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 16, color: fg),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                key: textKey,
                style: Theme.of(context).textTheme.labelMedium
                    ?.copyWith(color: fg),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Small uppercase heading above a group of content.
class SectionLabel extends StatelessWidget {
  const SectionLabel(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(
      top: HaqegnaSpacing.lg,
      bottom: HaqegnaSpacing.sm,
    ),
    child: Text(
      text.toUpperCase(),
      style: Theme.of(context).textTheme.labelSmall?.copyWith(
        letterSpacing: 0.8,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
      ),
    ),
  );
}

/// Nothing to show yet: icon, one sentence and an optional action (NN/g empty states).
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.icon,
    required this.message,
    this.action,
  });

  final IconData icon;
  final String message;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(HaqegnaSpacing.xxl),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: const BoxDecoration(
              color: HaqegnaColors.primaryContainer,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 32, color: HaqegnaColors.primary),
          ),
          const SizedBox(height: HaqegnaSpacing.lg),
          Text(
            message,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyLarge,
          ),
          if (action != null) ...[
            const SizedBox(height: HaqegnaSpacing.lg),
            action!,
          ],
        ],
      ),
    ),
  );
}

/// A rounded tile with an icon in a tinted square (service types, menu entries).
class IconBadge extends StatelessWidget {
  const IconBadge(
    this.icon, {
    super.key,
    this.size = 44,
    this.tone = HaqegnaColors.primary,
  });

  final IconData icon;
  final double size;
  final Color tone;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      color: tone == HaqegnaColors.accent
          ? HaqegnaColors.accentContainer
          : HaqegnaColors.primaryContainer,
      borderRadius: BorderRadius.circular(HaqegnaRadius.control),
    ),
    child: Icon(
      icon,
      size: size * 0.55,
      color: tone == HaqegnaColors.accent ? HaqegnaColors.accentText : tone,
    ),
  );
}
