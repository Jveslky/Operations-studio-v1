"""Reject common credential literals in tracked files without printing their values.
This is a prevention check, not proof of a complete security audit.
"""
import base64
import json
from pathlib import Path
import re
import subprocess
import sys

patterns = {
    'Stripe secret': rb'\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{20,}\b',
    'Webhook secret': rb'\bwhsec_[A-Za-z0-9]{20,}\b',
    'Supabase secret': rb'\bsb_secret_[A-Za-z0-9_-]{20,}\b',
    'Supabase management token': rb'\bsbp_[A-Za-z0-9]{30,}\b',
    'GitHub token': rb'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b',
    'OpenAI secret': rb'\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{40,}\b',
    'AWS access key': rb'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b',
    'Private key': rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
}
failures=[]
files=subprocess.check_output(['git','ls-files','-z']).decode().split('\0')
for filename in filter(None,files):
    path=Path(filename)
    if not path.is_file():
        continue
    data=path.read_bytes()
    for label,pattern in patterns.items():
        if re.search(pattern,data):failures.append((filename,label))
    for match in re.finditer(rb'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}',data):
        try:
            claims=json.loads(base64.urlsafe_b64decode(match.group().split(b'.')[1]+b'==='))
        except (ValueError,UnicodeError):
            continue
        if claims.get('role')=='service_role':failures.append((filename,'Service-role token'))
    if filename.startswith(('pages/','js/')) and path.suffix in ('.js','.html'):
        if re.search(rb'''(?i)(?:password|passwd)\s*[:=]\s*["'][^"'\r\n]{8,}["']''',data):
            failures.append((filename,'Hardcoded application password'))
if failures:
    for filename,label in failures:print(f'{filename}: {label} candidate (value withheld)',file=sys.stderr)
    sys.exit(1)
print('Tracked-file credential pattern check passed. Public publishable keys are expected.')
