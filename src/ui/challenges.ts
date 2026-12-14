import type { ChallengeData } from '../types';
import { sound } from '../audio';

export interface ChallengeCallbacks {
  onComplete: (bonusPoints: number) => void;
  onScoreDelta: (points: number) => void;
  eraId?: number;
  onStingerPlayed?: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createGamifiedBar(
  done: number,
  total: number,
  streak: number,
  label: string
): HTMLElement {
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const bar = document.createElement('div');
  bar.className = 'challenge-meter-bar';
  bar.innerHTML = `
    <div class="meter-left">
      <span class="step-pill">${label}: ${done} / ${total}</span>
      ${
        streak >= 2
          ? `<span class="streak-pill pop-in">🔥 ${streak}x Streak!</span>`
          : ''
      }
    </div>
    <div class="meter-track">
      <div class="meter-fill" style="width:${pct}%"></div>
    </div>
  `;
  return bar;
}

function spawnScorePop(container: HTMLElement, text: string, isPositive = true): void {
  const pop = document.createElement('div');
  pop.className = `score-pop ${isPositive ? 'good' : 'oops'}`;
  pop.textContent = text;
  container.appendChild(pop);
  window.setTimeout(() => pop.remove(), 900);
}

export function renderChallenge(
  container: HTMLElement,
  challenge: ChallengeData,
  cb: ChallengeCallbacks
): void {
  container.innerHTML = '';

  switch (challenge.type) {
    case 'dialogue':
      renderDialogueChallenge(container, challenge, cb);
      break;
    case 'quiz':
      renderQuizChallenge(container, challenge, cb);
      break;
    case 'sequence':
      renderSequenceChallenge(container, challenge, cb);
      break;
    case 'match':
      renderMatchChallenge(container, challenge, cb);
      break;
    case 'grievance_inspect':
      renderGrievanceChallenge(container, challenge, cb);
      break;
    case 'crisis_sim':
      renderCrisisSimChallenge(container, challenge, cb);
      break;
    case 'sort_buckets':
      renderSortBucketsChallenge(container, challenge, cb);
      break;
  }
}

function renderDialogueChallenge(
  container: HTMLElement,
  data: Extract<ChallengeData, { type: 'dialogue' }>,
  cb: ChallengeCallbacks
): void {
  let stepIndex = 0;
  let extraReply: {
    speaker: string;
    text: string;
    feedback: string;
    isCorrect: boolean;
    canAdvance: boolean;
  } | null = null;
  let lastPopText = '';
  let lastIntroStep = -1;

  const draw = (speakLine = true) => {
    const step = data.steps[stepIndex];
    if (speakLine) {
      if (extraReply) {
        sound.speak(
          extraReply.text,
          extraReply.speaker,
          extraReply.isCorrect ? 'happy' : 'oops',
          140
        );
      } else {
        let leadMs = 0;
        if (lastIntroStep !== stepIndex) {
          lastIntroStep = stepIndex;
          leadMs = sound.playFigureIntro(step.speaker, cb.eraId);
          cb.onStingerPlayed?.();
        }
        sound.speak(step.text, step.speaker, 'briefing', leadMs);
      }
    }
    container.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'dialogue-flow';

    wrap.appendChild(createGamifiedBar(stepIndex + 1, data.steps.length, 0, 'Chat'));

    const header = document.createElement('div');
    header.className = 'speaker-card';
    header.innerHTML = `
      <div class="speaker-avatar" style="background:${step.avatarColor}">${step.avatarEmoji}</div>
      <div class="speaker-info">
        <div class="speaker-name">${step.speaker}</div>
        <div class="speaker-role">${step.role}</div>
      </div>
      <button type="button" class="replay-voice-btn" title="Hear Voice Again">🔊 Hear</button>
    `;
    header.querySelector('.replay-voice-btn')?.addEventListener('click', () => {
      const targetText = extraReply ? extraReply.text : step.text;
      const targetSpeaker = extraReply ? extraReply.speaker : step.speaker;
      sound.speak(targetText, targetSpeaker, 'briefing');
    });
    wrap.appendChild(header);

    const speech = document.createElement('div');
    speech.className = 'speech-bubble pop-in';
    speech.innerHTML = `<p>${step.text}</p>`;

    if (step.authenticQuote) {
      const q = document.createElement('blockquote');
      q.className = 'authentic-quote';
      q.innerHTML = `
        <span class="quote-badge">Primary Source</span>
        <p>${step.authenticQuote.text}</p>
        <footer>— ${step.authenticQuote.citation}</footer>
      `;
      speech.appendChild(q);
    }
    wrap.appendChild(speech);

    if (extraReply) {
      const fb = document.createElement('div');
      fb.className = `feedback-box ${extraReply.isCorrect ? 'correct pop-in' : 'incorrect shake-no'}`;
      fb.innerHTML = `
        <strong>${extraReply.speaker}:</strong> "${extraReply.text}"
        ${extraReply.feedback ? `<div class="feedback-why">${extraReply.feedback}</div>` : ''}
      `;
      wrap.appendChild(fb);
    }

    const actions = document.createElement('div');
    actions.className = 'challenge-actions';

    if (step.options && (!extraReply || !extraReply.canAdvance)) {
      const promptTag = document.createElement('div');
      promptTag.className = 'reply-prompt-label';
      promptTag.textContent = `💬 Reply to ${step.speaker}:`;
      wrap.appendChild(promptTag);

      const list = document.createElement('div');
      list.className = 'choice-list';
      step.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn dialogue-choice-btn';
        btn.innerHTML = `<span class="chat-bubble-icon">💬</span><span>${opt.label}</span>`;
        btn.addEventListener('click', () => {
          const isOpenChat = opt.isCorrect === undefined;
          const ok = opt.isCorrect !== false;
          if (ok) {
            sound.playCorrect();
            const pts = isOpenChat ? 15 : 25;
            cb.onScoreDelta(pts);
            lastPopText = `+${pts} pts!`;
          } else {
            sound.playIncorrect();
            lastPopText = 'Try again!';
          }
          extraReply = {
            speaker: opt.speaker || step.speaker,
            text: opt.response,
            feedback: opt.feedback || '',
            isCorrect: ok,
            canAdvance: opt.advances !== false && ok,
          };
          draw(true);
          if (lastPopText) {
            spawnScorePop(wrap, lastPopText, ok);
            lastPopText = '';
          }
        });
        list.appendChild(btn);
      });
      wrap.appendChild(list);
    } else {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'primary-btn';
      const isLast = stepIndex >= data.steps.length - 1;
      nextBtn.textContent = isLast ? 'Collect & Finish ✓' : 'Next →';
      nextBtn.addEventListener('click', () => {
        sound.stopSpeech();
        sound.stopFigureIntro();
        if (isLast) {
          sound.playClick();
          cb.onComplete(50);
        } else {
          stepIndex++;
          extraReply = null;
          draw(true);
        }
      });
      actions.appendChild(nextBtn);
    }

