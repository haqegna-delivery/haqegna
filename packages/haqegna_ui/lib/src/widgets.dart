import 'package:material_ui/material_ui.dart';

import 'logo_geometry.dart';
import 'tokens.dart';

/// Brand colours of the logo (brand book v1.0, p. 11).
abstract final class HaqegnaBrandColors {
  static const ink = Color(0xFF0E3B43);
  static const adey = Color(0xFFF5A623);
  static const cotton = Color(0xFFF7F5F0);
}

/// The Haqegna symbol, "The Keeper": the fidel ሀ as a cradle holding the
/// goods (brand book p. 8-10). [reverse] is the version for dark backgrounds.
class HaqegnaMark extends StatelessWidget {
  const HaqegnaMark({super.key, this.size = 40, this.reverse = false});

  /// Height of the symbol; it is 1.25 times as wide.
  final double size;
  final bool reverse;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: CustomPaint(
      size: Size(size * 100 / 80, size),
      painter: _LogoPainter(reverse: reverse, wordmark: false),
    ),
  );
}

/// The primary horizontal logo: symbol + Sora Bold wordmark, drawn as
/// outlines so no font is needed (brand book p. 10, form 1 and 8-9).
class HaqegnaBrand extends StatelessWidget {
  const HaqegnaBrand({super.key, this.size = 40, this.onDark = false});

  /// Height of the logo.
  final double size;
  final bool onDark;

  @override
  Widget build(BuildContext context) => Semantics(
    label: 'Haqegna',
    child: ExcludeSemantics(
      child: CustomPaint(
        size: Size(size * horizontalBox[2] / horizontalBox[3], size),
        painter: _LogoPainter(reverse: onDark, wordmark: true),
      ),
    ),
  );
}

/// Bilingual stacked logo in reverse colours, for the splash on Ink
/// (brand book p. 10 form 2b, p. 16). Sizes match the native splash images
/// made by scripts/brand/generate.py, so the hand-over is seamless.
class HaqegnaSplashLogo extends StatelessWidget {
  const HaqegnaSplashLogo({super.key});

  static const symbolWidth = 96.0;
  static const wordmarkWidth = 1.95 * symbolWidth;

  @override
  Widget build(BuildContext context) => Semantics(
    label: 'Haqegna ሀቀኛ',
    child: ExcludeSemantics(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const HaqegnaMark(size: symbolWidth * 80 / 100, reverse: true),
          const SizedBox(height: 22),
          CustomPaint(
            size: Size(
              wordmarkWidth,
              _WordmarkPainter.heightFor(wordmarkWidth),
            ),
            painter: _WordmarkPainter(),
          ),
          const SizedBox(height: 14),
          const Text(
            'ሀቀኛ',
            style: TextStyle(
              fontFamily: 'NotoSansEthiopic',
              package: 'haqegna_ui',
              fontSize: 22,
              fontWeight: FontWeight.w700,
              height: 1.1,
              color: HaqegnaBrandColors.adey,
            ),
          ),
        ],
      ),
    ),
  );
}

/// The wordmark alone in Cotton, scaled to its width (cap top to descender).
class _WordmarkPainter extends CustomPainter {
  static Rect get _bounds => _LogoPainter._word.getBounds();

  static double heightFor(double width) =>
      width * _bounds.height / _bounds.width;

  @override
  void paint(Canvas canvas, Size size) {
    final b = _bounds;
    final k = size.width / b.width;
    canvas
      ..save()
      ..scale(k)
      ..translate(-b.left, -b.top)
      ..drawPath(_LogoPainter._word, Paint()..color = HaqegnaBrandColors.cotton)
      ..restore();
  }

  @override
  bool shouldRepaint(_WordmarkPainter old) => false;
}

class _LogoPainter extends CustomPainter {
  _LogoPainter({required this.reverse, required this.wordmark});

  final bool reverse;
  final bool wordmark;

  static final _cradle = parseSvgPath(cradlePath);
  static final _word = parseSvgPath(wordmarkPath);

  @override
  void paint(Canvas canvas, Size size) {
    final box = wordmark ? horizontalBox : const <double>[-50, -30, 100, 80];
    final k = size.height / box[3];
    canvas
      ..save()
      ..scale(k)
      ..translate(-box[0], -box[1]);
    final ink = Paint()
      ..color = reverse ? HaqegnaBrandColors.cotton : HaqegnaBrandColors.ink;
    canvas.drawPath(_cradle, ink);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(goodsRect[0], goodsRect[1], goodsRect[2], goodsRect[2]),
        Radius.circular(goodsRect[3]),
      ),
      Paint()..color = HaqegnaBrandColors.adey,
    );
    if (wordmark) {
      canvas.drawPath(
        _word.shift(const Offset(wordmarkX, wordmarkBaseline)),
        ink,
      );
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_LogoPainter old) =>
      old.reverse != reverse || old.wordmark != wordmark;
}

/// Parses the absolute SVG path commands the logo uses (M L H V Q C A Z).
Path parseSvgPath(String d) {
  final tokens = RegExp(r'[MLHVQCAZ]|-?\d*\.?\d+')
      .allMatches(d)
      .map((m) => m.group(0)!)
      .toList();
  final path = Path();
  var i = 0;
  var cmd = 'M';
  var x = 0.0, y = 0.0;
  double n() => double.parse(tokens[i++]);
  while (i < tokens.length) {
    if (RegExp(r'^[A-Z]$').hasMatch(tokens[i])) cmd = tokens[i++];
    switch (cmd) {
      case 'M':
        path.moveTo(x = n(), y = n());
        cmd = 'L';
      case 'L':
        path.lineTo(x = n(), y = n());
      case 'H':
        path.lineTo(x = n(), y);
      case 'V':
        path.lineTo(x, y = n());
      case 'Q':
        path.quadraticBezierTo(n(), n(), x = n(), y = n());
      case 'C':
        path.cubicTo(n(), n(), n(), n(), x = n(), y = n());
      case 'A':
        final rx = n(), ry = n(), rot = n(), large = n(), sweep = n();
        path.arcToPoint(
          Offset(x = n(), y = n()),
          radius: Radius.elliptical(rx, ry),
          rotation: rot,
          largeArc: large == 1,
          clockwise: sweep == 1,
        );
      case 'Z':
        path.close();
      default:
        throw FormatException('Unsupported path command $cmd');
    }
  }
  return path;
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
