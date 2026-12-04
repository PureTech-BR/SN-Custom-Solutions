"""Validate XML/source consistency and local documentation links; no instance access."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
xml = ET.parse(ROOT / 'servicenow/AOOP_PRB_Analysis_v1_4.xml').getroot()
assert xml.tag == 'unload'
checked = 0
for record in xml:
    if record.tag == 'sys_script_include':
        mappings = [('script', record.findtext('name') + '.js')]
    elif record.tag == 'sysevent_script_action':
        mappings = [('script', 'Script_Action.js')]
    elif record.tag == 'sys_ui_action':
        mappings = [('script', 'UI_Action.js')]
        assert record.findtext('form_link') == 'true'
        assert record.findtext('form_button') == 'false'
    elif record.tag == 'sys_ui_page':
        mappings = [('html', 'UI_Page.html'), ('client_script', 'UI_Page_Client.js')]
    else:
        mappings = []
    for field, filename in mappings:
        assert record.findtext(field).strip() == (ROOT / 'servicenow' / filename).read_text().strip(), filename
        checked += 1
assert checked == 7
assert (ROOT / 'test-data/AOOP_PRB_Massa_Teste_v1.js').read_bytes() == (ROOT / 'test-data/AOOP_PRB_Massa_Teste_v1.txt').read_bytes()
for doc in ROOT.rglob('*.md'):
    for target in re.findall(r'\]\(([^)]+)\)', doc.read_text()):
        if not target.startswith(('http:', 'https:', '#')):
            assert (doc.parent / target.split('#')[0]).exists(), (doc, target)
print('PASS: unload XML, 7 embedded source sections, classic UI action, JS/TXT identity, local documentation links.')
