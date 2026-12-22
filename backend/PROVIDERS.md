# Official music providers

This standalone FastAPI entry point does not replace the existing local yt-dlp backend. Run from the repository's backend directory using the existing virtual environment or create one.

PowerShell:

```powershell
python -m pip install -r requirements-providers.txt
$env:JAMENDO_CLIENT_ID = "YOUR_CLIENT_ID"
python -m uvicorn provider_api:app --reload --host 127.0.0.1 --port 8001
```

Create a Jamendo application at https://devportal.jamendo.com/ for a client ID. For a quick read-only test, Jamendo documents a public testing ID at https://developer.jamendo.com/v3.0/authentication; do not use that ID in a released app. Audius read-only requests work without a key; optionally set AUDIUS_API_KEY for increased quotas. Never commit credentials. 

- http://localhost:8001/docs
- http://localhost:8001/search?q=lofi
- http://localhost:8001/search?q=lofi&provider=jamendo
- http://localhost:8001/stream/audius/TRACK_ID (replace TRACK_ID with the actual search result ID)
- http://localhost:8001/stream/jamendo/TRACK_ID

The search response has tracks and per-provider statuses. The limit is per provider (default five). Each track is identified by its provider and ID. Streaming returns an official audio URL, not a downloaded file. Jamendo searches include tracks and artists. Results are grouped by provider; recordings across providers are not yet deduplicated or cross-ranked. Access-restricted Audius tracks are excluded. Search cannot guarantee that an original mainstream recording exists. No audio caching, downloads, or storage are implemented. Check provider terms and each track's license; Jamendo API use is non-commercial absent a separate agreement. The API is intended for local development and has no public authentication or rate limiting. Expo phone testing will require the LAN host address and appropriate network configuration.

Docs: https://docs.audius.co/api/ and https://developer.jamendo.com/v3.0/tracks