    if (actions.childElementCount > 0) {
      wrap.appendChild(actions);
    }
    container.appendChild(wrap);
  };

  draw(true);
}

function renderQuizChallenge(
  container: HTMLElement,
  data: Extract<ChallengeData, { type: 'quiz' }>,
  cb: ChallengeCallbacks
): void {
  let qIndex = 0;
  let answeredCorrect = false;
  let lastFeedback = '';
  let lastWasCorrect = false;
  let streak = 0;

  const draw = (popMsg?: string, popGood = true) => {
    const q = data.questions[qIndex];
    container.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'quiz-flow';
    wrap.appendChild(
      createGamifiedBar(
        qIndex + (answeredCorrect ? 1 : 0),
        data.questions.length,
        streak,
        'Round'
      )
    );

    const intro = document.createElement('p');
    intro.className = 'challenge-intro';
    intro.textContent = data.intro;
    wrap.appendChild(intro);

    const promptEl = document.createElement('div');
    promptEl.className = 'question-prompt';
    promptEl.textContent = q.prompt;
    wrap.appendChild(promptEl);

    if (q.context) {
      const ctxEl = document.createElement('p');
      ctxEl.className = 'question-context';
      ctxEl.textContent = q.context;
      wrap.appendChild(ctxEl);
    }

    const list = document.createElement('div');
    list.className = 'choice-list';
    q.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = opt.label;
      btn.disabled = answeredCorrect;
      btn.addEventListener('click', () => {
        lastFeedback = opt.feedback;
        lastWasCorrect = opt.isCorrect;
        if (opt.isCorrect) {
          answeredCorrect = true;
          streak++;
          const bonus = streak >= 2 ? 10 : 0;
          const pts = 30 + bonus;
          sound.playCorrect();
          cb.onScoreDelta(pts);
          draw(bonus > 0 ? `+${pts} pts 🔥` : `+${pts} pts!`, true);
        } else {
          streak = 0;
          sound.playIncorrect();
          draw('Oops!', false);
        }
      });
      list.appendChild(btn);
    });
    wrap.appendChild(list);

    if (lastFeedback) {
      const fb = document.createElement('div');
      fb.className = `feedback-box ${lastWasCorrect ? 'correct pop-in' : 'incorrect shake-no'}`;
      fb.innerHTML = `<strong>${lastWasCorrect ? '✓ Spot On!' : '✗ Try Again:'}</strong> ${lastFeedback}`;
      wrap.appendChild(fb);
    }

    if (answeredCorrect) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'primary-btn';
      const isLast = qIndex >= data.questions.length - 1;
      nextBtn.textContent = isLast ? 'Finish Challenge ✓' : 'Next Round →';
      nextBtn.addEventListener('click', () => {
        sound.playClick();
        if (isLast) {
          cb.onComplete(60);
        } else {
          qIndex++;
          answeredCorrect = false;
          lastFeedback = '';
          draw();
        }
      });
      const act = document.createElement('div');
      act.className = 'challenge-actions';
      act.appendChild(nextBtn);
      wrap.appendChild(act);
    }

    container.appendChild(wrap);
    if (popMsg) {
      spawnScorePop(wrap, popMsg, popGood);
    }
  };

  draw();
}

