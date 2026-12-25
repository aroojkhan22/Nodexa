import os, json, hmac, hashlib
from django.urls import path
from django.http import JsonResponse
from django.views.static import serve
from django.utils.timezone import now
from .models import Run


def runs(request):
    if request.method == "GET":
        return JsonResponse(
            [r.public() for r in Run.objects.order_by("-id")[:100]], safe=False
        )
    if (
        request.method != "POST"
        or request.content_type != "application/json"
        or len(request.body) > 20000
    ):
        return JsonResponse({}, status=400)
    try:
        obj = json.loads(request.body)
        if not isinstance(obj, dict):
            raise ValueError()
        if request.path == "/hook":
            secret = os.getenv("HOOK_SECRET")
            if not secret or not hmac.compare_digest(
                hmac.new(secret.encode(), request.body, hashlib.sha256).hexdigest(),
                request.headers.get("X-Signature", "").encode().decode("ascii"),
            ):
                return JsonResponse({}, status=403)
        elif request.headers.get("X-Nodexa") != "1":
            return JsonResponse({}, status=403)
        elif "action" in obj:
            r = Run.objects.get(pk=int(obj["id"]))
            action = obj["action"]
            if action == "retry" and r.status == "Failed":
                changes = dict(
                    status="Queued",
                    attempts=0,
                    due=now(),
                    data={**r.data, "fault": False},
                )
            elif action in ["Approved", "Rejected"] and r.status == "Review":
                draft = obj["draft"].strip()
                if not 0 < len(draft) <= 3000:
                    raise ValueError()
                changes = dict(status=action, stage=4, draft=draft)
            else:
                return JsonResponse({}, status=409)
            if not Run.objects.filter(pk=r.pk, status=r.status).update(
                **changes, log=r.log + [action]
            ):
                return JsonResponse({}, status=409)
            return JsonResponse({"ok": True})
        data = {k: obj[k].strip() for k in ("company", "name", "message")}
        if any(
            not v or len(v) > limit for v, limit in zip(data.values(), [80, 80, 1200])
        ):
            raise ValueError()
        data["fault"] = obj.get("fault") is True and request.path != "/hook"
        event = obj["event"]
        if not isinstance(event, str) or not 0 < len(event) <= 100:
            raise ValueError()
        r, new = Run.objects.get_or_create(
            event=event, defaults={"data": data, "log": ["Inquiry received"]}
        )
        if r.data != data:
            return JsonResponse({}, status=409)
        return JsonResponse(r.public(), status=201 if new else 200)
    except (ValueError, KeyError, TypeError, AttributeError, Run.DoesNotExist):
        return JsonResponse({"error": "Invalid request"}, status=400)


def hook(req):
    if req.method != "POST":
        return JsonResponse({}, status=405)
    return runs(req)


urlpatterns = [
    path("api/runs", runs),
    path("hook", hook),
    path("desk", serve, {"path": "index.html", "document_root": "web"}),
    path("", serve, {"path": "index.html", "document_root": "web"}),
    path("<str:path>", serve, {"document_root": "web"}),
]
