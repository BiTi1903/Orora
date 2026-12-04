import test from 'node:test';
import assert from 'node:assert/strict';
import {BUTTON_ICON_TARGETS,BUTTON_ICON_DEFAULTS} from '../src/lib/button-icons.js';
test('each editable icon has one original fallback, including the brand marks',()=>{
 const names=BUTTON_ICON_TARGETS.map(([key])=>key);assert.equal(new Set(names).size,names.length);
 for(const name of names)assert.ok(BUTTON_ICON_DEFAULTS[name],name);
 assert.equal(BUTTON_ICON_DEFAULTS.facebook.props.fill,'currentColor');assert.equal(BUTTON_ICON_DEFAULTS.tiktok.props.fill,'currentColor');
});
