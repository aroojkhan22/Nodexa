import os, hmac, json, uuid
from urllib.request import Request, urlopen

payload = json.dumps(
    dict(
        event=str(uuid.uuid4()),
        name="Mina",
        company="Grove",
        message="We need an Android app for our membership program.",
    )
).encode()
signature = hmac.digest(os.environ["HOOK_SECRET"].encode(), payload, "sha256").hex()
for _ in range(2):
    with urlopen(
        Request(
            "http://127.0.0.1:8777/hook",
            payload,
            {"X-Signature": signature, "Content-Type": "application/json"},
        )
    ) as response:
        print(response.status, json.load(response)["id"])