function renderSequenceChallenge(
  container: HTMLElement,
  data: Extract<ChallengeData, { type: 'sequence' }>,
  cb: ChallengeCallbacks
): void {
  const pool = shuffle(data.items);
  let chosen: typeof data.items = [];
  let feedback = '';
  let solved = false;

  const draw = (popMsg?: string, popGood = true) => {
    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'sequence-flow';
    wrap.appendChild(createGamifiedBar(chosen.length, data.items.length, 0, 'Placed'));

    const headerHtml = document.createElement('div');
    headerHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
    wrap.appendChild(headerHtml);

    const timeline = document.createElement('div');
    timeline.className = 'timeline-slots';
    for (let i = 0; i < data.items.length; i++) {
      const slot = document.createElement('div');
      slot.className = `timeline-slot ${chosen[i] ? 'filled pop-in' : ''}`;
      if (chosen[i]) {
        slot.innerHTML = `<span class="slot-num">${i + 1}</span><div><strong>${chosen[i].label}</strong><div class="slot-detail">${chosen[i].detail}</div></div>`;
      } else {
        slot.innerHTML = `<span class="slot-num">${i + 1}</span><span class="slot-placeholder">Tap a card for slot #${i + 1}</span>`;
      }
      timeline.appendChild(slot);
    }
    wrap.appendChild(timeline);

    if (!solved) {
      const poolEl = document.createElement('div');
      poolEl.className = 'sequence-pool';
      pool.forEach((item) => {
        const already = chosen.some((c) => c.id === item.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `choice-btn ${already ? 'dimmed' : ''}`;
        btn.disabled = already;
        btn.innerHTML = `<strong>${item.label}</strong><div class="choice-sub">${item.detail}</div>`;
        btn.addEventListener('click', () => {
          sound.playClick();
          chosen.push(item);
          feedback = '';
          draw();
        });
        poolEl.appendChild(btn);
      });
      wrap.appendChild(poolEl);
    }

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `feedback-box ${solved ? 'correct pop-in' : 'incorrect shake-no'}`;
      fb.textContent = feedback;
      wrap.appendChild(fb);
    }

    const actions = document.createElement('div');
    actions.className = 'challenge-actions';

    if (!solved) {
      if (chosen.length > 0) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'secondary-btn';
        resetBtn.textContent = 'Reset Order';
        resetBtn.addEventListener('click', () => {
          sound.playClick();
          chosen = [];
          feedback = '';
          draw();
        });
        actions.appendChild(resetBtn);
      }

      if (chosen.length === data.items.length) {
        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'primary-btn';
        checkBtn.textContent = 'Check Order ✓';
        checkBtn.addEventListener('click', () => {
          const allCorrect = chosen.every((item, idx) => item.correctOrder === idx);
          if (allCorrect) {
            solved = true;
            sound.playCorrect();
            cb.onScoreDelta(75);
            feedback = data.successFeedback;
            draw('+75 pts! 🎉', true);
          } else {
            sound.playIncorrect();
            feedback = 'Not quite in order! Check the dates and try again.';
            chosen = [];
            draw('Try again!', false);
          }
        });
        actions.appendChild(checkBtn);
      }
    } else {
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'primary-btn';
      doneBtn.textContent = 'Finish Challenge ✓';
      doneBtn.addEventListener('click', () => {
        sound.playClick();
        cb.onComplete(50);
      });
      actions.appendChild(doneBtn);
    }

    wrap.appendChild(actions);
    container.appendChild(wrap);
    if (popMsg) spawnScorePop(wrap, popMsg, popGood);
  };

  draw();
}

