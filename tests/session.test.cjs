const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function app() {
  const elements = new Map();
  const handlers = {};
  const storage = new Map();
  let seed = 12345;
  const math = Object.create(Math);
  math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const context = vm.createContext({
    Math: math,
    document: {
      querySelector(selector) {
        if (!elements.has(selector)) elements.set(selector, {});
        return elements.get(selector);
      },
      querySelectorAll: () => [],
      addEventListener: (event, callback) => { handlers[event] = callback; },
    },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    window: { scrollTo() {} },
    alert() {},
  });
  for (const file of ['data.js', 'app.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist', file), 'utf8'), context);
  }
  return {
    run: code => vm.runInContext(code, context),
    ids: () => vm.runInContext('list().map(q=>q.id).join(",")', context),
    click: dataset => handlers.click({ target: { closest: () => ({ dataset }) } }),
    storage,
  };
}

test('all question sets are complete, uniquely identified and source-linked', () => {
  const a = app();
  assert.equal(a.run('QUESTIONS.length'), 310);
  assert.equal(a.run('new Set(QUESTIONS.map(q=>q.id)).size'), 310);
  assert.equal(a.run('QUESTIONS.filter(q=>q.group==="Neurology").length'), 24);
  assert.equal(a.run('QUESTIONS.every(q=>q.choices.length===5 && q.choices.filter(c=>c.letter===q.answer).length===1 && q.hint && q.explanation && q.source)'), true);
  assert.equal(a.run('QUESTIONS.filter(q=>q.group==="Neurology").every(q=>q.source.includes("Convulsive-Disorder-lecture.pdf"))'), true);
  assert.match(a.run('home()'), /24 practice questions/);
});

test('each lecture set is reachable and cites valid PDF pages', () => {
  const a = app();
  const sets = [
    ['Skin infections', 'S', 36, 'Common-skin-infection-lecture.pdf', 191],
    ['Allergic dermatoses', 'A', 20, 'Common-allergic-dermatosis.pdf', 63],
    ['Urticaria', 'U', 16, 'Urticaria-lecture.pdf', 30],
    ['Acute diarrhea', 'D', 24, 'Acute-diarrhea-lecture.pdf', 49],
    ['Allergic disease', 'R', 20, 'Common-allergic-disease-lecture.pdf', 47],
    ['Liver disease', 'L', 24, 'Common-liver-disease-lecture.pdf', 72],
    ['Nutrition and growth', 'M', 20, 'PEM-obesity-lecture.pdf', 25],
    ['Neonatal jaundice', 'J', 24, 'neonatal-jaundice_handout-lecture.pdf', 107],
    ['Fever without source', 'FWS', 16, 'Fever-without-source-lecture.pdf', 29],
    ['Dengue', 'DEN', 16, 'Dengue-lecture.pdf', 46],
    ['Infectious disease and tropical infection', 'IDT', 16, 'Infectious-disease-and-tropical-infection-lecture.pdf', 44],
    ['Pediatric hematologic malignancy', 'PHM', 16, 'Pediatric-hematologic-malignancy-lecture.pdf', 51],
    ['Transfusion medicine', 'TXM', 16, 'Transfusion-medicine-lecture.pdf', 45],
  ];
  const stems = JSON.parse(a.run('JSON.stringify(QUESTIONS.map(q=>q.stem))'));
  assert.equal(new Set(stems).size, stems.length);
  for (const [group, prefix, count, pdf, pages] of sets) {
    assert.ok(a.run('home()').includes(`data-group="${group}"`));
    a.click({ group });
    const questions = JSON.parse(a.run('JSON.stringify(list())'));
    assert.equal(questions.length, count);
    for (const q of questions) {
      assert.ok(q.id.startsWith(prefix));
      assert.equal(q.group, group);
      assert.ok(q.source.startsWith(pdf + ', '));
      assert.deepEqual(q.choices.map(c=>c.letter), ['A','B','C','D','E']);
      assert.equal(new Set(q.choices.map(c=>c.text)).size, 5);
      const cited = q.source.match(/, pp?\. ([\d, -]+)\./);
      assert.ok(cited, `${q.id} must cite PDF page numbers`);
      for (const number of cited[1].match(/\d+/g).map(Number)) {
        assert.ok(number >= 1 && number <= pages, `${q.id} cites a page outside its PDF`);
      }
    }
    assert.ok(a.run('practice()').includes(`<option selected>${group}</option>`));
    for (let i = 0; i < count; i++) {
      assert.ok(a.run('practice()').includes(`QUESTION ${i+1} OF ${count}`));
      a.click({ choice: a.run('list()[state.index].answer') });
      a.click({ action: 'check' });
      assert.match(a.run('practice()'), /That’s right/);
      a.click({ action: 'next' });
    }
    assert.equal(a.run('state.view'), 'home');
  }
});

