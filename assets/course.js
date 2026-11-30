/* Shared course behaviour: copy buttons, OS tabs, quizzes, checklists.
   Quiz usage:
   Course.quiz('#quiz', [
     {q:'Question?', options:['a','b','c','d'], answer:1, why:'Explanation'},
     {q:'Type the missing word', fill:['accepted','answers'], why:'Explanation'}
   ]);
*/
window.Course = (function () {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store = {
    get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } },
    set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  };

  function copyButtons() {
    document.querySelectorAll('.code pre').forEach(pre => {
      const b = document.createElement('button');
      b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy';
      b.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(pre.innerText); b.textContent = 'Copied'; }
        catch (e) { b.textContent = 'Select & copy'; }
        setTimeout(() => b.textContent = 'Copy', 1600);
      });
      pre.parentElement.appendChild(b);
    });
  }

  function osTabs() {
    const groups = document.querySelectorAll('.os');
    if (!groups.length) return;
    const set = os => {
      document.querySelectorAll('.os button').forEach(b => b.setAttribute('aria-pressed', b.dataset.os === os));
      document.querySelectorAll('[data-os-only]').forEach(el => el.classList.toggle('on', el.dataset.osOnly === os));
      store.set('course-os', os);
    };
    groups.forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (b) set(b.dataset.os); }));
    set(store.get('course-os') || 'win');
  }

  function checklists() {
    document.querySelectorAll('.check input[type=checkbox]').forEach(cb => {
      const key = 'course-check-' + location.pathname + '-' + cb.id;
      cb.checked = !!store.get(key);
      cb.addEventListener('change', () => store.set(key, cb.checked));
    });
  }

  function quiz(sel, items) {
    const root = document.querySelector(sel);
    if (!root) return;
    let done = 0, right = 0;
    const score = document.createElement('p');
    score.className = 'score';
    const finish = ok => { done++; if (ok) right++; if (done === items.length) score.textContent = `You scored ${right} / ${items.length}. ` + (right === items.length ? 'Brilliant — come back in a few days and try again without looking.' : 'Re-read the section for any you missed, then try again tomorrow.'); };

    root.innerHTML = items.map((it, i) => `
      <div class="q" data-i="${i}">
        <p class="prompt">${i + 1}. ${it.q}</p>
        ${it.fill
          ? `<form class="fill"><input aria-label="Your answer" autocomplete="off" spellcheck="false"><button type="submit">Check</button></form>`
          : `<div class="opts">${it.options.map((o, j) => `<button type="button" data-j="${j}">${esc(o)}</button>`).join('')}</div>`}
        <p class="fb" aria-live="polite"></p>
      </div>`).join('');
    root.appendChild(score);

    root.querySelectorAll('.q').forEach(q => {
      const it = items[+q.dataset.i], fb = q.querySelector('.fb');
      let answered = false;
      const show = ok => {
        fb.className = 'fb ' + (ok ? 'ok' : 'no');
        fb.innerHTML = (ok ? 'Correct. ' : 'Not quite. ') + it.why;
        if (!answered) { answered = true; finish(ok); }
      };
      if (it.fill) {
        q.querySelector('form').addEventListener('submit', e => {
          e.preventDefault();
          const v = q.querySelector('input').value.trim().replace(/\s+/g, ' ').replace(/"/g, "'");
          show(it.fill.some(a => a.replace(/"/g, "'") === v));
        });
      } else {
        q.querySelectorAll('.opts button').forEach(b => b.addEventListener('click', () => {
          if (answered) return;
          const ok = +b.dataset.j === it.answer;
          b.classList.add(ok ? 'right' : 'wrong');
          if (!ok) q.querySelector(`[data-j="${it.answer}"]`).classList.add('right');
          show(ok);
        }));
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => { copyButtons(); osTabs(); checklists(); });
  return { quiz, esc };
})();
