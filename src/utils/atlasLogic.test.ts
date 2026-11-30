import test from 'node:test';
import assert from 'node:assert/strict';
import {
  blendHexColors,
  detectAndParseJsonImport,
  fuseStyles,
  generateRemixPrompt,
  motionItemToPicked,
  parseOfficialCatalogTsv,
  togglePickMotion,
} from './atlasLogic';
import { PRESET_MOTIONS, PRESET_STYLES } from '../data/presets';

test('parseOfficialCatalogTsv parses header and tab-separated rows cleanly', () => {
  const sample = [
    'id\tpack\tcategory\ttitle\ttags\tsummary',
    'mp-001\tcore\tTypography\tMask Slide Up\ttext,reveal\tClean editorial reveal from baseline',
    'mp-002\tpro\tCamera\tWhip Zoom\tcamera,fast\tHigh energy snap zoom transition',
  ].join('\n');

  const parsed = parseOfficialCatalogTsv(sample);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].id, 'mp-001');
  assert.equal(parsed[0].title, 'Mask Slide Up');
  assert.equal(parsed[1].pack, 'pro');
  assert.equal(parsed[1].summary, 'High energy snap zoom transition');
});

test('blendHexColors computes accurate midpoint hex', () => {
  assert.equal(blendHexColors('#000000', '#FFFFFF', 0.5), '#808080');
  assert.equal(blendHexColors('#F59E0B', '#38BDF8', 0), '#F59E0B');
  assert.equal(blendHexColors('#F59E0B', '#38BDF8', 1), '#38BDF8');
});

test('fuseStyles blends palette and inherits selected layout and material genes', () => {
  const swiss = PRESET_STYLES[0];
  const crt = PRESET_STYLES[1];
  const fused = fuseStyles(swiss, crt, {
    parentAId: swiss.id,
    parentBId: crt.id,
    paletteChoice: 'blend',
    layoutChoice: 'A',
    materialChoice: 'B',
    newHandle: '瑞士CRT混合体',
    personalElement: '左下角时间码水印',
  });

  assert.equal(fused.handle, '@瑞士CRT混合体');
  assert.equal(fused.layoutType, swiss.layoutType);
  assert.equal(fused.materialType, crt.materialType);
  assert.equal(fused.palette[2], blendHexColors(swiss.palette[2], crt.palette[2], 0.5));
  assert.match(fused.material, /左下角时间码水印/);
  assert.deepEqual(fused.fusedFrom, [swiss.handle, crt.handle]);
});

test('togglePickMotion enforces max 3 picks and toggles removal', () => {
  const picks = PRESET_MOTIONS.slice(0, 4).map(motionItemToPicked);
  let state = togglePickMotion([], picks[0], 3);
  assert.equal(state.status, 'added');
  state = togglePickMotion(state.next, picks[1], 3);
  state = togglePickMotion(state.next, picks[2], 3);
  assert.equal(state.next.length, 3);

  const fourth = togglePickMotion(state.next, picks[3], 3);
  assert.equal(fourth.status, 'limit-reached');
  assert.equal(fourth.next.length, 3);

  const removed = togglePickMotion(state.next, picks[1], 3);
  assert.equal(removed.status, 'removed');
  assert.equal(removed.next.length, 2);
});

test('detectAndParseJsonImport recognizes style, motion, backup, and invalid JSON', () => {
  const styleResult = detectAndParseJsonImport(
    JSON.stringify({
      handle: '@胶片粗颗粒',
      palette: ['#111111', '#222222', '#F59E0B', '#FFFFFF'],
      typography: '粗体衬线',
    })
  );
  assert.equal(styleResult.ok, true);
  assert.equal(styleResult.kind, 'style');
  assert.equal(styleResult.styles.length, 1);
  assert.equal(styleResult.styles[0].handle, '@胶片粗颗粒');

  const motionResult = detectAndParseJsonImport(
    JSON.stringify({
      code: '#M99',
      nameZh: '霓虹故障闪现',
      nameEn: 'Glitch Flash',
      category: '文字排版',
    })
  );
  assert.equal(motionResult.ok, true);
  assert.equal(motionResult.kind, 'motion');
  assert.equal(motionResult.motions[0].nameZh, '霓虹故障闪现');

  const backupResult = detectAndParseJsonImport(
    JSON.stringify({
      version: 1,
      styles: [PRESET_STYLES[0]],
      customMotions: [PRESET_MOTIONS[0]],
      recipes: [],
    })
  );
  assert.equal(backupResult.ok, true);
  assert.equal(backupResult.kind, 'backup');
  assert.equal(backupResult.styles.length, 1);
  assert.equal(backupResult.motions.length, 1);

  const badResult = detectAndParseJsonImport('{ invalid json');
  assert.equal(badResult.ok, false);
  assert.ok(badResult.error);
});

test('generateRemixPrompt builds structured outputs for all 3 target tools', () => {
  const motions = [motionItemToPicked(PRESET_MOTIONS[0])];
  const style = PRESET_STYLES[0];

  const aiVideo = generateRemixPrompt({
    topic: '2026 硬件发布会开场',
    aspectRatio: '16:9',
    targetTool: 'ai-video',
    style,
    motions,
  });
  assert.match(aiVideo, /\[English Prompt\]/);
  assert.match(aiVideo, /2026 硬件发布会开场/);

  const remotion = generateRemixPrompt({
    topic: '季度数据复盘',
    aspectRatio: '9:16',
    targetTool: 'remotion',
    style,
    motions,
  });
  assert.match(remotion, /1080x1920/);
  assert.match(remotion, /export const THEME/);

  const storyboard = generateRemixPrompt({
    topic: '品牌周年纪念短片',
    aspectRatio: '1:1',
    targetTool: 'storyboard',
    style,
    motions,
  });
  assert.match(storyboard, /Shot 01/);
  assert.match(storyboard, /1:1/);
});