function renderMatchChallenge(
  container: HTMLElement,
  data: Extract<ChallengeData, { type: 'match' }>,
  cb: ChallengeCallbacks
): void {
  const rightChoices = shuffle(data.pairs.map((p) => ({ rightId: p.rightId, label: p.rightLabel })));
  const matchedIds = new Set<string>();
  let selectedLeftId: string | null = null;
  let feedback = '';
  let feedbackOk = true;
  let streak = 0;

  const draw = (popMsg?: string, popGood = true) => {
    container.innerHTML = '';
    const allDone = matchedIds.size === data.pairs.length;

    const wrap = document.createElement('div');
    wrap.className = 'match-flow';
    wrap.appendChild(createGamifiedBar(matchedIds.size, data.pairs.length, streak, 'Matched'));

    const headerHtml = document.createElement('div');
    headerHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
    wrap.appendChild(headerHtml);

    const grid = document.createElement('div');
    grid.className = 'match-grid';

    const leftCol = document.createElement('div');
    leftCol.className = 'match-col';
    data.pairs.forEach((p) => {
      const isMatched = matchedIds.has(p.id);
      const isSelected = selectedLeftId === p.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `match-card ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''}`;
      btn.disabled = isMatched;
      btn.innerHTML = `<strong>${isMatched ? '✓ ' : ''}${p.leftLabel}</strong>${
        p.leftSub ? `<span class="match-sub">${p.leftSub}</span>` : ''
      }`;
      btn.addEventListener('click', () => {
        sound.playClick();
        selectedLeftId = p.id;
        draw();
      });
      leftCol.appendChild(btn);
    });

    const rightCol = document.createElement('div');
    rightCol.className = 'match-col';
    rightChoices.forEach((rc) => {
      const owner = data.pairs.find((p) => p.rightId === rc.rightId)!;
      const isMatched = matchedIds.has(owner.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `match-card right-card ${isMatched ? 'matched' : ''}`;
      btn.disabled = isMatched || !selectedLeftId;
      btn.textContent = (isMatched ? '✓ ' : '') + rc.label;
      btn.addEventListener('click', () => {
        if (!selectedLeftId) return;
        const leftPair = data.pairs.find((p) => p.id === selectedLeftId)!;
        if (leftPair.rightId === rc.rightId) {
          matchedIds.add(leftPair.id);
          selectedLeftId = null;
          streak++;
          const bonus = streak >= 2 ? 10 : 0;
          const pts = 25 + bonus;
          feedbackOk = true;
          feedback = `✓ Match! ${leftPair.explanation}`;
          sound.playCorrect();
          cb.onScoreDelta(pts);
          draw(bonus > 0 ? `+${pts} pts 🔥` : `+${pts} pts!`, true);
        } else {
          streak = 0;
          feedbackOk = false;
          feedback = `✗ Not a match for "${leftPair.leftLabel}". Try another pair!`;
          sound.playIncorrect();
          draw('Try again!', false);
        }
      });
      rightCol.appendChild(btn);
    });

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    wrap.appendChild(grid);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `feedback-box ${feedbackOk ? 'correct pop-in' : 'incorrect shake-no'}`;
      fb.textContent = allDone ? data.successFeedback : feedback;
      wrap.appendChild(fb);
    }

    if (allDone) {
      const act = document.createElement('div');
      act.className = 'challenge-actions';
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'primary-btn';
      doneBtn.textContent = 'Finish Challenge ✓';
      doneBtn.addEventListener('click', () => {
        sound.playClick();
        cb.onComplete(60);
      });
      act.appendChild(doneBtn);
      wrap.appendChild(act);
    }

    container.appendChild(wrap);
    if (popMsg) spawnScorePop(wrap, popMsg, popGood);
  };

  draw();
}

