import json, hmac, os
from unittest.mock import patch
from django.test import TestCase
from flows.models import Run
from django.utils.timezone import now
from worker import tick


class Tests(TestCase):
    data = {
        "event": "example",
        "name": "Sam",
        "company": "Test",
        "message": "Need an online shop",
    }

    def post(self, data):
        return self.client.post(
            "/api/runs", data, content_type="application/json", HTTP_X_NODEXA="1"
        )

    @patch.dict(os.environ, {"HOOK_SECRET": "local-test", "OLLAMA_MODEL": ""})
    def test_delivery(self):
        body = json.dumps(self.data).encode()

        def push(signature):
            return self.client.post(
                "/hook",
                body,
                content_type="application/json",
                HTTP_X_SIGNATURE=signature,
            ).status_code

        self.assertEqual(push("bad"), 403)
        sig = hmac.digest(b"local-test", body, "sha256").hex()
        self.assertEqual([push(sig), push(sig)], [201, 200])
        r = Run.objects.get()
        decision = dict(id=r.id, action="Approved", draft="Revised")
        self.assertEqual(self.post(decision).status_code, 409)
        tick()
        tick()
        r.refresh_from_db()
        self.assertEqual(r.status, "Review")
        self.assertIn("checkout", r.draft)
        self.assertEqual(self.post(decision).status_code, 200)
        self.assertEqual(self.post(decision).status_code, 409)

    def test_restart(self):
        self.post(dict(self.data, fault=True))
        tick()
        self.assertEqual(Run.objects.get().status, "Retrying")
        Run.objects.update(due=now(), status="Running", lease="expired")
        tick()
        self.assertEqual(Run.objects.get().stage, 2)

    @patch("worker.compose", side_effect=TimeoutError)
    def test_limit(self, mock):
        self.post(self.data)
        tick()
        for i in range(3):
            Run.objects.update(due=now())
            tick()
        r = Run.objects.get()
        self.assertEqual(r.status, "Failed")
        self.assertEqual(self.post(dict(action="retry", id=r.pk)).status_code, 200)
