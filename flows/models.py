from django.db import models
from django.utils.timezone import now


class Run(models.Model):
    event = models.CharField(max_length=100, unique=True)
    data = models.JSONField()
    status = models.CharField(max_length=20, default="Queued")
    stage = models.PositiveIntegerField(default=1)
    attempts = models.PositiveIntegerField(default=0)
    due = models.DateTimeField(default=now)
    lease = models.CharField(max_length=36, default="")
    draft = models.TextField(default="")
    category = models.CharField(max_length=40, default="")
    log = models.JSONField(default=list)
    created = models.DateTimeField(default=now)

    def public(self):
        return dict(
            id=self.pk,
            data=self.data,
            status=self.status,
            stage=self.stage,
            attempts=self.attempts,
            draft=self.draft,
            category=self.category,
            log=self.log,
            created=self.created.isoformat(),
        )