test('new attempts shuffle the full bank without mutating it or losing questions', () => {
  const a = app();
  const original = a.run('QUESTIONS.map(q=>q.id).join(",")');
  a.run('setView("practice")');
  const first = a.ids();
  assert.notEqual(first, original);
  assert.equal(a.run('list().length'), 310);
  assert.equal(a.run('new Set(list().map(q=>q.id)).size'), 310);
  a.run('setView("home");setView("practice")');
  assert.notEqual(a.ids(), first);
  assert.equal(a.run('QUESTIONS.map(q=>q.id).join(",")'), original);
});

test('topic sessions include exactly the selected topic and keep their order on render', () => {
  const a = app();
  for (const [topic, count] of [['Cardiology', 12], ['Pediatrics', 10], ['Neurology', 24], ['Skin infections', 36], ['Allergic dermatoses', 20], ['Urticaria', 16], ['Acute diarrhea', 24], ['Allergic disease', 20], ['Liver disease', 24], ['Nutrition and growth', 20], ['Neonatal jaundice', 24]]) {
    a.run(`setView("practice",${JSON.stringify(topic)})`);
    assert.equal(a.run('list().length'), count);
    assert.equal(a.run(`list().every(q=>q.group===${JSON.stringify(topic)})`), true);
    const order = a.ids();
    a.click({ action: 'hint' });
    a.click({ choice: 'C' });
    assert.equal(a.ids(), order);
  }
});

test('answer checking, progress, feedback and next question use the shuffled question ID', () => {
  const a = app();
  a.run('setView("practice","Neurology")');
  const id = a.run('list()[0].id');
  const answer = a.run('list()[0].answer');
  const nextId = a.run('list()[1].id');
  a.click({ choice: answer });
  a.click({ action: 'check' });
  assert.deepEqual(JSON.parse(a.storage.get('mednotes-done')), [id]);
  assert.deepEqual(JSON.parse(a.storage.get('mednotes-review')), []);
  a.run('document.querySelector("#feedback-type").value="Unclear wording";document.querySelector("#feedback-text").value="Test feedback"');
  a.click({ action: 'send-feedback' });
  assert.equal(JSON.parse(a.storage.get('mednotes-feedback'))[0].question, id);
  a.click({ action: 'next' });
  assert.equal(a.run('list()[state.index].id'), nextId);
  assert.equal(a.run('state.checked'), false);
  assert.equal(a.run('state.selected'), null);
});

test('review sessions shuffle a snapshot so clearing an item does not skip the next one', () => {
  const a = app();
  a.run('state.review=["N1","N2","C1","P1"];setView("review")');
  const order = a.ids();
  const id = a.run('list()[0].id');
  const nextId = a.run('list()[1].id');
  a.click({ choice: a.run('list()[0].answer') });
  a.click({ action: 'check' });
  assert.equal(a.run(`state.review.includes(${JSON.stringify(id)})`), false);
  assert.equal(a.ids(), order);
  a.click({ action: 'next' });
  assert.equal(a.run('list()[state.index].id'), nextId);
  a.run('state.review=[];setView("review")');
  assert.equal(a.run('list().length'), 0);
  assert.match(a.run('practice()'), /All caught up/);
});

test('wrong answers enter review and the last question finishes the session', () => {
  const a = app();
  a.run('setView("practice","Neurology");state.index=list().length-1');
  const id = a.run('list()[state.index].id');
  const wrong = a.run('list()[state.index].choices.find(c=>c.letter!==list()[state.index].answer).letter');
  a.click({ choice: wrong });
  a.click({ action: 'check' });
  assert.deepEqual(JSON.parse(a.storage.get('mednotes-review')), [id]);
  a.click({ action: 'next' });
  assert.equal(a.run('state.view'), 'home');
});
