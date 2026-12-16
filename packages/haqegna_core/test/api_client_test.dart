import 'dart:async';

import 'package:haqegna_core/haqegna_core.dart';
import 'package:http/http.dart' as http;
import 'package:test/test.dart';

class _StalledClient extends http.BaseClient {
  final body = StreamController<List<int>>();
  final aborted = Completer<void>();

  @override
  Future<http.StreamedResponse> send(http.BaseRequest request) async {
    (request as http.AbortableRequest).abortTrigger!.then((_) {
      aborted.complete();
      body.close();
    });
    return http.StreamedResponse(body.stream, 200);
  }
}

void main() {
  test('a stalled body times out and cancels the underlying request', () async {
    final transport = _StalledClient();
    final api = ApiClient(
      baseUrl: Uri.parse('https://api.example.test'),
      appVersion: '1.0.0',
      httpClient: transport,
      timeout: const Duration(milliseconds: 50),
    );
    await expectLater(
      api.get('/v1/catalog/app-config'),
      throwsA(
        isA<ApiException>().having(
          (e) => e.code,
          'code',
          ApiException.networkError,
        ),
      ),
    );
    await transport.aborted.future.timeout(const Duration(seconds: 1));
  });
}
