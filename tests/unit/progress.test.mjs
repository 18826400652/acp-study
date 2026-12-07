import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../js/progress.js';

const q = (id, domain = 'rag', type = 'single', answer = [0]) => ({ id, domain, type, answer });
const answerSeq = (p, id, results) => results.reduce((acc, ok, i) => P.recordAnswer(acc, id, ok, i + 1), p);

test('emptyProgress has the v1 shape', () => {
  assert.deepEqual(P.emptyProgress(), {
    schemaVersion: 1, mockBankVersion: P.MOCK_BANK_VERSION, answers: {}, wrong: {}, cards: {}, cardPos: {}, practicePos: {}, exams: [], examDraft: null, examDate: null,
  });
});

test('recordAnswer appends an attempt without mutating the input', () => {
  const before = P.emptyProgress();
  const after = P.recordAnswer(before, 'rag-001', true, 1);
  assert.deepEqual(before.answers, {});
  assert.deepEqual(after.answers['rag-001'], [{ t: 1, correct: true }]);
});

test('recordAnswer keeps only the last 10 attempts', () => {
  const p = answerSeq(P.emptyProgress(), 'rag-001', Array(12).fill(true));
  assert.equal(p.answers['rag-001'].length, 10);
  assert.equal(p.answers['rag-001'][0].t, 3);
});

test('a wrong answer adds the question to the wrong book with streak 0', () => {
  assert.deepEqual(P.recordAnswer(P.emptyProgress(), 'rag-001', false, 1).wrong, { 'rag-001': 0 });
});

test('two correct answers in a row clear a wrong question', () => {
  const once = answerSeq(P.emptyProgress(), 'rag-001', [false, true]);
  assert.equal(once.wrong['rag-001'], 1);
  const twice = P.recordAnswer(once, 'rag-001', true, 9);
  assert.equal('rag-001' in twice.wrong, false);
});

test('answering wrong again resets the streak to 0', () => {
  const p = answerSeq(P.emptyProgress(), 'rag-001', [false, true, false]);
  assert.equal(p.wrong['rag-001'], 0);
});

test('a correct answer on a question not in the wrong book does not add it', () => {
  assert.deepEqual(P.recordAnswer(P.emptyProgress(), 'rag-001', true, 1).wrong, {});
});

test('setCardState stores known/review and rejects anything else', () => {
  const p = P.setCardState(P.emptyProgress(), 'rag-c01', 'known');
  assert.equal(p.cards['rag-c01'], 'known');
  assert.throws(() => P.setCardState(p, 'rag-c01', 'maybe'), /invalid card state/);
});

test('setExamDate accepts YYYY-MM-DD or null and rejects other formats', () => {
  assert.equal(P.setExamDate(P.emptyProgress(), '2026-11-01').examDate, '2026-11-01');
  assert.equal(P.setExamDate(P.emptyProgress(), null).examDate, null);
  assert.throws(() => P.setExamDate(P.emptyProgress(), '11/01/2026'), /invalid exam date/);
});

test('exam lifecycle: start, answer, finish', () => {
  const qs = [q('rag-001'), q('rag-002', 'rag', 'multi', [0, 1]), q('prompt-001', 'prompt')];
  let p = P.startExam(P.emptyProgress(), qs.map((x) => x.id), 1000);
  p = P.answerExam(p, 'rag-001', [0]);
  p = P.answerExam(p, 'rag-002', [0]);
  p = P.finishExam(p, qs, 5000);
  assert.equal(p.examDraft, null);
  const rec = p.exams[0];
  assert.equal(rec.id, '5000');
  assert.equal(rec.startedAt, 1000);
  assert.deepEqual([rec.score, rec.max, rec.passed], [1, 4, false]);
  assert.deepEqual(rec.responses, { 'rag-001': [0], 'rag-002': [0] });
  assert.deepEqual(Object.keys(p.wrong).sort(), ['prompt-001', 'rag-002']);
  assert.equal(p.answers['rag-001'][0].correct, true);
});

test('answerExam and finishExam do nothing without a draft', () => {
  const p = P.emptyProgress();
  assert.equal(P.answerExam(p, 'rag-001', [0]), p);
  assert.equal(P.finishExam(p, [q('rag-001')], 1), p);
});