function renderGrievanceChallenge(
  container: HTMLElement,
  data: Extract<ChallengeData, { type: 'grievance_inspect' }>,
  cb: ChallengeCallbacks
): void {
  const solvedIds = new Set<string>();
  let feedback = '';
  let feedbackOk = true;
  let streak = 0;

  const draw = (popMsg?: string, popGood = true) => {
    container.innerHTML = '';
    const allDone = solvedIds.size === data.statements.length;

    const wrap = document.createElement('div');
    wrap.className = 'grievance-flow';
    wrap.appendChild(createGamifiedBar(solvedIds.size, data.statements.length, streak, 'Checked'));

    const headerHtml = document.createElement('div');
    headerHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
    wrap.appendChild(headerHtml);

    const list = document.createElement('div');
    list.className = 'grievance-list';

    data.statements.forEach((st) => {
      const isDone = solvedIds.has(st.id);
      const row = document.createElement('div');
      row.className = `grievance-row ${isDone ? 'verified' : ''}`;
      row.innerHTML = `<div class="grievance-text">${st.text}</div>`;

      const btns = document.createElement('div');
      btns.className = 'grievance-btns';

      if (isDone) {
        btns.innerHTML = `<span class="verified-badge">${st.isTrueGrievance ? '✓ Real 1776' : '✓ Fake!'}</span>`;
      } else {
        const realBtn = document.createElement('button');
        realBtn.type = 'button';
        realBtn.className = 'mini-btn';
        realBtn.textContent = 'Real 1776';
        realBtn.addEventListener('click', () => {
          if (st.isTrueGrievance) {
            solvedIds.add(st.id);
            streak++;
            const pts = streak >= 2 ? 30 : 20;
            feedbackOk = true;
            feedback = st.explanation;
            sound.playCorrect();
            cb.onScoreDelta(pts);
            draw(streak >= 2 ? `+${pts} pts 🔥` : `+${pts} pts!`, true);
          } else {
            streak = 0;
            feedbackOk = false;
            feedback = `Nope! ${st.explanation}`;
            sound.playIncorrect();
            draw('Nope!', false);
          }
        });

        const fakeBtn = document.createElement('button');
        fakeBtn.type = 'button';
        fakeBtn.className = 'mini-btn';
        fakeBtn.textContent = 'Not 1776';
        fakeBtn.addEventListener('click', () => {
          if (!st.isTrueGrievance) {
            solvedIds.add(st.id);
            streak++;
            const pts = streak >= 2 ? 30 : 20;
            feedbackOk = true;
            feedback = st.explanation;
            sound.playCorrect();
            cb.onScoreDelta(pts);
            draw(streak >= 2 ? `+${pts} pts 🔥` : `+${pts} pts!`, true);
          } else {
            streak = 0;
            feedbackOk = false;
            feedback = `That WAS real! ${st.explanation}`;
            sound.playIncorrect();
            draw('Oops!', false);
          }
        });

        btns.appendChild(realBtn);
        btns.appendChild(fakeBtn);
      }

      row.appendChild(btns);
      list.appendChild(row);
    });

    wrap.appendChild(list);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `feedback-box ${feedbackOk ? 'correct pop-in' : 'incorrect shake-no'}`;
      fb.textContent = allDone ? data.successFeedback : feedback;
      wrap.appendChild(fb);
    }

    if (allDone) {
      const act = document.createElement('div');
      act.className = 'challenge-actions';
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'primary-btn';
      doneBtn.textContent = 'Finish Inspection ✓';
      doneBtn.addEventListener('click', () => {
        sound.playClick();
        cb.onComplete(60);
      });
      act.appendChild(doneBtn);
      wrap.appendChild(act);
    }

    container.appendChild(wrap);
    if (popMsg) spawnScorePop(wrap, popMsg, popGood);
  };

  draw();
}

