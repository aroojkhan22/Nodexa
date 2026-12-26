<div align="center">

# ⬡ NODEXA

[![Live Demo](https://img.shields.io/badge/%E2%96%B6%20Live%20Demo-FF935D?style=for-the-badge)](https://nodexa-drab.vercel.app/)

### Every inquiry has a workflow.

![Python](https://img.shields.io/badge/Python-101820?style=for-the-badge&logo=python&logoColor=FF8652)
![Django](https://img.shields.io/badge/Django-101820?style=for-the-badge&logo=django&logoColor=FF8652)
![MCP](https://img.shields.io/badge/MCP-101820?style=for-the-badge&logoColor=FF8652)
![Automation](https://img.shields.io/badge/Workflow_Automation-FF8652?style=for-the-badge&logoColor=white)

**Event-driven execution • Intelligent routing • Human approval**

</div>

---

![Nodexa Workflow](nodexa.jpg)

## The problem

A client sends an inquiry. Someone reads it, determines the service,
looks up relevant information, writes a response and waits for approval.

Now imagine doing that hundreds of times.

Nodexa automates the repetitive parts of this process while keeping
the final decision with a human.

## ⚡ Anatomy of a workflow

```mermaid
flowchart LR
    A[Inquiry Received] --> B[Classification]
    B --> C[MCP Tool]
    C --> D[Draft Reply]
    D --> E{Approval}
    E -->|Accept| F[Completed]
    E -->|Reject| G[Rejected]
    B -->|Failure| H[Retry]
    H --> B

    style A fill:#FF8652,color:#111
    style D fill:#FF8652,color:#111
    style F fill:#42D6A4,color:#111
    style G fill:#EF6461,color:#fff
```

## Inside a workflow run

> **Incoming request**
>
> We're opening a second design studio and need a website
> with a project gallery and booking system.

| Execution stage | Result |
|---|---|
| 01 — Receive | Client inquiry captured |
| 02 — Understand | Website development identified |
| 03 — Retrieve | Relevant service information |
| 04 — Compose | Response draft prepared |
| 05 — Review | Waiting for human approval |

## What happens when something fails?

Nodexa implements persistent execution and recovery mechanisms
to keep workflow processing reliable.

- **Idempotency** prevents duplicate incoming events.
- **Job leases** protect work claimed by a worker.
- **Automatic retries** handle transient failures.
- **Persistent state** allows interrupted jobs to recover.
- **Activity logs** make workflow decisions inspectable.

Retry intervals are two and four seconds. Three failed attempts
require manual intervention.

## Inside the engine

<details>
<summary><b>Model Context Protocol</b></summary>

A dedicated MCP server exposes the service_scope tool through
stdio. The workflow worker retrieves structured service
information before preparing a response.

</details>

<details>
<summary><b>Intelligent drafting</b></summary>

The default workflow uses local templates. Optional Ollama
integration enables model-directed tool selection and response
generation.

</details>

<details>
<summary><b>Webhook security</b></summary>

Incoming webhook requests support HMAC signatures and event
deduplication.

</details>

## Run locally

Requires Python 3.12+

```bash
python -m pip install -r requirements.txt
python manage.py test
python launch.py
```

| Environment | Address |
|---|---|
| Interactive sandbox | http://127.0.0.1:8777 |
| Django application | http://127.0.0.1:8777/desk |

## Try breaking it

1. Create a new inquiry in the browser demo.
2. Enable the timeout simulation.
3. Run the workflow.
4. Expand the activity log.
5. Observe automatic recovery.
6. Edit and approve the generated response.
7. Export the execution history.

> Approved drafts remain local. The demonstration does not send
> external emails.

---

<div align="center">

**Designed and developed by [Arooj Khan](https://github.com/aroojkhan22)**

[Explore my work](https://arooj-portfolio-ivory.vercel.app/)

</div>
