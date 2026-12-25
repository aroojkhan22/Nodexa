# Nodexa
A client inquiry moves through classification, reply drafting and human review. Approved drafts remain local. Nodexa has no mail transport.

## Demo
The static web folder runs a browser simulation. Run history is saved in localStorage. Use New inquiry, leave the sample or change it, select the timeout checkbox and click Run workflow. Inspect the Activity log after the automatic retry. Edit the draft, approve or reject it, open Run history and export JSON. A reload resumes a pending browser run when the page is opened again. Use fictional data.

## Run with Django
Use Python 3.12 or newer. On Windows extract the archive, then double-click Start-Windows.bat. It creates a virtual environment, installs dependencies, migrates SQLite and opens the local server. Close with Ctrl+C. Manual setup inside a virtual environment works too.

    python -m pip install -r requirements.txt
    python manage.py test
    python launch.py

Open http://127.0.0.1:8777/desk for the database-backed app. The root URL opens the independent browser demo. Local history starts empty. Add an inquiry to begin. Only the newest 100 records are shown.

## Architecture
- Django accepts events into a database table with a unique event key. The worker claims eligible rows using a conditional update and a four-minute lease. A stale worker cannot overwrite a newer result. Recovery can repeat a read-only tool call.
- A transient error retries after 2 then 4 seconds. Three failures require manual retry. Review persists until a human decides. Approval never sends anything.
- A separate MCP server exposes service_scope over stdio. The default worker calls it and fills a template. For optional model-directed tool calls, start Ollama with an installed tool-capable model, then set OLLAMA_MODEL to its name before launching. The model selects a service, the worker invokes the allowlisted tool, then the model drafts a reply. Check facts before approving.
- To use MySQL 8 instead of SQLite, create an empty UTF-8 database and set MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD in the process environment before launching. Use a dedicated database user with migration privileges.
- To enable the webhook, set HOOK_SECRET to a random private string in the launcher and client environments. Run python sample_event.py in a second terminal. It posts identical signed JSON twice. Expect 201 and 200 with the same ID. POST /hook verifies the raw body with HMAC-SHA256 using the X-Signature hex header. Refresh Run history to inspect the event.
- This is a single-user local development system. Keep it on loopback. Before external deployment add authentication, tenant isolation, HTTPS, rate limits, timestamp validation, data retention controls and production process supervision.

The static demo does not connect to Django, MCP or Ollama. SQLite, MCP and template mode are the tested local defaults. MySQL and live model execution require separate setup.
