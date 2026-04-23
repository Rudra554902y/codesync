# LiveKit Video Setup

## Local Server (Dev)
1. Download LiveKit binary: https://github.com/livekit/livekit/releases
2. Run:
```powershell
livekit-server --config livekit-dev.yaml --keys devkey:secret
```

3. Or Docker (if installed):
```powershell
docker run -p 7880:7880 livekit/livekit-server --keys devkey:secret
```

## Cloud (Production)
1. https://cloud.livekit.io
2. Update backend/.env:
```
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_key
LIVEKIT_API_SECRET=your_secret
```

## Test
Video preview + peer connection works after setup.