function renderCrisisSimChallenge(
  container: HTMLElement,
  data: Extract<ChallengeData, { type: 'crisis_sim' }>,
  cb: ChallengeCallbacks
): void {
  let idx = 0;
  let resolved = false;
  let outcomeText = '';
  let outcomeOk = false;
  let streak = 0;

  const draw = (popMsg?: string, popGood = true) => {
    const sc = data.scenarios[idx];
    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'crisis-flow';
    wrap.appendChild(
      createGamifiedBar(idx + (resolved ? 1 : 0), data.scenarios.length, streak, 'Crisis')
    );

    const cardHtml = document.createElement('div');
    cardHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <div class="crisis-card pop-in">
        <div class="crisis-head">
          <span class="crisis-year">${sc.year}</span>
          <strong>${sc.title}</strong>
        </div>
        <p class="crisis-situation">${sc.situation}</p>
      </div>
    `;
    wrap.appendChild(cardHtml);

    const list = document.createElement('div');
    list.className = 'choice-list';
    sc.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.disabled = resolved;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        outcomeText = opt.outcome;
        outcomeOk = opt.isCorrect;
        if (opt.isCorrect) {
          resolved = true;
          streak++;
          const pts = streak >= 2 ? 40 : 30;
          sound.playCorrect();
          cb.onScoreDelta(pts);
          draw(streak >= 2 ? `+${pts} pts 🔥` : `+${pts} pts!`, true);
        } else {
          streak = 0;
          sound.playIncorrect();
          draw('Blocked!', false);
        }
      });
      list.appendChild(btn);
    });
    wrap.appendChild(list);

    if (outcomeText) {
      const fb = document.createElement('div');
      fb.className = `feedback-box ${outcomeOk ? 'correct pop-in' : 'incorrect shake-no'}`;
      fb.textContent = outcomeText;
      wrap.appendChild(fb);
    }

    if (resolved) {
      const isLast = idx >= data.scenarios.length - 1;
      if (isLast) {
        const note = document.createElement('div');
        note.className = 'closing-note';
        note.textContent = data.closingNote;
        wrap.appendChild(note);
      }

      const act = document.createElement('div');
      act.className = 'challenge-actions';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'primary-btn';
      nextBtn.textContent = isLast ? 'Finish Crisis Sim ✓' : 'Next Crisis →';
      nextBtn.addEventListener('click', () => {
        sound.playClick();
        if (isLast) {
          cb.onComplete(70);
        } else {
          idx++;
          resolved = false;
          outcomeText = '';
          draw();
        }
      });
      act.appendChild(nextBtn);
      wrap.appendChild(act);
    }

    container.appendChild(wrap);
    if (popMsg) spawnScorePop(wrap, popMsg, popGood);
  };

  draw();
}

function renderSortBucketsChallenge(
  container: HTMLElement,
  data: Extract<ChallengeData, { type: 'sort_buckets' }>,
  cb: ChallengeCallbacks
): void {
  let itemIdx = 0;
  let feedback = '';
  let feedbackOk = true;
  let finished = false;
  let streak = 0;

  const draw = (popMsg?: string, popGood = true) => {
    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'sort-flow';
    wrap.appendChild(createGamifiedBar(itemIdx, data.items.length, streak, 'Sorted'));

    const headHtml = document.createElement('div');
    headHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
    wrap.appendChild(headHtml);

    if (!finished) {
      const item = data.items[itemIdx];
      const card = document.createElement('div');
      card.className = 'sort-card pop-in';
      card.innerHTML = `<span class="sort-badge">Card ${itemIdx + 1} of ${data.items.length}</span><p>${item.label}</p>`;
      wrap.appendChild(card);

      const bucketsEl = document.createElement('div');
      bucketsEl.className = 'bucket-grid';
      data.buckets.forEach((b) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bucket-btn';
        btn.innerHTML = `<strong>${b.label}</strong>${b.sub ? `<span>${b.sub}</span>` : ''}`;
        btn.addEventListener('click', () => {
          if (item.correctBucket === b.id) {
            streak++;
            const pts = streak >= 2 ? 35 : 25;
            sound.playCorrect();
            cb.onScoreDelta(pts);
            feedbackOk = true;
            feedback = `✓ ${item.explanation}`;
            itemIdx++;
            if (itemIdx >= data.items.length) {
              finished = true;
            }
            draw(streak >= 2 ? `+${pts} pts 🔥` : `+${pts} pts!`, true);
          } else {
            streak = 0;
            sound.playIncorrect();
            feedbackOk = false;
            feedback = `✗ Not quite—try a different category!`;
            draw('Try again!', false);
          }
        });
        bucketsEl.appendChild(btn);
      });
      wrap.appendChild(bucketsEl);
    }

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `feedback-box ${feedbackOk ? 'correct pop-in' : 'incorrect shake-no'}`;
      fb.textContent = finished ? data.successFeedback : feedback;
      wrap.appendChild(fb);
    }

    if (finished) {
      const act = document.createElement('div');
      act.className = 'challenge-actions';
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'primary-btn';
      doneBtn.textContent = 'Finish Challenge ✓';
      doneBtn.addEventListener('click', () => {
        sound.playClick();
        cb.onComplete(60);
      });
      act.appendChild(doneBtn);
      wrap.appendChild(act);
    }

    container.appendChild(wrap);
    if (popMsg) spawnScorePop(wrap, popMsg, popGood);
  };

  draw();
}
