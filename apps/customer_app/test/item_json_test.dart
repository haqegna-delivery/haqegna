import 'package:flutter_test/flutter_test.dart';
import 'package:haqegna_customer/booking/models.dart';

CargoCategory _category({bool measured = false}) => CargoCategory(
  id: '01a24767-e9ef-72dd-8284-95d23f8c37f2',
  code: 'PARCEL',
  nameEn: 'Parcel',
  nameAm: 'እሽግ',
  requiresDimensions: measured,
  requiresPhoto: false,
  isProhibited: false,
  suggestsHelpers: false,
);

ItemDraft _item({required bool measured, String? preset}) => ItemDraft(
  category: _category(measured: measured),
  description: 'Shoes',
  preset: preset,
  lengthCm: 35,
  widthCm: 25,
  heightCm: 15,
  weightG: 5000,
);

void main() {
  test('a preset is sent without dimensions (API-037 takes one or the other)', () {
    final j = _item(measured: false, preset: 'SMALL_BOX').toJson();
    expect(j['size_preset'], 'SMALL_BOX');
    expect(j.containsKey('length_cm'), isFalse);
    expect(j.containsKey('width_cm'), isFalse);
    expect(j.containsKey('height_cm'), isFalse);
  });

  test('measured items send dimensions and no preset', () {
    final j = _item(measured: false).toJson();
    expect(j.containsKey('size_preset'), isFalse);
    expect([j['length_cm'], j['width_cm'], j['height_cm']], [35, 25, 15]);
  });

  test('categories that must be measured send dimensions even after a preset', () {
    final j = _item(measured: true, preset: 'SMALL_BOX').toJson();
    expect(j.containsKey('size_preset'), isFalse);
    expect([j['length_cm'], j['width_cm'], j['height_cm']], [35, 25, 15]);
  });
}
