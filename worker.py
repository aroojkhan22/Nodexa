import os, time, uuid
from datetime import timedelta

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "settings")
import django

django.setup()
from django.utils.timezone import now
from flows.models import Run
from flows.agent import compose


def tick():
    pending = Run.objects.filter(
        status__in=["Queued", "Running", "Retrying"], due__lte=now()
    )
    r = pending.order_by("due", "id").first()
    if not r:
        return False
    token = str(uuid.uuid4())
    if not pending.filter(pk=r.pk, lease=r.lease, stage=r.stage).update(
        lease=token, status="Running", due=now() + timedelta(minutes=4)
    ):
        return False
    fields = {"due": now(), "lease": "", "status": "Queued"}
    try:
        if r.data.get("fault") and r.attempts == 0:
            raise TimeoutError()
        if r.stage == 1:
            text = r.data["message"].lower()
            service = (
                "Store"
                if any(w in text for w in ["shop", "store", "checkout", "commerce"])
                else "Mobile"
                if any(w in text for w in ["mobile", "android", "ios", "flutter"])
                else "Website"
            )
            fields.update(category=service, stage=2)
            note = "Classified as " + service
        else:
            draft, source = compose(r.data, r.category)
            fields.update(draft=draft, stage=3, status="Review")
            note = source + " draft ready"
    except Exception as err:
        tries = r.attempts + 1
        fields.update(
            attempts=tries,
            status="Failed" if tries >= 3 else "Retrying",
            due=now() + timedelta(seconds=2**tries),
        )
        note = f"Attempt {tries}: {type(err).__name__}"
    Run.objects.filter(pk=r.pk, lease=token).update(log=r.log + [note], **fields)
    return True


if __name__ == "__main__":
    while True:
        time.sleep(0.35 if tick() else 0.6)
