"""Validate the complete v1.4 transport and its source files; no instance access."""
from pathlib import Path
import re
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
package = ROOT / 'servicenow/AOOP_PRB_Analysis_v1_4_COMPLETE.xml'
xml = ET.parse(package).getroot()
assert xml.tag == 'unload'
remote = xml.findall('sys_remote_update_set')
updates = xml.findall('sys_update_xml')
assert len(remote) == 1 and len(updates) == 8
assert len(list(xml)) == 9
assert remote[0].findtext('application') == 'global'
assert remote[0].findtext('state') == 'loaded'
assert not remote[0].findtext('parent')
assert not remote[0].findtext('remote_base_update_set')
remote_id = remote[0].findtext('sys_id')
records = []
for update in updates:
    assert update.findtext('remote_update_set') == remote_id
    assert not update.findtext('update_set')
    payload = ET.fromstring(update.findtext('payload'))
    assert payload.tag == 'record_update'
    assert len(list(payload)) == 1
    record = list(payload)[0]
    assert record.get('action') == 'INSERT_OR_UPDATE'
    records.append(record)
assert len({(e.tag, e.findtext('sys_id')) for e in records}) == 8
assert sorted(e.tag for e in records) == sorted([
    'sys_script_include', 'sys_script_include', 'sys_script_include',
    'sysevent_register', 'sysevent_script_action', 'sys_ui_page', 'sys_ui_action', 'sys_translated'])
checked = 0
for record in records:
    if record.tag == 'sys_script_include':
        mappings = [('script', record.findtext('name') + '.js')]
        if record.findtext('name') == 'AOOP_PRBAnalysis':
            source = record.findtext('script')
            assert 'PRB Analysis v1.4' in source
            assert not re.search(r'PRB_CORRELATION_RULES|PRB_COMPONENT_PREFIXES|PRB_FRIENDLY_NAMES|function apps\(', source)
    elif record.tag == 'sysevent_script_action':
        mappings = [('script', 'Script_Action.js')]
    elif record.tag == 'sys_ui_action':
        mappings = [('script', 'UI_Action.js')]
        assert record.findtext('form_link') == 'true'
        assert record.findtext('form_button') == 'false'
        assert record.findtext('table') == 'problem'
    elif record.tag == 'sys_ui_page':
        mappings = [('html', 'UI_Page.html'), ('client_script', 'UI_Page_Client.js')]
    else:
        mappings = []
    for field, filename in mappings:
        assert record.findtext(field).replace('\r\n', '\n').strip() == (ROOT / 'servicenow' / filename).read_text().strip(), filename
        checked += 1
assert checked == 7
translation = next(e for e in records if e.tag == 'sys_translated')
action = next(e for e in records if e.tag == 'sys_ui_action')
assert translation.findtext('language') == 'en'
assert translation.findtext('value') == action.findtext('name')
assert translation.findtext('label') == 'Create - INC and Alert Relationship Analysis'
manifest = json.loads((ROOT / 'components.json').read_text())
assert {(e.tag, e.findtext('sys_id')) for e in records} == {(e['table'], e['sys_id']) for e in manifest['components']}
assert (ROOT / 'test-data/AOOP_PRB_Massa_Teste_v1.js').read_bytes() == (ROOT / 'test-data/AOOP_PRB_Massa_Teste_v1.txt').read_bytes()
assert len(list((ROOT / 'servicenow').glob('*.xml'))) == 1
for doc in ROOT.rglob('*.md'):
    text = doc.read_text()
    assert not re.search(r'\bv?1\.3\b', text), doc
    for target in re.findall(r'\]\(([^)]+)\)', text):
        if not target.startswith(('http:', 'https:', '#')):
            assert (doc.parent / target.split('#')[0]).exists(), (doc, target)
print('PASS: complete v1.4 Update Set, 8 unique payloads, 7 source sections, actual label translation, no application dictionaries, one XML, current-version docs.')