test('exam pause/resume keeps answers, counts only active time, and is idempotent', () => {
  const started = P.answerExam(P.startExam(P.emptyProgress(), ['rag-001'], 1000), 'rag-001', [0]);
  const paused = P.pauseExam(started, 66000);
  assert.equal(paused.examDraft.elapsedMs, 65000);
  assert.equal(paused.examDraft.runningSince, null);
  assert.deepEqual(paused.examDraft.responses, { 'rag-001': [0] });
  assert.equal(started.examDraft.runningSince, 1000);
  assert.equal(P.pauseExam(paused, 100000000), paused);
  const resumed = P.resumeExam(paused, 100000000);
  assert.equal(P.resumeExam(resumed, 100000100), resumed);
  const finished = P.finishExam(resumed, [q('rag-001')], 100002000);
  assert.equal(finished.exams[0].durationMs, 67000);
  assert.equal(finished.exams[0].startedAt, 1000);
  assert.equal(finished.exams[0].score, 1);
  assert.equal(P.pauseExam(finished, 100003000), finished);
  assert.equal(P.resumeExam(finished, 100003000), finished);
});

test('finishing an already paused exam ignores all later wall time', () => {
  const p = P.pauseExam(P.startExam(P.emptyProgress(), ['rag-001'], 1000), 4000);
  assert.equal(P.finishExam(p, [q('rag-001')], 999999999).exams[0].durationMs, 3000);
});

test('restoring a saved exam uses its checkpoint and remains paused until opened', () => {
  let p = P.startExam(P.emptyProgress(), ['rag-001'], 1000);
  p = P.resumeExam(P.pauseExam(p, 66000), 66000);
  const restored = P.validateImport(JSON.parse(JSON.stringify(p)));
  assert.equal(restored.ok, true);
  assert.equal(restored.value.examDraft.elapsedMs, 65000);
  assert.equal(restored.value.examDraft.runningSince, null);
});

test('legacy unsubmitted drafts retain answers and receive a fresh paused timer', () => {
  const old = { ...P.emptyProgress(), examDraft: { startedAt: 1, questionIds: ['rag-001'], responses: { 'rag-001': [0] } } };
  const restored = P.validateImport(old);
  assert.equal(restored.ok, true);
  assert.deepEqual(restored.value.examDraft, { ...old.examDraft, elapsedMs: 0, runningSince: null });
});

test('invalid timer fields cannot be imported as a draft or result duration', () => {
  const p = P.startExam(P.emptyProgress(), ['rag-001'], 1000);
  for (const fields of [{ elapsedMs: -1 }, { elapsedMs: '100' }, { elapsedMs: Infinity }, { runningSince: '1000' }, { runningSince: NaN }]) {
    assert.equal(P.validateImport({ ...p, examDraft: { ...p.examDraft, ...fields } }).ok, false);
  }
  const done = P.finishExam(p, [q('rag-001')], 2000);
  assert.equal(P.validateImport({ ...done, exams: [{ ...done.exams[0], durationMs: -1 }] }).ok, false);
});

test('finishExam keeps only the last 20 exams', () => {
  let p = P.emptyProgress();
  for (let i = 0; i < 22; i += 1) {
    p = P.startExam(p, ['rag-001'], i);
    p = P.finishExam(p, [q('rag-001')], 100 + i);
  }
  assert.equal(p.exams.length, 20);
  assert.equal(p.exams[0].id, '102');
});

test('statsFor counts distinct answered questions and accuracy over all attempts', () => {
  let p = answerSeq(P.emptyProgress(), 'rag-001', [false, true]);
  p = P.recordAnswer(p, 'rag-002', false, 3);
  assert.deepEqual(P.statsFor(p, [q('rag-001'), q('rag-002'), q('rag-003')]), { total: 3, answered: 2, accuracy: 1 / 3 });
  assert.deepEqual(P.statsFor(P.emptyProgress(), [q('rag-001')]), { total: 1, answered: 0, accuracy: null });
});

test('domainStats only looks at one domain', () => {
  const p = P.recordAnswer(P.emptyProgress(), 'prompt-001', true, 1);
  const qs = [q('rag-001'), q('prompt-001', 'prompt')];
  assert.deepEqual(P.domainStats(p, qs, 'prompt'), { total: 1, answered: 1, accuracy: 1 });
  assert.deepEqual(P.domainStats(p, qs, 'rag'), { total: 1, answered: 0, accuracy: null });
});

const DOMS = [{ id: 'rag', weight: 60 }, { id: 'prompt', weight: 40 }];
const BANK = [q('rag-001'), q('rag-002'), q('prompt-001', 'prompt'), q('prompt-002', 'prompt')];

