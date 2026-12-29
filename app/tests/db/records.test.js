// The audit record, patient records, and the Academy's exams.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { PHARMACY, USERS, testPharmacy } from './pharmacy.js';

const p = testPharmacy();
const sha = (text) => createHash('sha256').update(text).digest('hex');

describe('the audit record', () => {
  const chain = () => p.rows('select seq, prev_hash, row_hash, id, actor_name, action, risk, detail, created_at::text as at from audit_log order by seq');
  // the first entry whose seal does not fit, or null
  const broken = (list) => {
    let prev = null;
    for (const r of list) {
      if (r.prev_hash !== prev || r.row_hash !== sha([prev ?? '', r.id, r.actor_name ?? '', r.action, r.risk, r.detail ?? '', r.at].join('|'))) return r.seq;
      prev = r.row_hash;
    }
    return null;
  };

  it('seals every entry with the one before it', async () => {
    for (let i = 0; i < 5; i++) await p.sell('assistant', { panadol: 1 });
    await p.call('storekeeper', 'dispatch_stock', { p_drug_id: 'panadol', p_qty: 1 });
    const list = await chain();
    expect(list).toHaveLength(6);
    expect(broken(list)).toBe(null);
  });

  it('shows where someone changed an entry behind the system', async () => {
    for (let i = 0; i < 3; i++) await p.sell('assistant', { panadol: 1 });
    await p.db.exec("alter table audit_log disable trigger audit_log_immutable; update audit_log set detail = 'nothing happened' where seq = (select min(seq) + 1 from audit_log)");
    const list = await chain();
    expect(broken(list)).toBe(list[1].seq);
  });

  it('cannot be changed or deleted, not even from the database itself', async () => {
    await p.sell('assistant', { panadol: 1 });
    for (const sql of ["update audit_log set detail = 'x'", 'delete from audit_log']) {
      await p.db.exec('savepoint a');
      await expect(p.db.query(sql)).rejects.toThrow(/append-only/);
      await p.db.exec('rollback to savepoint a');
    }
  });

  it('the server writes who did it: nobody can sign as someone else', async () => {
    await p.as('assistant', "insert into audit_log (pharmacy_id, actor_name, action) values ($1, 'Test owner', 'Test')", [PHARMACY]);
    expect(await p.rows('select actor_name from audit_log')).toEqual([{ actor_name: 'Test assistant' }]);
  });
});

describe('patients', () => {
  it('changing allergies is recorded, and removing one is marked for attention', async () => {
    const set = (list) => p.call('assistant', 'set_patient_allergies', { p_patient_id: 'T-PEN', p_allergies: list });
    expect(await set(['Penicillins', ' Macrolides ', 'Macrolides', ''])).toEqual({ ok: true, allergies: ['Macrolides', 'Penicillins'] });
    expect(await set([])).toEqual({ ok: true, allergies: [] });
    expect((await p.rows("select risk from audit_log where action = 'Allergies updated' order by seq")).map((r) => r.risk)).toEqual(['ok', 'warn']);
  });

  it('"no known allergies" counts as asked, and only roles with Patients can save it', async () => {
    expect(await p.sell('delivery', { panadol: 1 }, { p_patient_id: 'T-NEW' })).toMatchObject({ ok: false });
    await expect(p.call('delivery', 'set_patient_allergies', { p_patient_id: 'T-NEW', p_allergies: [] })).rejects.toThrow(/not authorized/);
    await p.call('pharmacist', 'set_patient_allergies', { p_patient_id: 'T-NEW', p_allergies: [] });
    expect(await p.sell('delivery', { panadol: 1 }, { p_patient_id: 'T-NEW' })).toMatchObject({ ok: true });
  });

  it('a patient without sales can be erased, with their home medicines', async () => {
    expect(await p.as('pharmacist', "delete from patients where id = 'T-WARF' returning id")).toHaveLength(1);
    expect(await p.count('patient_meds')).toBe(0);
  });

  // KNOWN PROBLEM: `it.fails` passes while the problem exists and fails once it is fixed; then change it to `it`.
  it.fails('a patient with past sales can be erased, and the sales stay', async () => {
    await p.sell('pharmacist', { panadol: 1 }, { p_patient_id: 'T-PLAIN' });
    expect(await p.as('pharmacist', "delete from patients where id = 'T-PLAIN' returning id")).toHaveLength(1);
    expect(await p.count('sales')).toBe(1);
  });
});

describe('exams', () => {
  const makeExam = async () => {
    const [{ id }] = await p.as('academic', "insert into exam_papers (author_id, assigned) values ($1, true) returning id", [USERS.academic]);
    for (const [i, answer] of [2, 0, 1].entries()) {
      await p.as('academic', "insert into exam_questions (paper_id, position, prompt, options, answer_idx) values ($1, $2, 'Q', '{a,b,c}', $3)", [id, i, answer]);
    }
    return id;
  };
  const submit = (user, paper, answers) => p.call(user, 'submit_exam', { p_paper_id: paper, p_answers: answers });

  it('is scored on the server, and missing answers count as wrong', async () => {
    const paper = await makeExam();
    expect(await submit('student', paper, [2, 0, 1])).toEqual({ score: 3, total: 3, correct: [true, true, true] });
    expect(await submit('student', paper, [2, 1])).toEqual({ score: 1, total: 3, correct: [true, false, false] });
  });

  it('never shows a student the answer key', async () => {
    await makeExam();
    expect(await p.as('student', 'select * from exam_questions')).toEqual([]);
    const seen = await p.as('student', 'select * from exam_questions_public');
    expect(seen).toHaveLength(3);
    expect(Object.keys(seen[0])).not.toContain('answer_idx');
  });

  it('a student sees only their own result and cannot write one', async () => {
    const paper = await makeExam();
    await submit('student', paper, [2, 0, 1]);
    expect(await p.as('student', 'select score from exam_attempts')).toEqual([{ score: 3 }]);
    expect(await p.as('student2', 'select score from exam_attempts')).toEqual([]);
    expect(await p.as('academic', 'select score from exam_attempts')).toEqual([{ score: 3 }]);
    await expect(p.as('student', 'insert into exam_attempts (paper_id, student_id, score) values ($1, $2, 100)', [paper, USERS.student])).rejects.toThrow(/permission denied/);
    await expect(p.as('student', 'update exam_attempts set score = 100')).rejects.toThrow(/permission denied/);
  });

  it('students cannot write exams, and pharmacy staff cannot take them', async () => {
    const paper = await makeExam();
    await expect(p.as('student', 'insert into exam_papers (assigned) values (true)')).rejects.toThrow(/row-level security/);
    await expect(submit('pharmacist', paper, [2, 0, 1])).rejects.toThrow(/not authorized/);
  });
});
