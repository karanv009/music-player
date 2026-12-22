import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from provider_api import app
from music_providers import audius, jamendo
from music_providers.models import ProviderError, NotConfigured

A = {
    "id": "Abc123", "title": "Ocean", "user": {"name": "Artist A"},
    "duration": 110, "is_streamable": True, "access": {"stream": True},
}
J = {
    "id": "12345", "name": "Forest", "artist_name": "Artist B",
    "duration": 180, "audio": "https://example.com/audio.mp3",
}


class ProviderTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_search_both(self):
        with patch.object(audius, "_get", return_value={"data": [A, {**A, "id": "Blocked", "is_stream_gated": True}]}), patch.object(jamendo, "_get", return_value=[J]):
            result = self.client.get("/search?q=ambient").json()
        self.assertEqual([x["provider"] for x in result["tracks"]], ["audius", "jamendo"])
        self.assertEqual(result["providers"], {"audius": "ok", "jamendo": "ok"})

    def test_partial_success(self):
        with patch.object(audius, "_get", return_value={"data": [A]}), patch.object(jamendo, "_get", side_effect=NotConfigured("missing")):
            response = self.client.get("/search?q=ambient")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["providers"]["jamendo"], "not_configured")

    def test_all_fail(self):
        with patch.object(audius, "_get", side_effect=ProviderError("offline")), patch.object(jamendo, "_get", side_effect=ProviderError("offline")):
            self.assertEqual(self.client.get("/search?q=ambient").status_code, 502)

    def test_audius_stream(self):
        with patch.object(audius, "_get", return_value={"data": A}):
            response = self.client.get("/stream/audius/Abc123")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["audio_url"], "https://api.audius.co/v1/tracks/Abc123/stream")

    def test_jamendo_stream(self):
        with patch.object(jamendo, "_get", return_value=[J]):
            response = self.client.get("/stream/jamendo/12345")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["audio_url"], J["audio"])

    def test_invalid_or_gated(self):
        self.assertEqual(self.client.get("/stream/jamendo/abc").status_code, 422)
        self.assertEqual(self.client.get("/search?q=%20").status_code, 422)
        with patch.object(audius, "_get", return_value={"data": {**A, "is_stream_gated": True}}):
            self.assertEqual(self.client.get("/stream/audius/Abc123").status_code, 404)


if __name__ == "__main__":
    unittest.main()