test('recommend: the wrong book comes first', () => {
  const p = P.recordAnswer(P.emptyProgress(), 'rag-001', false, 1);
  assert.deepEqual(P.recommend(p, DOMS, BANK), { kind: 'wrong' });
});

test('recommend: then the weakest domain below 80%', () => {
  let p = answerSeq(P.emptyProgress(), 'rag-001', [false, true, true]);
  p = P.recordAnswer(p, 'prompt-001', true, 9);
  assert.deepEqual(P.recommend(p, DOMS, BANK), { kind: 'domain', domain: 'rag' });
});

test('recommend: then a domain not studied yet', () => {
  const p = P.recordAnswer(P.emptyProgress(), 'rag-001', true, 1);
  assert.deepEqual(P.recommend(p, DOMS, BANK), { kind: 'domain', domain: 'prompt' });
});

test('recommend: all strong -> the weakest domain; empty bank -> exam', () => {
  let p = answerSeq(P.emptyProgress(), 'rag-001', [true]);
  p = answerSeq(p, 'prompt-001', [true, true, true, true]);
  p = answerSeq(p, 'prompt-002', [false, true, true]);
  assert.deepEqual(P.recommend(p, DOMS, BANK), { kind: 'domain', domain: 'prompt' });
  assert.deepEqual(P.recommend(P.emptyProgress(), DOMS, []), { kind: 'exam' });
});

test('daysUntil counts local calendar days', () => {
  const now = new Date(2026, 8, 27, 23, 30).getTime();
  assert.equal(P.daysUntil('2026-09-27', now), 0);
  assert.equal(P.daysUntil('2026-10-07', now), 10);
  assert.equal(P.daysUntil('2026-09-26', now), -1);
});

test('exportFileName uses the local date', () => {
  assert.equal(P.exportFileName(new Date(2026, 0, 5)), 'acp-progress-20260105.json');
});

test('validateImport accepts a valid export and drops unknown keys', () => {
  const p = P.recordAnswer(P.emptyProgress(), 'rag-001', false, 1);
  const res = P.validateImport(JSON.parse(JSON.stringify({ ...p, extra: 1 })));
  assert.equal(res.ok, true);
  assert.deepEqual(res.value, p);
});

test('validateImport rejects wrong shapes with a readable reason', () => {
  const good = P.emptyProgress();
  const cases = [
    [null, /不是进度数据/],
    [[], /不是进度数据/],
    [{ ...good, schemaVersion: 99 }, /不支持的进度版本/],
    [{ ...good, answers: { a: [{ t: 'x', correct: true }] } }, /answers/],
    [{ ...good, wrong: { a: -1 } }, /wrong/],
    [{ ...good, cards: { c: 'maybe' } }, /cards/],
    [{ ...good, exams: [{}] }, /exams/],
    [{ ...good, examDraft: { startedAt: 1 } }, /examDraft/],
    [{ ...good, examDate: '2026/1/1' }, /examDate/],
    [{ ...good, cardPos: { rag: 3 } }, /cardPos/],
    [{ ...good, cardPos: [] }, /cardPos/],
    [{ ...good, practicePos: { rag: 3 } }, /practicePos/],
    [{ ...good, practicePos: null }, /practicePos/],
  ];
  cases.forEach(([raw, re]) => {
    const res = P.validateImport(raw);
    assert.equal(res.ok, false);
    assert.match(res.error, re);
  });
});

test('validateImport trims exam history to 20', () => {
  let p = P.emptyProgress();
  for (let i = 0; i < 20; i += 1) {
    p = P.startExam(p, ['rag-001'], i);
    p = P.finishExam(p, [q('rag-001')], 100 + i);
  }
  const raw = { ...p, exams: [...p.exams, ...p.exams.slice(0, 5)] };
  assert.equal(P.validateImport(raw).value.exams.length, 20);
});

test('setCardPos remembers the last card per domain without mutating', () => {
  const before = P.emptyProgress();
  const after = P.setCardPos(P.setCardPos(before, 'rag', 'rag-c03'), 'prompt', 'prompt-c01');
  assert.deepEqual(before.cardPos, {});
  assert.deepEqual(after.cardPos, { rag: 'rag-c03', prompt: 'prompt-c01' });
  assert.equal(P.setCardPos(after, 'rag', 'rag-c03'), after);
});

