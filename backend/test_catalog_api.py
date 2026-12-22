import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from yt_dlp.utils import DownloadError

import main as api
from music_providers.models import SearchResponse, Stream, Track

ID = "abcdefghijk"
YT = [
    {
        "id": ID,
        "title": "Test",
        "artist": "Artist",
        "duration": 200,
        "thumbnail": "https://example.com/thumb.jpg",
    }
]
OTHER = SearchResponse(
    tracks=[
        Track(id="A1", provider="audius", title="A", artist="artist"),
        Track(id="123", provider="jamendo", title="J", artist="artist"),
    ],
    providers={"audius": "ok", "jamendo": "ok"},
)


class CombinedBackendTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(api.app)

    def test_root_and_health(self):
        root = self.client.get("/")
        self.assertEqual(root.status_code, 200)
        self.assertIn("message", root.json())

        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        body = health.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn("providers", body)
        self.assertIn("youtube_audio", body["providers"])

    @patch.object(api, "_official_search", return_value=OTHER)
    @patch.object(api, "search_songs", return_value=YT)
    def test_catalog_search_order(self, yt_search, official):
        res = self.client.get("/catalog/search?q=Test")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(
            [t["provider"] for t in body["tracks"]],
            ["youtube", "audius", "jamendo"],
        )
        self.assertEqual(body["tracks"][0]["artist"], "Artist")
        self.assertNotIn("audio_url", body["tracks"][0])

    @patch.object(api, "_official_search", return_value=OTHER)
    @patch.object(api, "search_songs", side_effect=DownloadError("unreachable"))
    def test_catalog_search_partial(self, yt_search, official):
        res = self.client.get("/catalog/search?q=Test")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["providers"]["youtube"], "unavailable")
        self.assertEqual(len(body["tracks"]), 2)

    @patch.object(
        api,
        "_official_search",
        return_value=SearchResponse(
            tracks=[],
            providers={"audius": "unavailable", "jamendo": "not_configured"},
        ),
    )
    @patch.object(api, "search_songs", return_value=YT)
    def test_catalog_search_youtube_only(self, yt_search, official):
        res = self.client.get("/catalog/search?q=Test")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()["tracks"]), 1)

    @patch.dict(os.environ, {"ENABLE_YOUTUBE_AUDIO": "1"})
    @patch.object(
        api,
        "get_audio_stream",
        return_value={"id": ID, "title": "Test", "audio_url": "https://example.com/audio.mp3"},
    )
    def test_catalog_stream_youtube_enabled(self, stream_fn):
        res = self.client.get(f"/catalog/stream/youtube/{ID}")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["audio_url"], "https://example.com/audio.mp3")

    @patch.dict(os.environ, {"ENABLE_YOUTUBE_AUDIO": "1"})
    @patch.object(
        api,
        "get_audio_stream",
        return_value={"url": "https://youtube.com/watch?v=" + ID},
    )
    def test_video_page_is_not_audio(self, stream_fn):
        self.assertEqual(self.client.get(f"/catalog/stream/youtube/{ID}").status_code, 502)

    @patch.dict(os.environ, {"ENABLE_YOUTUBE_AUDIO": "1"})
    @patch.object(api, "get_audio_stream", side_effect=DownloadError("unreachable"))
    def test_catalog_stream_failure(self, stream_fn):
        self.assertEqual(self.client.get(f"/catalog/stream/youtube/{ID}").status_code, 502)

    @patch.dict(os.environ, {"ENABLE_YOUTUBE_AUDIO": "0"})
    def test_catalog_stream_youtube_disabled(self):
        self.assertEqual(self.client.get(f"/catalog/stream/youtube/{ID}").status_code, 403)

    @patch.dict(os.environ, {"ENABLE_YOUTUBE_AUDIO": "0"})
    def test_legacy_stream_youtube_disabled(self):
        self.assertEqual(self.client.get(f"/stream/{ID}").status_code, 403)

    @patch("routes.search.search_songs", return_value=YT)
    def test_legacy_search(self, yt_search):
        res = self.client.get("/search?q=Test")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()[0]["id"], ID)

    @patch.object(
        api,
        "_official_stream",
        return_value=Stream(
            id="A1",
            provider="audius",
            title="A",
            audio_url="https://example.com/a.mp3",
        ),
    )
    def test_official_stream(self, stream):
        res = self.client.get("/catalog/stream/audius/A1")
        self.assertEqual(res.status_code, 200)
        stream.assert_called_once_with("audius", "A1")

    def test_cors(self):
        res = self.client.options(
            "/catalog/search",
            headers={
                "Origin": "http://localhost:8081",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertEqual(
            res.headers["access-control-allow-origin"], "http://localhost:8081"
        )


if __name__ == "__main__":
    unittest.main()
