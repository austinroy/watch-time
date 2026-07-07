# Import Security

The import system handles personal viewing history. It must enforce upload size limits, archive safety checks, raw payload retention policies, and private logging rules.

Default raw retention:

```text
IMPORT_RAW_RETENTION=delete_after_success
```

Hosted deployments should prefer deleting original archives after a successful committed import.