test('resumeIndex finds the remembered card or falls back to the first', () => {
  const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(P.resumeIndex(cards, 'c'), 2);
  assert.equal(P.resumeIndex(cards, 'gone'), 0);
  assert.equal(P.resumeIndex(cards, undefined), 0);
  assert.equal(P.resumeIndex([], 'a'), 0);
});

test('validateImport accepts older files without cardPos or practicePos', () => {
  const old = { ...P.emptyProgress() };
  delete old.cardPos;
  delete old.practicePos;
  const res = P.validateImport(old);
  assert.equal(res.ok, true);
  assert.deepEqual(res.value.cardPos, {});
  assert.deepEqual(res.value.practicePos, {});
});

test('setPracticePos remembers the next question per domain and null clears it', () => {
  const before = P.emptyProgress();
  const saved = P.setPracticePos(P.setPracticePos(before, 'rag', 'rag-004'), 'prompt', 'prompt-002');
  assert.deepEqual(before.practicePos, {});
  assert.deepEqual(saved.practicePos, { rag: 'rag-004', prompt: 'prompt-002' });
  assert.equal(P.setPracticePos(saved, 'rag', 'rag-004'), saved);
  assert.deepEqual(P.setPracticePos(saved, 'rag', null).practicePos, { prompt: 'prompt-002' });
  assert.equal(P.setPracticePos(before, 'rag', null), before);
  const legacy = { ...before };
  delete legacy.practicePos;
  assert.deepEqual(P.setPracticePos(legacy, 'rag', 'rag-001').practicePos, { rag: 'rag-001' });
});

test('validateImport keeps a saved practice position', () => {
  const p = P.setPracticePos(P.emptyProgress(), 'rag', 'rag-004');
  assert.deepEqual(P.validateImport(JSON.parse(JSON.stringify(p))).value, p);
});

test('validateImport migrates legacy mock progress while keeping practice and card progress', () => {
  const legacy = {
    schemaVersion: 1,
    answers: {
      'rag-001': [{ t: 1, correct: true }],
      'rag-m001': [{ t: 2, correct: false }],
      'app-dev-m026': [{ t: 3, correct: true }],
    },
    wrong: { 'rag-002': 0, 'rag-m001': 1 },
    cards: { 'rag-c01': 'known' },
    cardPos: { rag: 'rag-c01' },
    practicePos: { rag: 'rag-003' },
    exams: [
      { id: '1', startedAt: 1, finishedAt: 2, score: 1, max: 1, passed: true, byDomain: {}, questionIds: ['rag-001'], responses: {} },
      { id: '2', startedAt: 3, finishedAt: 4, score: 0, max: 1, passed: false, byDomain: {}, questionIds: ['rag-m001'], responses: {} },
    ],
    examDraft: { startedAt: 5, elapsedMs: 1000, runningSince: 5, questionIds: ['rag-m001'], responses: {} },
    examDate: '2026-12-30',
  };
  const res = P.validateImport(legacy);
  assert.equal(res.ok, true);
  assert.equal(res.value.mockBankVersion, P.MOCK_BANK_VERSION);
  assert.deepEqual(res.value.answers, { 'rag-001': [{ t: 1, correct: true }] });
  assert.deepEqual(res.value.wrong, { 'rag-002': 0 });
  assert.deepEqual(res.value.cards, { 'rag-c01': 'known' });
  assert.deepEqual(res.value.cardPos, { rag: 'rag-c01' });
  assert.deepEqual(res.value.practicePos, { rag: 'rag-003' });
  assert.deepEqual(res.value.exams.map((e) => e.id), ['1']);
  assert.equal(res.value.examDraft, null);
  assert.equal(res.value.examDate, '2026-12-30');
});

test('validateImport preserves mock progress once already on current mockBankVersion and rejects invalid version', () => {
  let p = P.recordAnswer(P.emptyProgress(), 'rag-m001', false, 1);
  p = P.startExam(p, ['rag-m001'], 10);
  const res = P.validateImport(JSON.parse(JSON.stringify(p)));
  assert.equal(res.ok, true);
  assert.deepEqual(res.value.wrong, { 'rag-m001': 0 });
  assert.deepEqual(res.value.examDraft.questionIds, ['rag-m001']);
  for (const badVer of [0, -1, 1.5, '2', null]) {
    const r = P.validateImport({ ...P.emptyProgress(), mockBankVersion: badVer });
    assert.equal(r.ok, false);
    assert.match(r.error, /mockBankVersion/);
  }
});
